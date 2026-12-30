# ShiftBridge 2-minute demo script

Captioned walkthrough. Total runtime: about 2:00. Use the clinic demo at desktop width, then flash the mobile schedule for 5 seconds.

## 0:00–0:12 — Open

**Screen:** Schedule, Harbor Street Clinic, week of 2026-12-28.  
**Caption:** ShiftBridge replaces the group-chat scramble when a small team loses a shift.  
**Click:** none. Let the weekly grid sit for two seconds.

## 0:12–0:28 — The call-out

**Caption:** A manager can paste the same sentence staff already send.  
**Click:**
1. Click **Call-out** in the top nav.
2. Leave the message `Maria can't make Tuesday 7-3`.
3. Click **Parse message**.

**Caption:** The parser matches Maria Santos to Tuesday 07:00–15:00. No external API.

## 0:28–0:50 — Why nobody can take it alone

**Caption:** Every RN is checked against role, availability, rest, overlap, and max hours.  
**Click:**
1. Scroll the **Disqualified** list.
2. Pause on James Okonkwo (rest), Priya Shah (availability), Elena Vasquez (Tuesday off).

**Caption:** The “why” is the product. Managers should not have to reverse-engineer a score.

## 0:50–1:15 — The swap chain

**Caption:** When no single replacement is legal, ShiftBridge searches 2- and 3-person chains.  
**Click:**
1. Scroll to **Swap chains**.
2. Read the first 2-person chain aloud: one RN covers James's evening, then James covers Maria's morning.
3. Click **Apply this chain**.

**Caption:** The schedule updates and the audit log records the chain.

## 1:15–1:32 — Direct coverage, for contrast

**Caption:** When a legal replacement exists, ShiftBridge ranks people instead of chaining.  
**Click:**
1. Click **Schedule**.
2. Click Elena Vasquez, Wednesday 07:00–15:00 RN.
3. Show the eligible list, scores, and fairness notes.
4. Click **Assign coverage** on the top candidate.

## 1:32–1:48 — Swaps and fairness

**Caption:** Staff can still offer swaps. Managers approve. Hours stay visible.  
**Click:**
1. Click **Swaps**.
2. Click **Approve** on the pending Chris Nguyen offer.
3. Click **Fairness**.
4. Point at hours bars and extra-shift bars.

## 1:48–2:00 — Close

**Caption:** Import a CSV, reset the demo, and try the restaurant team. ShiftBridge is ready for a Laravel API and SMS next.  
**Click:**
1. Click **Data**.
2. Click **Download sample CSV**.
3. Click **Reset demo data**.

**End card:** ShiftBridge · live demo URL · Future of Work
