<?php

namespace Database\Factories;

use App\Models\Organization;
use App\Models\StaffMember;
use App\Support\Ids;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StaffMember>
 */
class StaffMemberFactory extends Factory
{
    public function definition(): array
    {
        return [
            'id' => Ids::make('staff'),
            'organization_id' => Organization::factory(),
            'name' => fake()->name(),
            'role' => 'RN',
            'max_hours' => 40,
            'min_rest_hours' => 8,
            'recent_extra_shifts' => 0,
        ];
    }
}
