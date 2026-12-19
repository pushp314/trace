# TRACE-010 — Economy Balancing & Progression Tuning

> *Design parameters balancing starting cash, monthly salaries, scheduled living expenses, and hardware milestones.*

---

## 1. Centralized Balancing Constants ([economyCatalog.ts](../src/features/economy/economyCatalog.ts))

- **Starting Player Cash**: `50 NC` (or migrated legacy `credits`) in `Current Account` + `250 NC` starter `Savings Reserve`.
- **Personal Scheduled Expenses**:
  - Apartment 4B Monthly Lease: `4,500 NC / 30 days` (First due Day 5)
  - Power & Water Utilities: `850 NC / 14 days` (First due Day 4)
  - NovaMesh Fiber Internet: `450 NC / 14 days` (First due Day 6)
  - District 01 Transit Pass: `300 NC / 10 days` (First due Day 7)
  - Weekly Food & Household Budget: `600 NC / 7 days` (First due Day 3; buying a `260 NC` Fresh Groceries Basket at NovaMart trims `200 NC` off this bill while granting inventory items)
- **Total Recurring (~30-day equivalent)**: `~11,400 NC` living costs vs. `22,000 NC` Intern salary, leaving `~10,600 NC/mo` discretionary savings for hardware upgrades (`650–3,200 NC`), emergency reserves, and side expenses.

---

## 2. Anti-Exploit & Anti-Soft-Lock Tuning

- **First Payday Pacing**: First onboarding paycheck settles at `Day 2` (easily reached naturally via World Clock progression or apartment bed sleep) rather than forcing players to wait `30` real-world hours to experience banking and hardware shopping. Subsequent paydays space at `30` in-game days (`PAYROLL_CYCLE_DAYS`).
- **Low-Funds Safety Net**: When `Checking + Savings < 200 NC`, **NovaBank** unlocks `Claim 500 NC` Civic Assistance (rate-limited cleanly to once per `3` game days), and **CareerHub** offers part-time roles (`minLevel: 1`) requiring zero prerequisite skills.
- **Price Clamping**: All store SKUs obey `minPrice <= currentPrice <= maxPrice` (approx `-20%` to `+25%` around `basePrice`) so neither cohort discounts nor citizen demand spikes break affordability.
