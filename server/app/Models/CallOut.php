<?php

namespace App\Models;

use Database\Factories\CallOutFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CallOut extends Model
{
    /** @use HasFactory<CallOutFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'organization_id',
        'shift_id',
        'staff_member_id',
        'reported_by',
        'message',
        'status',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function coverOffers(): HasMany
    {
        return $this->hasMany(CoverOffer::class, 'call_out_id');
    }
}
