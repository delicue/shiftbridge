<?php

it('returns a healthy status when the database is reachable', function () {
    $this->getJson('/api/health')
        ->assertOk()
        ->assertJsonPath('status', 'ok')
        ->assertJsonPath('database', 'ok');
});

it('exposes the framework health endpoint', function () {
    $this->get('/up')->assertOk();
});
