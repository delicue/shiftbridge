<?php

namespace Database\Factories;

use App\Models\CoverOffer;
use App\Models\Organization;
use App\Support\Ids;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CoverOffer>
 */
class CoverOfferFactory extends Factory
{
    public function definition(): array
    {
        return [
            'id' => Ids::make('cover'),
            'organization_id' => Organization::factory(),
            'call_out_id' => 'call-a',
            'shift_id' => 'shift-a',
            'staff_member_id' => 'staff-b',
            'status' => 'pending',
        ];
    }
}
