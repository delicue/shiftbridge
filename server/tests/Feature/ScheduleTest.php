<?php

use App\Models\Shift;

it('lets a manager import a valid csv', function () {
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($manager)
        ->postJson('/api/organizations/harbor-street-clinic/csv', [
            'csv' => "date,start,end,role,staff_name\n2026-12-29,07:00,15:00,RN,Maria Santos\n2026-12-29,15:00,23:00,RN,James Okonkwo",
        ])
        ->assertOk();

    expect(Shift::query()->where('organization_id', clinicOrg()->id)->whereDate('date', '2026-12-29')->count())->toBe(2);
});

it('rejects hostile csv payloads', function () {
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($manager)
        ->postJson('/api/organizations/harbor-street-clinic/csv', [
            'csv' => "date,start,end,role,staff_name\n2026-12-29,07:00,15:00,RN,<script>alert(1)</script>",
        ])
        ->assertStatus(422);
});

it('rejects oversized csv text', function () {
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($manager)
        ->postJson('/api/organizations/harbor-street-clinic/csv', [
            'csv' => str_repeat('a', 200001),
        ])
        ->assertUnprocessable();
});

it('assigns coverage when the candidate is eligible', function () {
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($manager)
        ->postJson('/api/organizations/harbor-street-clinic/coverage', [
            'shift_id' => 'c-wed-rn-am',
            'staff_id' => 'c-maria',
            'absent_staff_id' => 'c-elena',
        ])
        ->assertOk();

    expect(Shift::query()->find('c-wed-rn-am')->assigned_staff_id)->toBe('c-maria');
});

it('rejects coverage that breaks role rules', function () {
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($manager)
        ->postJson('/api/organizations/harbor-street-clinic/coverage', [
            'shift_id' => 'c-wed-rn-am',
            'staff_id' => 'c-chris',
            'absent_staff_id' => 'c-elena',
        ])
        ->assertUnprocessable();
});
