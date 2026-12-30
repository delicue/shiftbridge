<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LocalImport extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'user_id',
        'organization_id',
        'imported_at',
    ];

    protected function casts(): array
    {
        return [
            'imported_at' => 'datetime',
        ];
    }
}
