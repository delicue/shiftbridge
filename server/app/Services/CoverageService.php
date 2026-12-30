<?php

namespace App\Services;

use App\Models\CallOut;
use App\Models\Organization;
use App\Models\Shift;
use App\Models\StaffMember;
use Illuminate\Validation\ValidationException;

class CoverageService
{
    public function __construct(
        private ConstraintChecker $constraints,
        private AuditLogger $audit,
    ) {}

    public function assign(Organization $organization, string $shiftId, string $staffId, ?string $absentStaffId, string $actor): Shift
    {
        $shift = $this->shift($organization, $shiftId);
        $person = $this->staff($organization, $staffId);
        $shifts = $organization->shifts()->get();
        $person->load('availability');

        $failures = $this->constraints->evaluate($person, $shift, $shifts, $absentStaffId);
        if ($failures !== []) {
            throw ValidationException::withMessages(['staff_id' => $failures]);
        }

        $shift->assigned_staff_id = $person->id;
        $shift->save();
        $person->increment('recent_extra_shifts');

        CallOut::query()
            ->where('organization_id', $organization->id)
            ->where('shift_id', $shift->id)
            ->where('status', 'open')
            ->update(['status' => 'covered']);

        $this->audit->record(
            $organization,
            $actor,
            'coverage',
            "{$person->name} covered {$shift->date->toDateString()} {$shift->start}–{$shift->end} {$shift->role}."
        );

        return $shift->fresh();
    }

    /**
     * @param  list<array{staffId: string, fromShiftId: ?string, toShiftId: string}>  $steps
     */
    public function applyChain(Organization $organization, array $steps, string $actor, string $summary): void
    {
        $shifts = $organization->shifts()->get()->keyBy('id');

        foreach ($steps as $step) {
            if (! empty($step['fromShiftId'])) {
                $from = $shifts->get($step['fromShiftId']);
                if (! $from || $from->organization_id !== $organization->id) {
                    throw ValidationException::withMessages(['steps' => 'A chain step references an unknown shift.']);
                }
                $from->assigned_staff_id = null;
                $from->save();
            }
        }

        foreach ($steps as $step) {
            $person = $this->staff($organization, $step['staffId']);
            $target = $this->shift($organization, $step['toShiftId']);
            $person->load('availability');
            $current = $organization->shifts()->get();
            $failures = $this->constraints->evaluate($person, $target, $current);
            if ($failures !== []) {
                throw ValidationException::withMessages(['steps' => $failures]);
            }
            $target->assigned_staff_id = $person->id;
            $target->save();
            $person->increment('recent_extra_shifts');
        }

        $openShiftId = $steps[array_key_last($steps)]['toShiftId'] ?? null;
        if ($openShiftId) {
            CallOut::query()
                ->where('organization_id', $organization->id)
                ->where('shift_id', $openShiftId)
                ->where('status', 'open')
                ->update(['status' => 'covered']);
        }

        $this->audit->record($organization, $actor, 'swap-chain', $summary);
    }

    public function applyApprovedSwap(Organization $organization, string $fromShiftId, string $toStaffId, ?string $toShiftId, string $fromStaffId): void
    {
        $fromShift = $this->shift($organization, $fromShiftId);
        $fromShift->assigned_staff_id = $toStaffId;
        $fromShift->save();

        if ($toShiftId) {
            $toShift = $this->shift($organization, $toShiftId);
            $toShift->assigned_staff_id = $fromStaffId;
            $toShift->save();
        }
    }

    private function shift(Organization $organization, string $shiftId): Shift
    {
        $shift = Shift::query()->where('organization_id', $organization->id)->where('id', $shiftId)->first();
        if (! $shift) {
            throw ValidationException::withMessages(['shift_id' => 'Unknown shift for this organization.']);
        }

        return $shift;
    }

    private function staff(Organization $organization, string $staffId): StaffMember
    {
        $person = StaffMember::query()->where('organization_id', $organization->id)->where('id', $staffId)->first();
        if (! $person) {
            throw ValidationException::withMessages(['staff_id' => 'Unknown staff member for this organization.']);
        }

        return $person;
    }
}
