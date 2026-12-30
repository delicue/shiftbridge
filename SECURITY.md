# Security

ShiftBridge is a client-only Vite + Vue + TypeScript app. Schedule state lives in the browser `localStorage`. There is no application server, database, or login.

## Threat model

| Asset | Risk | Mitigation |
| --- | --- | --- |
| Browser-rendered schedule | XSS from CSV, call-out text, or tampered storage | Vue text interpolation only; no `v-html`; hostile strings render as text |
| CSV import | Oversized or malformed files, formula injection on export | 200 KB / 400 row caps, cell length limits, formula prefixes escaped on export |
| `localStorage` | Corrupted or tampered JSON | Schema validation; invalid snapshots fall back to seed data |
| Hosted static app | Clickjacking, MIME sniffing, loose framing | CSP, `nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy |
| Dependencies | Known vulnerable packages | `npm audit --audit-level=high`, Dependabot, CodeQL, Semgrep |

Out of scope for this demo: multi-user auth, server-side authorization, and protecting data that a person types into their own browser. Anyone with access to the device can read or edit `localStorage`.

## ASVS Level 1 checklist

Status is for the current client-only demo.

| ID | Topic | Status |
| --- | --- | --- |
| V1.1 | Secure SDLC / security requirements | Done — this document and CI scanners |
| V1.2 | Authentication architecture | N/A — no accounts |
| V1.4 | Access control architecture | N/A — single-browser demo data |
| V1.5 | Input/output architecture | Done — parsers validate CSV, messages, and persisted state |
| V2 | Authentication | N/A |
| V3 | Session management | N/A — no server session |
| V4 | Access control | N/A |
| V5.1 | Input validation | Done — dates, times, roles, sizes, and schema checks |
| V5.2 | Sanitization and sandboxing | Done — no HTML injection APIs |
| V5.3 | Output encoding | Done — Vue escapes interpolated text |
| V5.5 | Deserialization | Done — JSON parse plus schema validation |
| V7.1 | Logging | Partial — local audit log only; no secrets logged |
| V8 | Data protection | Partial — data stays in the browser; no transport of roster data |
| V9 | Communications | Done — hosted over HTTPS |
| V10 | Malicious code | Done — lockfile, audit, CodeQL, Semgrep |
| V11 | Business logic | Done — coverage rules stay in the engine; hostile input cannot skip validation |
| V12 | Files and resources | Done — CSV size/row caps; no server upload |
| V13 | API | N/A — no API |
| V14.2 | Dependency security | Done — npm audit, Dependabot |
| V14.4 | HTTP security headers | Done — CSP and related headers, plus meta CSP fallback |
| V14.5 | HTTP request validation | N/A — static hosting |

## Reporting a vulnerability

Email the maintainer through the GitHub repository security advisory flow for [delicue/shiftbridge](https://github.com/delicue/shiftbridge/security/advisories/new), or open a private report if that form is unavailable. Include the affected URL or commit, reproduction steps, and impact. Please do not file public issues for unfixed vulnerabilities.
