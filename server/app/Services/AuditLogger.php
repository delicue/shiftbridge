<?php

namespace App\Services;

use App\Models\AuditEntry;
use App\Models\Organization;
use App\Support\Ids;

class AuditLogger
{
    public function record(Organization $organization, string $actor, string $action, string $details): AuditEntry
    {
        $entry = AuditEntry::query()->create([
            'id' => Ids::make('audit'),
            'organization_id' => $organization->id,
            'actor' => mb_substr($actor, 0, 80),
            'action' => mb_substr($action, 0, 40),
            'details' => mb_substr($details, 0, 400),
            'created_at' => now(),
        ]);

        $keep = (int) config('shiftbridge.limits.audit');
        $ids = AuditEntry::query()
            ->where('organization_id', $organization->id)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->skip($keep)
            ->take(1000)
            ->pluck('id');

        if ($ids->isNotEmpty()) {
            AuditEntry::query()->whereIn('id', $ids)->delete();
        }

        return $entry;
    }
}
