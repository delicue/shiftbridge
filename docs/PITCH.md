# ShiftBridge pitch deck outline

Eight slides for the BeyondTomorrow Summit, Future of Work track.

## Slide 1 — Title

**ShiftBridge**  
Fair coverage when the group chat blows up.

BeyondTomorrow Summit · Future of Work  
Delique Allen

Speaker note: Open with the product name and the one-line promise: fill a call-out without dumping overtime on the same people.

## Slide 2 — Problem

Small clinics, restaurants, and shops still run the week in a group chat.

- Someone calls out at 6:12 a.m.
- The manager texts whoever answers first.
- The same reliable people absorb extra shifts.
- Overtime, resentment, and burnout follow.

Speaker note: This is not a hospital enterprise problem. It is a 12-person team problem that happens every week.

## Slide 3 — Who it hurts

- **Patients and guests** wait when a role is uncovered.
- **Managers** lose the morning to phone tag.
- **Staff** who always say yes hit hour caps and short rest.
- **Owners** pay overtime that a fairer assignment could have avoided.

Speaker note: Name Harbor Street Clinic: 12 people, three roles, one Tuesday RN gap.

## Slide 4 — Solution

ShiftBridge is a mobile-friendly web app that:

1. Holds the weekly schedule, availability, max hours, and rest rules.
2. Parses a plain-language call-out such as “Maria can't make Tuesday 7-3”.
3. Ranks eligible replacements and explains every yes and no.
4. If nobody can cover alone, proposes a 2- or 3-person swap chain.

Speaker note: No new hardware. No six-month rollout. Open the link on a phone.

## Slide 5 — Demo flow

1. Open the seeded clinic week.
2. Parse “Maria can't make Tuesday 7-3”.
3. Show disqualified RNs: rest, availability, role.
4. Apply the 2-person chain: Priya takes James's evening, James takes Maria's morning.
5. Approve the pending MA swap and glance at the fairness bars.
6. Reset demo data.

Speaker note: Keep this under 90 seconds. The chain is the moment judges remember.

## Slide 6 — How it works

All scheduling logic lives in a pure TypeScript engine.

- Hard rules: role, availability, overlap, minimum rest, max hours.
- Soft score: rest buffer, hour headroom, overtime risk, recent extra shifts.
- Swap-chain search: free a blocked coworker by reassigning the shift that blocks them, then repeat up to three hops.
- Deterministic: same roster always yields the same ranking and chain order.

Speaker note: Judges can open `src/engine` and the Vitest suite. There is no black-box model in the coverage path.

## Slide 7 — Impact and feasibility

- Faster fill for the shift that is already starting.
- Fairer extra-shift distribution, visible on one dashboard.
- Runs today as a static web app with local persistence.
- CSV import meets teams where their schedule already lives.
- Unit tests cover ranking, rest, overtime, chains, CSV, and message parsing.

Speaker note: Feasibility is the point. A clinic manager can try the demo this afternoon.

## Slide 8 — Roadmap and team

**Next**
- Laravel API for multi-user clinics
- SMS call-out and offer messages
- Multi-location float pools

**Team**
- Delique Allen, product direction
- Built with AI coding agents directed by Delique Allen

Speaker note: Close on the live URL and invite judges to try the Tuesday call-out themselves.
