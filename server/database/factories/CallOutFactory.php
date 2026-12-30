<?php

namespace Database\Factories;

use App\Models\CallOut;
use App\Models\Organization;
use App\Support\Ids;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CallOut>
 */
class CallOutFactory extends Factory
{
    public function definition(): array
    {
        return [
            'id' => Ids::make('call'),
            'organization_id' => Organization::factory(),
            'shift_id' => 'shift-a',
            'staff_member_id' => 'staff-a',
            'message' => '',
            'status' => 'open',
        ];
    }
}
