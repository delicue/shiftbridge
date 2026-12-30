<?php

use App\Models\User;
use Illuminate\Support\Facades\File;

it('writes a sqlite backup and prunes expired files', function () {
    $database = database_path('testing-backup.sqlite');
    File::put($database, '');
    $pdo = new PDO('sqlite:'.$database);
    $pdo->exec('create table items (id integer primary key, name text)');
    $pdo->exec("insert into items (name) values ('roster')");

    config([
        'database.default' => 'sqlite',
        'database.connections.sqlite.database' => $database,
        'shiftbridge.backup.path' => storage_path('app/testing-backups'),
        'shiftbridge.backup.retention_days' => 1,
    ]);

    File::ensureDirectoryExists(storage_path('app/testing-backups'));
    $stale = storage_path('app/testing-backups/shiftbridge-19990101-000000.sqlite');
    File::put($stale, 'old');
    touch($stale, now()->subDays(3)->getTimestamp());

    $this->artisan('shiftbridge:backup')->assertSuccessful();

    $backups = File::glob(storage_path('app/testing-backups/shiftbridge-*.sqlite')) ?: [];
    expect($backups)->not->toBeEmpty()
        ->and(File::exists($stale))->toBeFalse();

    File::delete($database);
    File::deleteDirectory(storage_path('app/testing-backups'));
});

it('exports the signed-in user data', function () {
    seedDemo();
    $user = userByEmail('maria.santos@harborstreet.example');

    $this->actingAs($user)
        ->getJson('/api/account/export')
        ->assertOk()
        ->assertJsonPath('user.email', 'maria.santos@harborstreet.example');
});

it('deletes the signed-in account after password confirmation', function () {
    seedDemo();
    $user = userByEmail('maria.santos@harborstreet.example');

    $this->actingAs($user)
        ->deleteJson('/api/account', ['password' => 'ShiftBridge-Demo-2026!'])
        ->assertOk();

    expect(User::query()->where('email', 'maria.santos@harborstreet.example')->exists())->toBeFalse();
});

it('sends security headers', function () {
    $this->get('/api/health')
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY');
});
