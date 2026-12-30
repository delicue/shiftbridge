<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use App\Services\LocalStateImporter;
use App\Services\OrganizationState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ImportController extends Controller
{
    public function __invoke(Request $request, Organization $organization, LocalStateImporter $importer, OrganizationState $state): JsonResponse
    {
        Gate::authorize('manage', $organization);
        $data = $request->validate([
            'state' => ['required', 'array'],
        ]);

        $importer->import($request->user(), $organization, $data['state']);

        return response()->json($state->snapshot($organization->fresh(), $request->attributes->get('membership')));
    }
}
