<?php

namespace App\Services;

use App\Models\Membership;
use App\Models\Organization;
use App\Models\StaffMember;
use App\Models\User;
use Illuminate\Notifications\Notification;

class Notifier
{
    public function managers(Organization $organization, Notification $notification): void
    {
        $userIds = Membership::query()
            ->where('organization_id', $organization->id)
            ->whereIn('role', ['owner', 'manager'])
            ->pluck('user_id');

        User::query()->whereIn('id', $userIds)->get()->each(
            fn (User $user) => $user->notify($notification)
        );
    }

    public function staffMember(Organization $organization, string $staffMemberId, Notification $notification): void
    {
        $staff = StaffMember::query()
            ->where('organization_id', $organization->id)
            ->where('id', $staffMemberId)
            ->first();

        if ($staff?->user) {
            $staff->user->notify($notification);
        }
    }
}
