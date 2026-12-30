# Deploy ShiftBridge

This guide covers a single VPS running Docker Compose. The live hackathon demo at https://shiftbridge.apps.grok.bot is a separate static build and is not updated by this branch.

## What you need

- A domain name pointed at the VPS
- Docker and Docker Compose
- TLS termination (Caddy, nginx, or a load balancer) in front of port 8080
- Optional: Resend or SMTP credentials, and a Twilio account if you want SMS

## Environment

```bash
cp server/.env.example server/.env
```

Set at least:

| Variable | Purpose |
| --- | --- |
| `APP_KEY` | `php artisan key:generate` or a 32-byte key |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | Public HTTPS URL |
| `FRONTEND_URL` | Same public URL when the SPA and API share a host |
| `SANCTUM_STATEFUL_DOMAINS` | Host and port of the SPA, no scheme |
| `SESSION_SECURE_COOKIE` | `true` behind HTTPS |
| `DB_CONNECTION` | `sqlite` by default; `pgsql` or `mysql` also work |
| `MAIL_MAILER` | `log`, `smtp`, or `resend` |
| `RESEND_API_KEY` | Required when `MAIL_MAILER=resend` |
| `MAIL_HOST` / `MAIL_USERNAME` / `MAIL_PASSWORD` | Required for SMTP |
| `SMS_DRIVER` | `log` until Twilio is configured |
| `TWILIO_SID` / `TWILIO_TOKEN` / `TWILIO_FROM` | Required when `SMS_DRIVER=twilio` |
| `BACKUP_RETENTION_DAYS` | How long SQLite snapshots are kept |
| `DEMO_SEED_PASSWORD` | Password for seeded demo accounts |

Never commit `.env` or real provider keys.

### Postgres or MySQL

```
DB_CONNECTION=pgsql
DB_HOST=db
DB_PORT=5432
DB_DATABASE=shiftbridge
DB_USERNAME=shiftbridge
DB_PASSWORD=...
```

Install the matching PHP PDO extension on the host if you are not using the Docker image. The image includes `pdo_sqlite` and `pdo_mysql`. Add `pdo_pgsql` if you switch the image to Postgres.

## Docker Compose

```bash
docker compose up --build -d
docker compose exec app php artisan migrate --force
docker compose exec app php artisan db:seed --force
```

Services:

- `app` — nginx + PHP-FPM, Vue build, API, health check at `/api/health`
- `queue` — `php artisan queue:work` for mail and SMS notifications
- `scheduler` — `php artisan schedule:work`, including the daily SQLite backup

## Single-VPS without Docker

1. Install PHP 8.3+, Composer, Node 24, nginx, and SQLite.
2. `npm ci && npm run build`
3. `cd server && composer install --no-dev && cp .env.example .env && php artisan key:generate`
4. Point nginx at the Vue `dist` directory and proxy `/api`, `/sanctum`, and `/up` to PHP-FPM using `server/public/index.php`.
5. Run a queue worker and `php artisan schedule:work` under systemd.

## Backups and restore

The scheduler runs `php artisan shiftbridge:backup` daily. The command uses SQLite `VACUUM INTO` and writes `shiftbridge-YYYYMMDD-HHMMSS.sqlite` under `BACKUP_PATH` or `server/storage/app/backups`. Files older than `BACKUP_RETENTION_DAYS` are deleted.

Restore SQLite:

```bash
docker compose stop app queue scheduler
cp /path/to/shiftbridge-YYYYMMDD-HHMMSS.sqlite server/database/database.sqlite
docker compose start app queue scheduler
```

For Postgres: `pg_dump` / `pg_restore`. For MySQL: `mysqldump`. The artisan backup command snapshots SQLite only.

## Health

- `GET /api/health` checks the database
- `GET /up` is Laravel's framework health endpoint

## Launch checklist

A real launch still needs a domain, TLS, production mail keys, optional Twilio, lawyer-reviewed privacy/terms pages, and a unique `APP_KEY` plus rotated demo passwords.
