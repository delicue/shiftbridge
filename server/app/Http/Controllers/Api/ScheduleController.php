<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use App\Services\CoverageService;
use App\Services\CsvImporter;
use App\Services\OrganizationState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ScheduleController extends Controller
{
    public function __construct(
        private OrganizationState $state,
        private CoverageService $coverage,
        private CsvImporter $csv,
    ) {}

    public function importCsv(Request $request, Organization $organization): JsonResponse
    {
        Gate::authorize('manage', $organization);
        $data = $request->validate([
            'csv' => ['required', 'string', 'max:200000'],
        ]);

        $result = $this->csv->import($organization, $data['csv']);
        if (! $result['ok']) {
            return response()->json(['ok' => false, 'errors' => $result['errors']], 422);
        }

        app(\App\Services\AuditLogger::class)->record(
            $organization,
            $request->user()->name,
            'import',
            "Imported {$result['imported']} shifts from CSV."
        );

        return response()->json($this->state->snapshot($organization->fresh(), $request->attributes->get('membership')));
    }

    public function exportCsv(Request $request, Organization $organization)
    {
        Gate::authorize('view', $organization);

        return response($this->csv->export($organization), 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="schedule.csv"',
        ]);
    }

    public function assign(Request $request, Organization $organization): JsonResponse
    {
        Gate::authorize('manage', $organization);
        $data = $request->validate([
            'shift_id' => ['required', 'string', 'max:80'],
            'staff_id' => ['required', 'string', 'max:80'],
            'absent_staff_id' => ['nullable', 'string', 'max:80'],
        ]);

        $this->coverage->assign(
            $organization,
            $data['shift_id'],
            $data['staff_id'],
            $data['absent_staff_id'] ?? null,
            $request->user()->name,
        );

        return response()->json($this->state->snapshot($organization->fresh(), $request->attributes->get('membership')));
    }

    public function applyChain(Request $request, Organization $organization): JsonResponse
    {
        Gate::authorize('manage', $organization);
        $data = $request->validate([
            'summary' => ['required', 'string', 'max:400'],
            'steps' => ['required', 'array', 'min:2', 'max:3'],
            'steps.*.staffId' => ['required', 'string', 'max:80'],
            'steps.*.fromShiftId' => ['nullable', 'string', 'max:80'],
            'steps.*.toShiftId' => ['required', 'string', 'max:80'],
        ]);

        $this->coverage->applyChain($organization, $data['steps'], $request->user()->name, $data['summary']);

        return response()->json($this->state->snapshot($organization->fresh(), $request->attributes->get('membership')));
    }
}
