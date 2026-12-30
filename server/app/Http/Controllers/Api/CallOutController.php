<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CallOut;
use App\Models\CoverOffer;
use App\Models\Membership;
use App\Models\Organization;
use App\Models\Shift;
use App\Notifications\CallOutReported;
use App\Notifications\CoverOfferSent;
use App\Services\AuditLogger;
use App\Services\CoverageService;
use App\Services\Notifier;
use App\Services\OrganizationState;
use App\Support\Ids;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class CallOutController extends Controller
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
            'shift_id' => ['required', 'string', 'max:80'],
            'staff_member_id' => ['nullable', 'string', 'max:80'],
            'message' => ['nullable', 'string', 'max:280'],
        ]);

        $shift = Shift::query()->where('organization_id', $organization->id)->where('id', $data['shift_id'])->first();
        if (! $shift) {
            throw ValidationException::withMessages(['shift_id' => 'Unknown shift.']);
        }

        $staffId = $data['staff_member_id'] ?? $shift->assigned_staff_id;
        if (! $membership->isManager() && $membership->staff_member_id !== $staffId) {
            abort(403, 'Staff can report a call-out only for their own shift.');
        }

        $callOut = CallOut::query()->create([
            'id' => Ids::make('call'),
            'organization_id' => $organization->id,
            'shift_id' => $shift->id,
            'staff_member_id' => $staffId,
            'reported_by' => $request->user()->id,
            'message' => mb_substr((string) ($data['message'] ?? ''), 0, 280),
            'status' => 'open',
        ]);

        $summary = ($request->user()->name).' reported a call-out for '.$shift->date->toDateString().' '.$shift->start.'–'.$shift->end.' '.$shift->role.'.';
        $this->audit->record($organization, $request->user()->name, 'call-out', $summary);
        $this->notifier->managers($organization, new CallOutReported($organization, $callOut, $summary));

        return response()->json($this->state->snapshot($organization->fresh(), $membership), 201);
    }

    public function offerCover(Request $request, Organization $organization, string $callOut): JsonResponse
    {
        Gate::authorize('manage', $organization);
        $data = $request->validate([
            'staff_member_id' => ['required', 'string', 'max:80'],
        ]);

        $report = CallOut::query()->where('organization_id', $organization->id)->where('id', $callOut)->firstOrFail();
        $offer = CoverOffer::query()->create([
            'id' => Ids::make('cover'),
            'organization_id' => $organization->id,
            'call_out_id' => $report->id,
            'shift_id' => $report->shift_id,
            'staff_member_id' => $data['staff_member_id'],
            'status' => 'pending',
        ]);

        $summary = 'You were asked to cover a shift at '.$organization->name.'.';
        $this->audit->record($organization, $request->user()->name, 'cover-offer', $summary);
        $this->notifier->staffMember($organization, $data['staff_member_id'], new CoverOfferSent($organization, $offer, $summary));

        return response()->json($this->state->snapshot($organization->fresh(), $request->attributes->get('membership')), 201);
    }

    public function acceptCover(Request $request, Organization $organization, string $coverOffer): JsonResponse
    {
        Gate::authorize('staffAct', $organization);
        /** @var Membership $membership */
        $membership = $request->attributes->get('membership');
        $offer = CoverOffer::query()->where('organization_id', $organization->id)->where('id', $coverOffer)->firstOrFail();

        if (! $membership->isManager() && $membership->staff_member_id !== $offer->staff_member_id) {
            abort(403);
        }
        if ($offer->status !== 'pending') {
            throw ValidationException::withMessages(['status' => 'This cover offer is no longer pending.']);
        }

        $callOut = CallOut::query()->where('id', $offer->call_out_id)->first();
        $this->coverage->assign($organization, $offer->shift_id, $offer->staff_member_id, $callOut?->staff_member_id, $request->user()->name);
        $offer->status = 'accepted';
        $offer->save();
        CoverOffer::query()->where('call_out_id', $offer->call_out_id)->where('id', '!=', $offer->id)->where('status', 'pending')->update(['status' => 'declined']);

        return response()->json($this->state->snapshot($organization->fresh(), $membership));
    }

    public function declineCover(Request $request, Organization $organization, string $coverOffer): JsonResponse
    {
        Gate::authorize('staffAct', $organization);
        $membership = $request->attributes->get('membership');
        $offer = CoverOffer::query()->where('organization_id', $organization->id)->where('id', $coverOffer)->firstOrFail();
        if (! $membership->isManager() && $membership->staff_member_id !== $offer->staff_member_id) {
            abort(403);
        }
        $offer->status = 'declined';
        $offer->save();
        $this->audit->record($organization, $request->user()->name, 'cover-declined', 'A cover offer was declined.');

        return response()->json($this->state->snapshot($organization->fresh(), $membership));
    }
}
