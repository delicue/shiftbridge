<?php

it('lets a clinic manager read the clinic schedule', function () {
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($manager)
        ->getJson('/api/organizations/harbor-street-clinic')
        ->assertOk()
        ->assertJsonPath('organization.slug', 'harbor-street-clinic')
        ->assertJsonPath('membership.isManager', true);
});

it('hides another organization from a clinic manager', function () {
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');

    $this->actingAs($manager)
        ->getJson('/api/organizations/nightjar-kitchen')
        ->assertNotFound();
});

it('prevents a restaurant manager from importing a clinic csv', function () {
    seedDemo();
    $manager = userByEmail('manager@nightjar.example');

    $this->actingAs($manager)
        ->postJson('/api/organizations/harbor-street-clinic/csv', [
            'csv' => "date,start,end,role,staff_name\n2026-12-29,07:00,15:00,RN,Maria Santos",
        ])
        ->assertNotFound();
});

it('prevents staff from assigning coverage', function () {
    seedDemo();
    $staff = userByEmail('maria.santos@harborstreet.example');

    $this->actingAs($staff)
        ->postJson('/api/organizations/harbor-street-clinic/coverage', [
            'shift_id' => 'c-wed-rn-am',
            'staff_id' => 'c-james',
            'absent_staff_id' => 'c-elena',
        ])
        ->assertForbidden();
});

it('lets staff report a call-out on their own shift', function () {
    seedDemo();
    $staff = userByEmail('maria.santos@harborstreet.example');

    $this->actingAs($staff)
        ->postJson('/api/organizations/harbor-street-clinic/call-outs', [
            'shift_id' => 'c-tue-rn-am',
            'message' => "Maria can't make Tuesday 7-3",
        ])
        ->assertCreated()
        ->assertJsonPath('callOuts.0.status', 'open');
});

it('prevents staff from reporting a call-out for someone else', function () {
    seedDemo();
    $staff = userByEmail('maria.santos@harborstreet.example');

    $this->actingAs($staff)
        ->postJson('/api/organizations/harbor-street-clinic/call-outs', [
            'shift_id' => 'c-tue-rn-pm',
            'staff_member_id' => 'c-james',
        ])
        ->assertForbidden();
});

it('does not leak restaurant staff into the clinic snapshot', function () {
    seedDemo();
    $manager = userByEmail('manager@harborstreet.example');

    $response = $this->actingAs($manager)
        ->getJson('/api/organizations/harbor-street-clinic')
        ->assertOk();

    $ids = collect($response->json('staff'))->pluck('id');
    expect($ids)->toContain('c-maria')
        ->and($ids)->not->toContain('r-jonah');
});
