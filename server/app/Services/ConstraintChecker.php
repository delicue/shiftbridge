<?php

namespace App\Services;

use App\Models\Shift;
use App\Models\StaffMember;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class ConstraintChecker
{
    /**
     * @param  Collection<int, StaffMember>  $staff
     * @param  Collection<int, Shift>  $shifts
     * @return list<string>
     */
    public function evaluate(StaffMember $person, Shift $target, Collection $shifts, ?string $absentStaffId = null, array $ignoreShiftIds = []): array
    {
        $failures = [];

        if ($absentStaffId && $person->id === $absentStaffId) {
            $failures[] = "{$person->name} is the person who called out.";
        }

        if ($person->role !== $target->role) {
            $failures[] = "{$person->name} is {$person->role}, but this shift needs {$target->role}.";
        }

        if ($target->assigned_staff_id === $person->id) {
            $failures[] = "{$person->name} is already assigned to this shift.";
        }

        if (! $this->isAvailable($person, $target)) {
            $failures[] = "{$person->name} is not available on {$target->date->toDateString()} {$target->start}–{$target->end}.";
        }

        $current = $shifts->filter(
            fn (Shift $shift) => $shift->assigned_staff_id === $person->id && ! in_array($shift->id, $ignoreShiftIds, true)
        );

        foreach ($current as $existing) {
            if ($existing->id === $target->id) {
                continue;
            }
            if ($this->overlaps($existing, $target)) {
                $failures[] = "{$person->name} already works {$existing->date->toDateString()} {$existing->start}–{$existing->end}, which overlaps this shift.";
            }
        }

        $timeline = $current
            ->filter(fn (Shift $shift) => $shift->id !== $target->id)
            ->push($target)
            ->sortBy(fn (Shift $shift) => $shift->date->toDateString().' '.$shift->start)
            ->values();

        for ($index = 0; $index < $timeline->count() - 1; $index++) {
            $earlier = $timeline[$index];
            $later = $timeline[$index + 1];
            if ($this->overlaps($earlier, $later)) {
                continue;
            }
            $rest = $this->restHours($earlier, $later);
            if ($rest < $person->min_rest_hours) {
                $failures[] = "{$person->name} would have only ".number_format($rest, 1)."h rest; {$person->min_rest_hours}h is required.";
            }
        }

        $projected = $this->weeklyHours($shifts, $person->id, $ignoreShiftIds)
            + ($target->assigned_staff_id === $person->id ? 0 : $this->durationHours($target));

        if ($projected > $person->max_hours) {
            $failures[] = "{$person->name} would reach ".number_format($projected, 1)."h this week, above the {$person->max_hours}h cap.";
        }

        return $failures;
    }

    public function isAvailable(StaffMember $person, Shift $shift): bool
    {
        $day = $this->weekday($shift->date->toDateString());
        $start = $this->minutes($shift->start);
        $end = $this->minutes($shift->end);
        if ($start === null || $end === null) {
            return false;
        }
        $overnight = $end <= $start;

        foreach ($person->availability as $window) {
            if ((int) $window->day !== $day) {
                continue;
            }
            $windowStart = $this->minutes($window->start);
            $windowEnd = $this->minutes($window->end);
            if ($windowStart === null || $windowEnd === null) {
                continue;
            }
            if ($overnight) {
                if ($windowStart <= $start && $windowEnd >= $end && $windowEnd <= $windowStart) {
                    return true;
                }
                continue;
            }
            if ($windowEnd <= $windowStart) {
                if ($start >= $windowStart) {
                    return true;
                }
                continue;
            }
            if ($start >= $windowStart && $end <= $windowEnd) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  Collection<int, Shift>  $shifts
     */
    public function weeklyHours(Collection $shifts, string $staffId, array $ignoreShiftIds = []): float
    {
        return $shifts
            ->filter(fn (Shift $shift) => $shift->assigned_staff_id === $staffId && ! in_array($shift->id, $ignoreShiftIds, true))
            ->sum(fn (Shift $shift) => $this->durationHours($shift));
    }

    public function durationHours(Shift $shift): float
    {
        return ($this->endMs($shift) - $this->startMs($shift)) / 3_600_000;
    }

    private function overlaps(Shift $a, Shift $b): bool
    {
        return $this->startMs($a) < $this->endMs($b) && $this->startMs($b) < $this->endMs($a);
    }

    private function restHours(Shift $earlier, Shift $later): float
    {
        return ($this->startMs($later) - $this->endMs($earlier)) / 3_600_000;
    }

    private function startMs(Shift $shift): int
    {
        $start = $this->minutes($shift->start) ?? 0;

        return Carbon::parse($shift->date->toDateString().' 00:00:00', 'UTC')->getTimestampMs() + $start * 60_000;
    }

    private function endMs(Shift $shift): int
    {
        $start = $this->minutes($shift->start) ?? 0;
        $end = $this->minutes($shift->end) ?? 0;
        $date = $shift->date->toDateString();
        if ($end <= $start) {
            $date = Carbon::parse($date, 'UTC')->addDay()->toDateString();
        }

        return Carbon::parse($date.' 00:00:00', 'UTC')->getTimestampMs() + $end * 60_000;
    }

    private function minutes(string $value): ?int
    {
        if (! preg_match('/^(\d{1,2}):(\d{2})$/', trim($value), $match)) {
            return null;
        }
        $hours = (int) $match[1];
        $minutes = (int) $match[2];
        if ($hours > 23 || $minutes > 59) {
            return null;
        }

        return $hours * 60 + $minutes;
    }

    private function weekday(string $date): int
    {
        $utcDay = Carbon::parse($date, 'UTC')->dayOfWeek;

        return ($utcDay + 6) % 7;
    }
}
