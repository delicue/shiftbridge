<?php

namespace Database\Factories;

use App\Models\Organization;
use App\Models\SwapOffer;
use App\Support\Ids;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SwapOffer>
 */
class SwapOfferFactory extends Factory
{
    public function definition(): array
    {
        return [
            'id' => Ids::make('swap'),
            'organization_id' => Organization::factory(),
            'from_staff_id' => 'staff-a',
            'from_shift_id' => 'shift-a',
            'to_staff_id' => 'staff-b',
            'to_shift_id' => null,
            'note' => '',
            'status' => 'pending',
        ];
    }
}
