# TRACE-010 — Fictional Economy & Transaction Architecture

> *Single authoritative Nova Credits (NC) integer currency connecting players, employers, banks, businesses, households, and autonomous AI citizens.*

---

## 1. Currency & Single Authoritative Source of Truth

- **Currency**: **Nova Credits (`NC`)**, represented strictly as non-negative **integers**.
- **Migration**: Existing legacy `credits` values from `v1`–`v7` saves migrate `1:1` into `acct_player_checking` (`NovaBank Current Account`) via `resolveAuthoritativeBalanceOrRepair()`, upgrading snapshots cleanly to schema `version: 8` under `trace_save_v6`.
- **Single Balance**: Every wallet (`credits` on HUD/Profile) reads directly from `getAuthoritativePlayerCreditsNc(economy)` (`acct_player_checking.balance`). Mission rewards (`grantReward`), purchases (`executeShopPurchase`), bank transfers (`transferBetweenOwnedPlayerAccounts`), payroll (`processScheduledPayroll`), and bills (`processScheduledPersonalExpenses`) all post through `TransactionLedger.ts` so client HUD, client simulation, and PostgreSQL stay consistent.
- **No Real Money**: No real payment gateways, cryptocurrency, or external financial integrations exist.

---

## 2. Auditable Double-Entry Ledger (`TransactionLedger.ts`)

Every monetary transfer creates a `LedgerTransactionRecord` containing:
- `txId` & unique `idempotencyKey` (prevents duplicate charges/paydays across reloads or retries).
- `category`: `salary`, `purchase`, `service`, `rent`, `utilities`, `transfer`, `mission_reward`, `business_revenue`, `business_expense`, `refund`, `assistance`.
- `sourceAccountId`, `destinationAccountId`, integer `amount > 0`, `day`, `worldMinute`, `description`, optional `relatedEventId`.
- Two balanced `LedgerEntryRecord` rows (`debit` from source === `credit` to destination).
- Completed ledger history is append-only; reversals emit an explicit inverse transaction (`createCompensatingRefund`) rather than editing history.

---

## 3. PostgreSQL Economy Models (`prisma/schema.prisma`)

Migration `20261218215729_trace_010_economy` provisions 12 character-scoped PostgreSQL tables:
- `EconomicAccount`, `LedgerTransaction`, `LedgerEntry`
- `Employer`, `EmploymentContract`, `PayrollRecord`, `ScheduledExpense`
- `Business`, `Product`, `ShopInventory`, `PurchaseRecord`, `EconomicEvent`

Authenticated writes validate session ownership via `requireAuthenticatedUser()` and run atomically inside Serializable/transactional Prisma scopes (`src/server/services/economyPersistenceService.ts` + `/api/economy/{state,transfer}`).

---

## 4. AI Citizen Integration & Security Boundaries

- **Epistemic & Authority Lock**: AI citizens in [AgentDecisionEngine.ts](../src/features/living-world/AgentDecisionEngine.ts) propose actions (`BUY_ITEM`, `TALK`, `ATTEND_WORK`), but `stepEconomySimulation()` and `EconomyEngine.ts` enforce all currency debits/credits deterministically.
- **Five Citizen Finances**:
  - **Maya Chen** saves Acme Backend income toward her `60,000 NC` startup goal.
  - **Daniel Brooks** balances Acme Security salary against family bills toward a `45,000 NC` reserve.
  - **Victor Hale** manages `Victor's Electronics` retail cashflow, overhead, and workshop bay goal (`95,000 NC`).
  - **Sofia Bennett** combines part-time NovaMart wages + university stipend for education goals (`18,000 NC`).
  - **Noah Mercer** earns freelance journalism commissions (`25,000 NC` independent archive reserve).
- **Zero Soft-Lock Guarantee**: Households dropping below `200 NC` total funds can claim a `500 NC` District Assistance stipend (`claimNovaCityEmergencyAssistance`) once per 3 in-game days, or accept part-time roles (`CareerHub`).
