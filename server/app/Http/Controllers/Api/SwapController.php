<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Organization;
use App\Models\Shift;
use App\Models\SwapOffer;
use App\Notifications\SwapAccepted;
use App\Notifications\SwapOffered;
use App\Services\AuditLogger;
use App\Services\CoverageService;
use App\Services\Notifier;
use App\Services\OrganizationState;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class SwapController extends Controller
{
    public function __construct(
        private OrganizationState $state,
        private AuditLogger $audit,
        private Notifier $notifier,
        private CoverageService $coverage,
    ) {}

    public function store(Request $request, Organization $organization): JsonResponse
    {
        Gate::authorize('staffAct', $organization);
        $membership = $request->attributes->get('membership');
        $data = $request->validate([
            'from_staff_id' => ['required', 'string', 'max:80'],
            'from_shift_id' => ['required', 'string', 'max:80'],
            'to_staff_id' => ['required', 'string', 'max:80'],
            'to_shift_id' => ['nullable', 'string', 'max:80'],
            'note' => ['nullable', 'string', 'max:280'],
        ]);

        if (! $membership->isManager() && $membership->staff_member_id !== $data['from_staff_id']) {
            abort(403, 'Staff can offer a swap only from their own shift.');
        }

        $fromShift = Shift::query()->where('organization_id', $organization->id)->where('id', $data['from_shift_id'])->first();
        if (! $fromShift || $fromShift->assigned_staff_id !== $data['from_staff_id']) {
            throw ValidationException::withMessages(['from_shift_id' => 'That shift is not assigned to the offering staff member.']);
        }

        $swap = SwapOffer::query()->create([
            'id' => Ids::make('swap'),
            'organization_id' => $organization->id,
            'from_staff_id' => $data['from_staff_id'],
            'from_shift_id' => $data['from_shift_id'],
            'to_staff_id' => $data['to_staff_id'],
            'to_shift_id' => $data['to_shift_id'] ?? null,
            'note' => mb_substr((string) ($data['note'] ?? ''), 0, 280),
            'status' => 'pending',
        ]);

        $summary = $request->user()->name.' offered a swap at '.$organization->name.'.';
        $this->audit->record($organization, $request->user()->name, 'swap-offer', $summary);
        $this->notifier->staffMember($organization, $data['to_staff_id'], new SwapOffered($organization, $swap, $summary));

        return response()->json($this->state->snapshot($organization->fresh(), $membership), 201);
    }

    public function accept(Request $request, Organization $organization, string $swap): JsonResponse
    {
        return $this->staffDecision($request, $organization, $swap, true);
    }

    public function decline(Request $request, Organization $organization, string $swap): JsonResponse
    {
        return $this->staffDecision($request, $organization, $swap, false);
    }

    public function approve(Request $request, Organization $organization, string $swap): JsonResponse
    {
        Gate::authorize('manage', $organization);
        $offer = $this->swap($organization, $swap);
        if (! in_array($offer->status, ['pending', 'accepted'], true)) {
            throw ValidationException::withMessages(['status' => 'This swap cannot be approved.']);
        }

        $this->coverage->applyApprovedSwap($organization, $offer->from_shift_id, $offer->to_staff_id, $offer->to_shift_id, $offer->from_staff_id);
        $offer->status = 'approved';
        $offer->save();
        $this->audit->record($organization, $request->user()->name, 'swap-approved', 'Approved a swap and updated the schedule.');

        return response()->json($this->state->snapshot($organization->fresh(), $request->attributes->get('membership')));
    }

    public function reject(Request $request, Organization $organization, string $swap): JsonResponse
    {
        Gate::authorize('manage', $organization);
        $offer = $this->swap($organization, $swap);
        $offer->status = 'declined';
        $offer->save();
        $this->audit->record($organization, $request->user()->name, 'swap-declined', 'Declined a swap offer.');

        return response()->json($this->state->snapshot($organization->fresh(), $request->attributes->get('membership')));
    }

    private function staffDecision(Request $request, Organization $organization, string $swapId, bool $accepted): JsonResponse
    {
        Gate::authorize('staffAct', $organization);
        $membership = $request->attributes->get('membership');
        $offer = $this->swap($organization, $swapId);
        if (! $membership->isManager() && $membership->staff_member_id !== $offer->to_staff_id) {
            abort(403);
        }
        if ($offer->status !== 'pending') {
            throw ValidationException::withMessages(['status' => 'This swap is no longer pending.']);
        }

        if ($accepted) {
            $offer->status = 'accepted';
            $offer->accepted_at = now();
            $offer->save();
            $summary = $request->user()->name.' accepted a swap at '.$organization->name.'.';
            $this->audit->record($organization, $request->user()->name, 'swap-accepted', $summary);
            $this->notifier->staffMember($organization, $offer->from_staff_id, new SwapAccepted($organization, $offer, $summary));
            $this->notifier->managers($organization, new SwapAccepted($organization, $offer, $summary));
        } else {
            $offer->status = 'declined';
            $offer->save();
            $this->audit->record($organization, $request->user()->name, 'swap-declined', 'A staff member declined a swap.');
        }

        return response()->json($this->state->snapshot($organization->fresh(), $membership));
    }

    private function swap(Organization $organization, string $id): SwapOffer
    {
        return SwapOffer::query()->where('organization_id', $organization->id)->where('id', $id)->firstOrFail();
    }
}
