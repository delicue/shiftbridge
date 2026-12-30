<?php

namespace App\Services;

use App\Models\Membership;
use App\Models\Organization;
use App\Models\User;

class OrganizationState
{
    public function membership(User $user, Organization $organization): ?Membership
    {
        return Membership::query()
            ->where('organization_id', $organization->id)
            ->where('user_id', $user->id)
            ->first();
    }

    /**
     * @return array<string, mixed>
     */
    public function snapshot(Organization $organization, Membership $membership): array
    {
        $organization->load([
            'staffMembers.availability',
            'shifts',
            'swapOffers',
            'callOuts',
            'coverOffers',
            'auditEntries',
        ]);

        $staff = $organization->staffMembers->map(fn ($person) => [
            'id' => $person->id,
            'name' => $person->name,
            'role' => $person->role,
            'teamId' => $organization->slug,
            'maxHours' => $person->max_hours,
            'minRestHours' => $person->min_rest_hours,
            'recentExtraShifts' => $person->recent_extra_shifts,
            'userId' => $person->user_id,
            'availability' => $person->availability->map(fn ($window) => [
                'day' => (int) $window->day,
                'start' => $window->start,
                'end' => $window->end,
            ])->values(),
        ])->values();

        $shifts = $organization->shifts
            ->sortBy(fn ($shift) => $shift->date->toDateString().$shift->start.$shift->id)
            ->values()
            ->map(fn ($shift) => [
                'id' => $shift->id,
                'teamId' => $organization->slug,
                'date' => $shift->date->toDateString(),
                'start' => $shift->start,
                'end' => $shift->end,
                'role' => $shift->role,
                'assignedStaffId' => $shift->assigned_staff_id,
                'originalStaffId' => $shift->original_staff_id,
            ]);

        $swaps = $organization->swapOffers->sortByDesc('created_at')->values()->map(fn ($swap) => [
            'id' => $swap->id,
            'teamId' => $organization->slug,
            'fromStaffId' => $swap->from_staff_id,
            'fromShiftId' => $swap->from_shift_id,
            'toStaffId' => $swap->to_staff_id,
            'toShiftId' => $swap->to_shift_id,
            'note' => $swap->note,
            'status' => $swap->status,
            'createdAt' => optional($swap->created_at)?->toISOString(),
        ]);

        $callOuts = $organization->callOuts->sortByDesc('created_at')->values()->map(fn ($callOut) => [
            'id' => $callOut->id,
            'shiftId' => $callOut->shift_id,
            'staffMemberId' => $callOut->staff_member_id,
            'message' => $callOut->message,
            'status' => $callOut->status,
            'createdAt' => optional($callOut->created_at)?->toISOString(),
        ]);

        $coverOffers = $organization->coverOffers->sortByDesc('created_at')->values()->map(fn ($offer) => [
            'id' => $offer->id,
            'callOutId' => $offer->call_out_id,
            'shiftId' => $offer->shift_id,
            'staffMemberId' => $offer->staff_member_id,
            'status' => $offer->status,
            'createdAt' => optional($offer->created_at)?->toISOString(),
        ]);

        $audit = $organization->auditEntries->sortByDesc('created_at')->values()->map(fn ($entry) => [
            'id' => $entry->id,
            'teamId' => $organization->slug,
            'timestamp' => optional($entry->created_at)?->toISOString(),
            'actor' => $entry->actor,
            'action' => $entry->action,
            'details' => $entry->details,
        ]);

        $imported = \App\Models\LocalImport::query()
            ->where('user_id', $membership->user_id)
            ->where('organization_id', $organization->id)
            ->exists();

        return [
            'organization' => [
                'id' => $organization->id,
                'name' => $organization->name,
                'slug' => $organization->slug,
                'industry' => $organization->industry,
                'weekStart' => $organization->week_start->toDateString(),
                'isDemo' => $organization->is_demo,
            ],
            'membership' => [
                'role' => $membership->role,
                'staffMemberId' => $membership->staff_member_id,
                'isManager' => $membership->isManager(),
            ],
            'importedLocalState' => $imported,
            'staff' => $staff,
            'shifts' => $shifts,
            'swaps' => $swaps,
            'callOuts' => $callOuts,
            'coverOffers' => $coverOffers,
            'audit' => $audit,
        ];
    }
}
