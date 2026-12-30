<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\Notification;

it('registers an owner and organization', function () {
    $this->postJson('/api/register', [
        'name' => 'Jordan Hale',
        'email' => 'jordan@example.com',
        'password' => 'correct-horse-battery',
        'password_confirmation' => 'correct-horse-battery',
        'organization_name' => 'Hale Clinic',
        'industry' => 'clinic',
    ])->assertCreated()
        ->assertJsonPath('email', 'jordan@example.com')
        ->assertJsonPath('organizations.0.role', 'owner');

    $this->assertAuthenticated();
});

it('logs in with email and password', function () {
    seedDemo();

    $this->postJson('/api/login', [
        'email' => 'manager@harborstreet.example',
        'password' => 'ShiftBridge-Demo-2026!',
    ])->assertOk()
        ->assertJsonPath('email', 'manager@harborstreet.example');
});

it('rejects invalid credentials', function () {
    seedDemo();

    $this->postJson('/api/login', [
        'email' => 'manager@harborstreet.example',
        'password' => 'wrong-password',
    ])->assertUnprocessable();
});

it('rate limits login attempts', function () {
    seedDemo();

    foreach (range(1, 5) as $attempt) {
        $this->postJson('/api/login', [
            'email' => 'manager@harborstreet.example',
            'password' => 'wrong-password',
        ]);
    }

    $this->postJson('/api/login', [
        'email' => 'manager@harborstreet.example',
        'password' => 'wrong-password',
    ])->assertStatus(429);
});

it('sends a password reset notification', function () {
    Notification::fake();
    seedDemo();
    $user = userByEmail('manager@harborstreet.example');

    $this->postJson('/api/forgot-password', [
        'email' => $user->email,
    ])->assertOk();

    Notification::assertSentTo($user, ResetPassword::class);
});

it('logs out the current session', function () {
    seedDemo();
    $user = userByEmail('manager@harborstreet.example');

    $this->actingAs($user)
        ->postJson('/api/logout')
        ->assertOk();
});

it('requires authentication for the current user endpoint', function () {
    $this->getJson('/api/user')->assertUnauthorized();
});

it('validates registration input', function () {
    $this->postJson('/api/register', [
        'name' => '',
        'email' => 'not-an-email',
        'password' => 'short',
    ])->assertUnprocessable();
});
