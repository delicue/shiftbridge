<?php

namespace App\Models;

use Database\Factories\CoverOfferFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CoverOffer extends Model
{
    /** @use HasFactory<CoverOfferFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'organization_id',
        'call_out_id',
        'shift_id',
        'staff_member_id',
        'status',
    ];

    public function organization(): BelongsTo
    {
        return $this->belongsTo(Organization::class);
    }

    public function callOut(): BelongsTo
    {
        return $this->belongsTo(CallOut::class, 'call_out_id');
    }
}
