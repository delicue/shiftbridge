<?php

use App\Models\Membership;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->beforeEach(function () {
        $this->withHeaders([
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/',
        ]);
    })
    ->in('Feature');

function clinicOrg(): Organization
{
    return Organization::query()->where('slug', 'harbor-street-clinic')->firstOrFail();
}

function restaurantOrg(): Organization
{
    return Organization::query()->where('slug', 'nightjar-kitchen')->firstOrFail();
}

function userByEmail(string $email): User
{
    return User::query()->where('email', $email)->firstOrFail();
}

function seedDemo(): void
{
    test()->seed(\Database\Seeders\DemoOrganizationSeeder::class);
}

function membershipFor(User $user, Organization $organization): Membership
{
    return Membership::query()
        ->where('user_id', $user->id)
        ->where('organization_id', $organization->id)
        ->firstOrFail();
}
