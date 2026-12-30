<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use PDO;

#[Signature('shiftbridge:backup')]
#[Description('Snapshot the SQLite database with VACUUM INTO and apply retention')]
class BackupDatabaseCommand extends Command
{
    public function handle(): int
    {
        $connection = config('database.default');
        $driver = config("database.connections.{$connection}.driver");

        if ($driver !== 'sqlite') {
            $this->warn('shiftbridge:backup snapshots SQLite only. For Postgres or MySQL, use the vendor dump tool described in DEPLOY.md.');

            return self::SUCCESS;
        }

        $database = (string) config("database.connections.{$connection}.database");
        if ($database === '' || $database === ':memory:' || ! is_file($database)) {
            $this->error('SQLite database file was not found.');

            return self::FAILURE;
        }

        $directory = (string) config('shiftbridge.backup.path');
        File::ensureDirectoryExists($directory);

        $target = rtrim($directory, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR.'shiftbridge-'.now()->format('Ymd-His').'.sqlite';
        $pdo = new PDO('sqlite:'.$database);
        $pdo->exec('VACUUM INTO '.$pdo->quote($target));

        $this->prune($directory);
        $this->info('Wrote backup '.$target);

        return self::SUCCESS;
    }

    private function prune(string $directory): void
    {
        $days = max(1, (int) config('shiftbridge.backup.retention_days'));
        $cutoff = now()->subDays($days)->getTimestamp();

        foreach (File::glob($directory.DIRECTORY_SEPARATOR.'shiftbridge-*.sqlite') ?: [] as $file) {
            if (File::lastModified($file) < $cutoff) {
                File::delete($file);
            }
        }
    }
}
