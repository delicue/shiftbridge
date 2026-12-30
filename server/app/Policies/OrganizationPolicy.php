<?php

namespace App\Policies;

use App\Models\Membership;
use App\Models\Organization;
use App\Models\User;

class OrganizationPolicy
{
    public function view(User $user, Organization $organization): bool
    {
        return $this->membership($user, $organization) !== null;
    }

    public function manage(User $user, Organization $organization): bool
    {
        return $this->membership($user, $organization)?->isManager() ?? false;
    }

    public function own(User $user, Organization $organization): bool
    {
        return $this->membership($user, $organization)?->role === 'owner';
    }

    public function staffAct(User $user, Organization $organization): bool
    {
        return $this->membership($user, $organization) !== null;
    }

    private function membership(User $user, Organization $organization): ?Membership
    {
        return Membership::query()
            ->where('organization_id', $organization->id)
            ->where('user_id', $user->id)
            ->first();
    }
}
