<?php

namespace App\Services;

use App\Models\LocalImport;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LocalStateImporter
{
    public function __construct(private AuditLogger $audit) {}

    /**
     * @param  array<string, mixed>  $payload
     */
    public function import(User $user, Organization $organization, array $payload): void
    {
        if (LocalImport::query()->where('user_id', $user->id)->where('organization_id', $organization->id)->exists()) {
            throw ValidationException::withMessages(['state' => 'This browser data was already imported for the organization.']);
        }

        $encoded = json_encode($payload);
        if (! is_string($encoded) || strlen($encoded) > (int) config('shiftbridge.limits.storage_chars')) {
            throw ValidationException::withMessages(['state' => 'Saved browser data is too large to import.']);
        }

        if (($payload['version'] ?? null) !== 1 || ! is_array($payload['staff'] ?? null) || ! is_array($payload['shifts'] ?? null)) {
            throw ValidationException::withMessages(['state' => 'Saved browser data is not a valid ShiftBridge snapshot.']);
        }

        $teamId = $this->teamFor($organization, $payload);
        $staffRows = array_values(array_filter($payload['staff'], fn ($row) => is_array($row) && ($row['teamId'] ?? null) === $teamId));
        $shiftRows = array_values(array_filter($payload['shifts'], fn ($row) => is_array($row) && ($row['teamId'] ?? null) === $teamId));
        $swapRows = array_values(array_filter($payload['swaps'] ?? [], fn ($row) => is_array($row) && ($row['teamId'] ?? null) === $teamId));
        $auditRows = array_values(array_filter($payload['audit'] ?? [], fn ($row) => is_array($row) && ($row['teamId'] ?? null) === $teamId));

        if ($staffRows === [] || count($staffRows) > config('shiftbridge.limits.staff') || count($shiftRows) > config('shiftbridge.limits.shifts')) {
            throw ValidationException::withMessages(['state' => 'Saved browser data failed schema checks.']);
        }

        DB::transaction(function () use ($user, $organization, $payload, $staffRows, $shiftRows, $swapRows, $auditRows) {
            $organization->coverOffers()->delete();
            $organization->callOuts()->delete();
            $organization->swapOffers()->delete();
            $organization->auditEntries()->delete();
            $organization->shifts()->delete();
            foreach ($organization->staffMembers as $person) {
                $person->availability()->delete();
            }
            $organization->staffMembers()->delete();

            foreach ($staffRows as $row) {
                $this->assertStaff($row);
                $person = $organization->staffMembers()->create([
                    'id' => $row['id'],
                    'name' => $row['name'],
                    'role' => $row['role'],
                    'max_hours' => (int) $row['maxHours'],
                    'min_rest_hours' => (int) $row['minRestHours'],
                    'recent_extra_shifts' => (int) $row['recentExtraShifts'],
                ]);
                foreach ($row['availability'] as $window) {
                    $person->availability()->create([
                        'day' => (int) $window['day'],
                        'start' => $window['start'],
                        'end' => $window['end'],
                    ]);
                }
            }

            foreach ($shiftRows as $row) {
                $this->assertShift($row);
                $organization->shifts()->create([
                    'id' => $row['id'],
                    'date' => $row['date'],
                    'start' => $row['start'],
                    'end' => $row['end'],
                    'role' => $row['role'],
                    'assigned_staff_id' => $row['assignedStaffId'],
                    'original_staff_id' => $row['originalStaffId'],
                ]);
            }

            foreach (array_slice($swapRows, 0, (int) config('shiftbridge.limits.swaps')) as $row) {
                $organization->swapOffers()->create([
                    'id' => $row['id'],
                    'from_staff_id' => $row['fromStaffId'],
                    'from_shift_id' => $row['fromShiftId'],
                    'to_staff_id' => $row['toStaffId'],
                    'to_shift_id' => $row['toShiftId'] ?? null,
                    'note' => mb_substr((string) ($row['note'] ?? ''), 0, 280),
                    'status' => in_array($row['status'] ?? '', ['pending', 'approved', 'declined'], true) ? $row['status'] : 'pending',
                ]);
            }

            foreach (array_slice($auditRows, 0, (int) config('shiftbridge.limits.audit')) as $row) {
                $organization->auditEntries()->create([
                    'id' => $row['id'],
                    'actor' => mb_substr((string) ($row['actor'] ?? 'Import'), 0, 80),
                    'action' => mb_substr((string) ($row['action'] ?? 'import'), 0, 40),
                    'details' => mb_substr((string) ($row['details'] ?? ''), 0, 400),
                    'created_at' => now(),
                ]);
            }

            if (isset($payload['weekStart']) && is_string($payload['weekStart'])) {
                $organization->week_start = $payload['weekStart'];
                $organization->save();
            }

            LocalImport::query()->create([
                'user_id' => $user->id,
                'organization_id' => $organization->id,
                'imported_at' => now(),
            ]);

            $this->audit->record($organization, $user->name, 'local-import', 'Imported a one-time browser snapshot into the shared schedule.');
        });
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function teamFor(Organization $organization, array $payload): string
    {
        $active = is_string($payload['activeTeamId'] ?? null) ? $payload['activeTeamId'] : '';
        if ($organization->slug === 'harbor-street-clinic') {
            return 'clinic';
        }
        if ($organization->slug === 'nightjar-kitchen') {
            return 'restaurant';
        }

        return $active !== '' ? $active : $organization->slug;
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function assertStaff(array $row): void
    {
        if (! $this->isId($row['id'] ?? null) || ! is_string($row['name'] ?? null) || strlen($row['name']) > 80) {
            throw ValidationException::withMessages(['state' => 'A staff record in the browser snapshot is invalid.']);
        }
        if (! is_array($row['availability'] ?? null) || count($row['availability']) > 21) {
            throw ValidationException::withMessages(['state' => 'A staff availability record is invalid.']);
        }
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function assertShift(array $row): void
    {
        if (! $this->isId($row['id'] ?? null) || ! is_string($row['date'] ?? null)) {
            throw ValidationException::withMessages(['state' => 'A shift record in the browser snapshot is invalid.']);
        }
    }

    private function isId(mixed $value): bool
    {
        return is_string($value) && preg_match('/^[A-Za-z0-9._:-]{1,80}$/', $value) === 1;
    }
}
