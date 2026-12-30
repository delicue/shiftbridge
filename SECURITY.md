# Security

ShiftBridge production uses Laravel Sanctum SPA sessions, per-organization authorization, and the hostile-input limits from the client demo.

## Controls

- Email/password auth with hashed passwords, session regeneration, and password reset
- CSRF protection and Sanctum stateful cookies
- Rate limiting on login, registration, and password reset
- Organization membership checks; missing membership returns 404
- Managers manage schedules; staff can act only on their own shifts and offers
- CSV size, row, and cell caps; formula prefixes escaped on export
- Call-out and swap notes length-capped
- Security headers: CSP, nosniff, frame deny, referrer and permissions policies
- Secrets come from environment variables only

## Reporting

Use the GitHub security advisory flow for [delicue/shiftbridge](https://github.com/delicue/shiftbridge/security/advisories/new).
