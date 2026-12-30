# ShiftBridge

Fair, explainable shift coverage and swap-chain planning for small clinics, restaurants, and shops.

**Live demo:** https://shiftbridge.apps.grok.bot

## Demo video

Captioned walkthrough: [docs/demo/shiftbridge-demo.mp4](docs/demo/shiftbridge-demo.mp4)

https://github.com/delicue/shiftbridge/blob/main/docs/demo/shiftbridge-demo.mp4

## Pitch deck

[ShiftBridge pitch deck (PDF)](docs/pitch/ShiftBridge-pitch.pdf)

## Problem

Small teams still coordinate the week in a group chat. When someone calls out, the manager texts whoever answers first. The same reliable people pick up extra shifts, overtime piles up, and rest rules get ignored because the shift starts in an hour.

## Solution

ShiftBridge is a mobile-friendly web app for a ~12-person team. It keeps the weekly schedule, availability, max hours, and minimum rest in one place. A manager can pick a shift or paste a plain-language message such as `Maria can't make Tuesday 7-3`. The engine ranks eligible replacements, explains every decision, and — when nobody can cover alone — proposes a deterministic 2- or 3-person swap chain.

## Features

- Seeded demo teams: Harbor Street Clinic (RN / MA / Front Desk) and Nightjar Kitchen (Cook / Server / Host)
- Weekly schedule with availability, max hours, and minimum rest between shifts
- CSV import, sample file at [`/public/sample-schedule.csv`](public/sample-schedule.csv), and **Reset demo data**
- Call-out flow with a rule-based message parser (no external API)
- Replacement ranking by role match, availability, rest, weekly hours, overtime risk, and fairness
- Per-candidate “why” explanations and disqualified candidates with reasons
- Swap-chain search when no single replacement is eligible
- Staff swap offers, manager approve/decline, schedule updates, and an audit log
- Fairness dashboard with hours, overtime risk, and extra-shift bars
- Shared organization state through the Laravel API
- One-time import of an older `localStorage` snapshot

## Architecture

```mermaid
flowchart LR
  UI[Vue 3 views] --> API[Laravel API]
  API --> DB[(SQLite or Postgres/MySQL)]
  UI --> Engine[src/engine pure TypeScript]
  Engine --> Rank[Ranking and constraints]
  Engine --> Chains[Swap-chain search]
  Engine --> Parse[CSV and message parsers]
  Engine --> Fair[Fairness summary]
  Rank --> UI
  Chains --> UI
  Parse --> UI
  Fair --> UI
```

The UI never encodes scheduling rules. Views call `src/engine`, which is covered by Vitest. The API stores the shared roster and enforces tenancy.

## How the swap-chain algorithm works

1. Rank every teammate against the open shift. If anyone is eligible, stop. Direct coverage is simpler and fairer.
2. If nobody is eligible, look for a **2-person chain**. Find a coworker `B` who could take the open shift after dropping one of their own shifts `T`. Then find `A` who can take `T` under the same hard rules.
3. If no 2-person chain exists, look for a **3-person chain**: `A` takes `B`'s blocking shift, `B` takes `C`'s blocking shift, and `C` takes the open shift.
4. Search order is deterministic: staff ids, then shift date/start/id. The same roster always produces the same chain list.
5. Each chain is explained step by step so a manager can see why the reassignment unlocks coverage.

Hard rules are never relaxed: role, availability window, overlap, minimum rest, and weekly max hours.

## Tech stack

- Vite, Vue 3, TypeScript
- Clean CSS, no chart library
- Vitest for engine tests
- ESLint + vue-tsc
- Playwright for screenshot capture
- Laravel 13 API in `/server` with Sanctum SPA auth

## Run and test

```bash
npm install
npm run dev
npm test
npm run lint
npm run typecheck
npm run build
```

The commands above still run the Vue app. Production mode also needs the API; see **Production** below.

Sample CSV: start the app and use **Data → Download sample CSV**, or open `/sample-schedule.csv`.

## Screenshots

Desktop and mobile captures of the key screens live in [`docs/screenshots`](docs/screenshots).

- Schedule: `docs/screenshots/schedule-desktop.png`, `docs/screenshots/schedule-mobile.png`
- Call-out and swap chains: `docs/screenshots/callout-desktop.png`, `docs/screenshots/callout-mobile.png`
- Swaps: `docs/screenshots/swaps-desktop.png`, `docs/screenshots/swaps-mobile.png`
- Fairness: `docs/screenshots/fairness-desktop.png`, `docs/screenshots/fairness-mobile.png`
- CSV import: `docs/screenshots/data-desktop.png`, `docs/screenshots/data-mobile.png`

## Production

This branch turns the hackathon demo into a multi-user product. `main` remains the judged client-only entry.

### Local production stack

```bash
# API
cd server
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan serve

# SPA, in another terminal from the repo root
npm install
npm run dev
```

Vite proxies `/api` and `/sanctum` to `http://127.0.0.1:8000`.

Seeded demo logins use `DEMO_SEED_PASSWORD`, or `ShiftBridge-Demo-2026!` when that variable is empty:

- Harbor Street Clinic manager: `manager@harborstreet.example`
- Harbor Street Clinic staff: `maria.santos@harborstreet.example`
- Nightjar Kitchen manager: `manager@nightjar.example`

### What production adds

- Organizations, owner/manager/staff roles, and tenant isolation
- Sanctum SPA login, registration, and password reset
- Email notifications for call-outs, cover offers, and accepted swaps
- SMS channel stubbed behind `SMS_DRIVER` / Twilio env vars
- SQLite backups with retention, plus restore notes in [DEPLOY.md](DEPLOY.md)
- Privacy, terms, and cookie pages marked as lawyer-review templates
- Account export and deletion
- Docker Compose for app, queue worker, and scheduler
- Pest API tests and the existing Vitest engine tests

### Tests

```bash
npm test
cd server && php artisan test
```

## Future scope

- Multi-location float pools with travel-time rest rules
- Live SMS after a Twilio account is configured

## AI assistance

This project was built with AI coding agents directed by Delique Allen.

## License

MIT © 2026 Delique Allen. See [LICENSE](LICENSE).
