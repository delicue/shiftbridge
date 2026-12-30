<?php

namespace Database\Seeders;

use App\Models\Membership;
use App\Models\Organization;
use App\Models\StaffMember;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoOrganizationSeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('data/demo-seed.json');
        $seed = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
        $password = (string) (config('shiftbridge.demo_password') ?: 'ShiftBridge-Demo-2026!');

        $clinic = $this->organization('Harbor Street Clinic', 'harbor-street-clinic', 'clinic', $seed['weekStart']);
        $restaurant = $this->organization('Nightjar Kitchen', 'nightjar-kitchen', 'restaurant', $seed['weekStart']);

        $this->staff($clinic, $seed['clinicStaff']);
        $this->staff($restaurant, $seed['restaurantStaff']);
        $this->shifts($clinic, $seed['clinicShifts']);
        $this->shifts($restaurant, $seed['restaurantShifts']);

        foreach ($seed['swaps'] as $swap) {
            $org = $swap['teamId'] === 'clinic' ? $clinic : $restaurant;
            $org->swapOffers()->updateOrCreate(
                ['id' => $swap['id']],
                [
                    'from_staff_id' => $swap['fromStaffId'],
                    'from_shift_id' => $swap['fromShiftId'],
                    'to_staff_id' => $swap['toStaffId'],
                    'to_shift_id' => $swap['toShiftId'],
                    'note' => $swap['note'],
                    'status' => $swap['status'],
                ],
            );
        }

        foreach ($seed['audit'] as $entry) {
            $org = $entry['teamId'] === 'clinic' ? $clinic : $restaurant;
            $org->auditEntries()->updateOrCreate(
                ['id' => $entry['id']],
                [
                    'actor' => $entry['actor'],
                    'action' => $entry['action'],
                    'details' => $entry['details'],
                    'created_at' => $entry['timestamp'],
                ],
            );
        }

        $this->account($clinic, 'Avery Chen', 'owner@harborstreet.example', 'owner', null, $password);
        $this->account($clinic, 'Morgan Blake', 'manager@harborstreet.example', 'manager', null, $password);
        $this->account($clinic, 'Maria Santos', 'maria.santos@harborstreet.example', 'staff', 'c-maria', $password);
        $this->account($clinic, 'Chris Nguyen', 'chris.nguyen@harborstreet.example', 'staff', 'c-chris', $password);
        $this->account($clinic, 'Aisha Rahman', 'aisha.rahman@harborstreet.example', 'staff', 'c-aisha', $password);

        $this->account($restaurant, 'Riley Gomez', 'owner@nightjar.example', 'owner', null, $password);
        $this->account($restaurant, 'Sam Ortega', 'manager@nightjar.example', 'manager', null, $password);
        $this->account($restaurant, 'Jonah Lee', 'jonah.lee@nightjar.example', 'staff', 'r-jonah', $password);
        $this->account($restaurant, 'Nina Patel', 'nina.patel@nightjar.example', 'staff', 'r-nina', $password);
    }

    private function organization(string $name, string $slug, string $industry, string $weekStart): Organization
    {
        return Organization::query()->updateOrCreate(
            ['slug' => $slug],
            [
                'name' => $name,
                'industry' => $industry,
                'week_start' => $weekStart,
                'is_demo' => true,
            ],
        );
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     */
    private function staff(Organization $organization, array $rows): void
    {
        foreach ($rows as $row) {
            $person = StaffMember::query()->updateOrCreate(
                ['id' => $row['id']],
                [
                    'organization_id' => $organization->id,
                    'name' => $row['name'],
                    'role' => $row['role'],
                    'max_hours' => $row['maxHours'],
                    'min_rest_hours' => $row['minRestHours'],
                    'recent_extra_shifts' => $row['recentExtraShifts'],
                ],
            );
            $person->availability()->delete();
            foreach ($row['availability'] as $window) {
                $person->availability()->create([
                    'day' => $window['day'],
                    'start' => $window['start'],
                    'end' => $window['end'],
                ]);
            }
        }
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     */
    private function shifts(Organization $organization, array $rows): void
    {
        foreach ($rows as $row) {
            $organization->shifts()->updateOrCreate(
                ['id' => $row['id']],
                [
                    'date' => $row['date'],
                    'start' => $row['start'],
                    'end' => $row['end'],
                    'role' => $row['role'],
                    'assigned_staff_id' => $row['assignedStaffId'],
                    'original_staff_id' => $row['originalStaffId'],
                ],
            );
        }
    }

    private function account(Organization $organization, string $name, string $email, string $role, ?string $staffId, string $password): void
    {
        $user = User::query()->updateOrCreate(
            ['email' => $email],
            ['name' => $name, 'password' => Hash::make($password)],
        );

        Membership::query()->updateOrCreate(
            ['organization_id' => $organization->id, 'user_id' => $user->id],
            ['role' => $role, 'staff_member_id' => $staffId],
        );

        if ($staffId) {
            StaffMember::query()->where('id', $staffId)->update(['user_id' => $user->id]);
        }
    }
}
