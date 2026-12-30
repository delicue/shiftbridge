<?php

use App\Models\LocalImport;

it('imports a one-time localStorage snapshot for a manager', function () {
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');
    $state = json_decode(file_get_contents(database_path('data/demo-seed.json')), true);
    $payload = [
        'version' => 1,
        'activeTeamId' => 'clinic',
        'weekStart' => $state['weekStart'],
        'staff' => $state['clinicStaff'],
        'shifts' => $state['clinicShifts'],
        'swaps' => $state['swaps'],
        'audit' => $state['audit'],
    ];
    foreach ($payload['staff'] as &$person) {
        $person['teamId'] = 'clinic';
    }
    foreach ($payload['shifts'] as &$shift) {
        $shift['teamId'] = 'clinic';
    }

    $this->actingAs($manager)
        ->postJson('/api/organizations/harbor-street-clinic/import-local', ['state' => $payload])
        ->assertOk();

    expect(LocalImport::query()->count())->toBe(1);

    $this->actingAs($manager)
        ->postJson('/api/organizations/harbor-street-clinic/import-local', ['state' => $payload])
        ->assertUnprocessable();
});
