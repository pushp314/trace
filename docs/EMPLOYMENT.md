# TRACE-010 — Employment, Payroll & CareerHub System

> *Configurable monthly salaries, calendar payroll catch-up, workplace responsibilities, and CareerHub job opportunities.*

---

## 1. Initial Monthly Salary Configuration ([economyCatalog.ts](../src/features/economy/economyCatalog.ts))

| Tier Key | Title Tier | Monthly Salary (NC) |
|---|---|---|
| `intern` | Engineering / Security Intern | `22,000 NC` |
| `junior_engineer` | Junior Python Developer / Security Analyst | `35,000 NC` |
| `engineer` | Software / Backend / Automation Engineer / Investigator | `55,000 NC` |
| `senior_engineer` | Senior Python / Senior Security Engineer | `85,000 NC` |
| `principal_engineer` | Principal Engineer / Principal Investigator | `140,000 NC` |
| `department_director` | Department Director | `200,000 NC` |

Earned promotions inside `ProgressionEngine` automatically synchronize with active Acme Labs contracts (`syncContractWithCareerRank`).

---

## 2. Calendar Payroll & Catch-Up ([PayrollService.ts](../src/features/economy/PayrollService.ts))

- New Acme Labs interns start with `nextPaydayDay: 2` (so advancing to Day 2 via World Clock or apartment bed sleep triggers a complete `22,000 NC` salary deposit cleanly) and recur on a `PAYROLL_CYCLE_DAYS = 30` day cadence afterward.
- Offline or sleep catch-up processes missed scheduled paydays up to `MAX_CATCHUP_PAYROLL_CYCLES = 3` per resume.
- Idempotency keys (`payroll:pay_<contractId>_day_<payDay>`) and persisted `PayrollRecordEntry` lists prevent duplicate salary payments after page reloads or cloud syncs.

---

## 3. Attendance, Leave, Resignation & CareerHub ([EmploymentEngine.ts](../src/features/economy/EmploymentEngine.ts))

- Only **in-game simulated workdays** (`!weekend && !isHoliday` evaluated after `17:00`) evaluate shift attendance (`lastAttendanceDay < day`). Closing or pausing the browser never penalizes the player.
- **Approved Leave**: Requesting a leave day protects attendance (`on_leave`, decrements `leaveRemaining`).
- **Repeated Unexcused Absences**: Decrements `performanceScore` modestly (`-6`) and triggers `disciplinary_review` at `3+` missed shifts without soft-locking main storylines (`PY-001..003`, `SEC-001..003`).
- **CareerHub (`CareerHubApp.tsx`)**: Allows browsing offers across **Acme Labs**, **Victor's Electronics**, and **NovaMart**, verifying level/skill requirements, accepting new offers, or resigning voluntarily.
- **Adding a New Employer or Job Offer**: Append to `EmployerId` in [types.ts](../src/features/economy/types.ts), add an entry in `INITIAL_EMPLOYERS` (with a matching corporate funding `EconomicAccount` in `createInitialEconomyState`), and add open roles in `CAREERHUB_JOB_OFFERS` inside [economyCatalog.ts](../src/features/economy/economyCatalog.ts).
