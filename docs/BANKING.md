# TRACE-010 — NovaBank Architecture & Operations Guide

> *Playable District 01 bank branch and TRACE OS `NovaBank` client (`Current`, `Savings`, filters, scheduled bills).*

---

## 1. Playable NovaBank Branch (`novaBankMap.ts`)

Located south across the crosswalk from Acme Plaza on District 01 (`nova_city` at `x: 38..47, y: 21..25`), `novabank` (`22×16` tiles) features:
- Service counter staffed by **Nadia Vance** (`npc_bank_teller`).
- 24/7 Self-Service **ATM Terminal** (`novabank_atm_terminal`).
- **NovaBank Client Workstation Kiosk** (`ws_novabank_kiosk`, opening TRACE OS directly onto **NovaBank**, **Personal Finance**, **CareerHub**, and **NovaCity Stores**).
- Waiting sofa area, policy noticeboard, indoor greenery, and vault door.

---

## 2. NovaBank & Personal Finance Applications (`NovaBankApp.tsx`, `PersonalFinanceApp.tsx`)

- **Account Structure**:
  - `acct_player_checking` (*NovaBank Current Account*): Active spendable funds synced to the HUD (`hud-funds-badge`).
  - `acct_player_savings` (*NovaBank Savings Reserve*): Separate reserve balance (starts at `250 NC`) protected from daily store spending unless explicitly transferred back.
- **Owned-Account Transfers**: Validated client-side (`transferBetweenOwnedPlayerAccounts`) and server-side (`/api/economy/transfer`) strictly enforcing `ownerType === 'player'`, positive integer `amount`, sufficient balance, and unique `idempotencyKey`.
- **Ledger & Filtering**: Search transactions by keyword (`description`, `category`, `txId`), filter by category (`salary`, `purchase`, `rent`, `utilities`, `transfer`, `mission_reward`, `assistance`), inspect inflow vs. outflow totals, and review or manually settle scheduled bills (`Rent`, `Utilities`, `Internet`, `Transit Pass`, `Groceries`).
