<?php

namespace Database\Factories;

use App\Models\Organization;
use App\Models\Shift;
use App\Support\Ids;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Shift>
 */
class ShiftFactory extends Factory
{
    public function definition(): array
    {
        return [
            'id' => Ids::make('shift'),
            'organization_id' => Organization::factory(),
            'date' => '2026-12-29',
            'start' => '07:00',
            'end' => '15:00',
            'role' => 'RN',
            'assigned_staff_id' => null,
            'original_staff_id' => null,
        ];
    }
}
