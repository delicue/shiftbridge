<?php

return [
    'frontend_url' => env('FRONTEND_URL', env('APP_URL', 'http://localhost:5173')),

    'backup' => [
        'path' => env('BACKUP_PATH', storage_path('app/backups')),
        'retention_days' => (int) env('BACKUP_RETENTION_DAYS', 14),
    ],

    'sms' => [
        'driver' => env('SMS_DRIVER', 'log'),
        'twilio' => [
            'sid' => env('TWILIO_SID'),
            'token' => env('TWILIO_TOKEN'),
            'from' => env('TWILIO_FROM'),
        ],
    ],

    'limits' => [
        'csv_chars' => 200_000,
        'csv_rows' => 400,
        'csv_cell' => 120,
        'message' => 280,
        'note' => 280,
        'staff' => 80,
        'shifts' => 500,
        'swaps' => 200,
        'audit' => 300,
        'storage_chars' => 500_000,
    ],

    'demo_password' => env('DEMO_SEED_PASSWORD'),
];
