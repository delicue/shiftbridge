<?php

namespace App\Services;

use App\Models\Organization;
use App\Models\StaffMember;
use App\Support\Ids;
use Illuminate\Support\Collection;

class CsvImporter
{
    /**
     * @return array{ok: bool, errors: list<string>, imported: int}
     */
    public function import(Organization $organization, string $text): array
    {
        $limits = config('shiftbridge.limits');
        if (strlen($text) > $limits['csv_chars']) {
            return ['ok' => false, 'errors' => ['CSV is too large. Use a file under 200 KB.'], 'imported' => 0];
        }

        $lines = preg_split("/\r\n|\n|\r/", str_replace("\u{FEFF}", '', $text)) ?: [];
        $lines = array_values(array_filter(array_map('trim', $lines), fn ($line) => $line !== ''));

        if ($lines === []) {
            return ['ok' => false, 'errors' => ['CSV is empty.'], 'imported' => 0];
        }
        if (count($lines) - 1 > $limits['csv_rows']) {
            return ['ok' => false, 'errors' => ['CSV has too many rows. The limit is '.$limits['csv_rows'].' shifts.'], 'imported' => 0];
        }

        $header = array_map(fn ($value) => strtolower(preg_replace('/\s+/', '_', trim($value)) ?? ''), str_getcsv($lines[0]));
        $required = ['date', 'start', 'end', 'role', 'staff_name'];
        $errors = [];
        foreach ($required as $column) {
            if (! in_array($column, $header, true)) {
                $errors[] = "Missing required column: {$column}.";
            }
        }
        if ($errors !== []) {
            return ['ok' => false, 'errors' => $errors, 'imported' => 0];
        }

        $staff = $organization->staffMembers()->get();
        $roles = $staff->pluck('role')->unique()->values()->all();
        $parsed = [];

        foreach (array_slice($lines, 1) as $rowIndex => $line) {
            $rowNumber = $rowIndex + 2;
            $cells = str_getcsv($line);
            $date = $cells[array_search('date', $header, true)] ?? '';
            $start = $cells[array_search('start', $header, true)] ?? '';
            $end = $cells[array_search('end', $header, true)] ?? '';
            $role = $cells[array_search('role', $header, true)] ?? '';
            $staffName = $cells[array_search('staff_name', $header, true)] ?? '';

            foreach ([$date, $start, $end, $role, $staffName] as $cell) {
                if (strlen((string) $cell) > $limits['csv_cell']) {
                    $errors[] = "Row {$rowNumber}: a cell is longer than {$limits['csv_cell']} characters.";
                    continue 2;
                }
            }

            if (! $this->validDate($date)) {
                $errors[] = "Row {$rowNumber}: invalid date \"{$this->clip($date)}\".";
            }
            if (! $this->validTime($start)) {
                $errors[] = "Row {$rowNumber}: invalid start time \"{$this->clip($start)}\".";
            }
            if (! $this->validTime($end)) {
                $errors[] = "Row {$rowNumber}: invalid end time \"{$this->clip($end)}\".";
            }
            if (! in_array($role, $roles, true) && ! in_array($role, ['RN', 'MA', 'Front Desk', 'Cook', 'Server', 'Host'], true)) {
                $errors[] = "Row {$rowNumber}: unknown role \"{$this->clip($role)}\".";
            }

            $person = $staff->first(fn (StaffMember $member) => strcasecmp($member->name, $staffName) === 0);
            if (! $person) {
                $errors[] = "Row {$rowNumber}: unknown staff name \"{$this->clip($staffName)}\".";
            } elseif ($person->role !== $role) {
                $errors[] = "Row {$rowNumber}: {$person->name} is {$person->role}, not {$role}.";
            }

            if ($person && $this->validDate($date) && $this->validTime($start) && $this->validTime($end) && $person->role === $role) {
                $parsed[] = [
                    'date' => $date,
                    'start' => str_pad($start, 5, '0', STR_PAD_LEFT),
                    'end' => str_pad($end, 5, '0', STR_PAD_LEFT),
                    'role' => $role,
                    'assigned_staff_id' => $person->id,
                ];
            }
        }

        if ($errors !== []) {
            return ['ok' => false, 'errors' => $errors, 'imported' => 0];
        }

        $dates = collect($parsed)->pluck('date')->unique()->all();
        $organization->shifts()->whereIn('date', $dates)->delete();

        foreach ($parsed as $index => $row) {
            $organization->shifts()->create([
                'id' => Ids::make('imp-'.$index),
                'date' => $row['date'],
                'start' => $row['start'],
                'end' => $row['end'],
                'role' => $row['role'],
                'assigned_staff_id' => $row['assigned_staff_id'],
                'original_staff_id' => $row['assigned_staff_id'],
            ]);
        }

        if ($parsed !== []) {
            $organization->week_start = collect($parsed)->pluck('date')->sort()->first();
            $organization->save();
        }

        return ['ok' => true, 'errors' => [], 'imported' => count($parsed)];
    }

    public function export(Organization $organization): string
    {
        $staff = $organization->staffMembers()->get()->keyBy('id');
        $rows = ['date,start,end,role,staff_name'];
        foreach ($organization->shifts()->orderBy('date')->orderBy('start')->orderBy('id')->get() as $shift) {
            $name = $staff[$shift->assigned_staff_id]->name ?? '';
            $rows[] = implode(',', array_map([$this, 'escape'], [
                $shift->date->toDateString(),
                $shift->start,
                $shift->end,
                $shift->role,
                $name,
            ]));
        }

        return implode("\n", $rows);
    }

    public function escape(string $value): string
    {
        $cell = str_replace("\r\n", "\n", $value);
        if (preg_match('/^[=+\-@\t\r]/', $cell) === 1) {
            $cell = "'".$cell;
        }
        if (preg_match('/[",\n\r]/', $cell) === 1) {
            return '"'.str_replace('"', '""', $cell).'"';
        }

        return $cell;
    }

    private function validDate(string $value): bool
    {
        if (! preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $match)) {
            return false;
        }

        return checkdate((int) $match[2], (int) $match[3], (int) $match[1]);
    }

    private function validTime(string $value): bool
    {
        return preg_match('/^(\d{1,2}):(\d{2})$/', $value) === 1
            && (int) explode(':', $value)[0] <= 23
            && (int) explode(':', $value)[1] <= 59;
    }

    private function clip(string $value): string
    {
        return strlen($value) > 120 ? substr($value, 0, 120).'…' : $value;
    }
}
