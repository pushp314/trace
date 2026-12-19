# TRACE-010 — Business Accounting, Stores & Pricing Simulation

> *NovaMart Grocery, Victor's Electronics, inventory depletion, bounded dynamic pricing, and daily operating P&L.*

---

## 1. Playable Stores (`novaMartMap.ts`, `residenceMapBuilder.ts`)

- **NovaMart (`novamart`, `22×16` tiles)**: Located south across from Byte & Bean Café (`x: 19..27, y: 21..25`), open `07:00–22:00`, staffed by **Samira Patel** (`npc_novamart_clerk`). Stocks `everyday_food`, `drinks`, `household_essentials`, and `stationery`.
- **Victor's Electronics (`residence_hale_shop`, `18×14` tiles)**: Maple Row commercial workshop run by **Victor Hale** & **Jules Rivera**, open `09:00–20:00`. Stocks mechanical keyboards, auxiliary 24-inch monitors, portable NVMe drives, reference notebooks, RAM/cooling kits, and networking study equipment.
- Every store purchase verifies live `stock >= qty` and checking balance, decrements `ShopInventory`, credits `acct_shop_*`, logs balanced `LedgerTransaction` + `PurchaseRecord` entries, adds the real item (`ItemId`) to `InventoryEngine`, and applies any implemented gameplay bonus (no placebo stats; decorative items are explicitly tagged `decorative: true`).

---

## 2. Daily Accounting & Automated Restocking ([BusinessAccountingService.ts](../src/features/economy/BusinessAccountingService.ts))

Each simulated day (`lastOperatingDay < day`), both businesses deterministically process:
- Fixed daily operating overhead (`dailyRent + dailyWages + dailyUtilities`) settled from business cash into `acct_city_treasury`.
- Neighborhood walk-in customer revenue (`1,350 NC` at Victor's, `920 NC` at NovaMart) representing citizen commerce.
- Automated wholesale restocking (`restockCost * (maxStock - stock)`) for any SKU at `<= 50%` capacity whenever business cash permits.
- Tracked live inside **NovaCity Stores (`CommerceApp.tsx`)**: Cash, Sales Revenue, Overhead/Restocking Expenses, and Net Operating Profit/Loss.

---

## 3. Bounded Dynamic Pricing ([PricingEngine.ts](../src/features/economy/PricingEngine.ts))

Each product defines `{ basePrice, minPrice, maxPrice }`. Effective price applies:
- Active `EconomicEvent` multipliers (`priceMultiplierBps`, e.g., `9500` bps = `-5%` during District 01 Tech Cohort Week).
- Mild inventory pressure (`+8%` when `stock <= 2`, `-5%` when full at `maxStock`).
- Strict clamp `minPrice <= currentPrice <= maxPrice` prevents runaway prices or negative prices.

---

## 4. How to Add New Products

1. Add the `ItemId` in [src/types/game.ts](../src/types/game.ts) and metadata entry in [src/content/items/itemCatalog.ts](../src/content/items/itemCatalog.ts).
2. Add the SKU in `createInitialShopProducts()` inside [src/features/economy/economyCatalog.ts](../src/features/economy/economyCatalog.ts) with `shopId`, `basePrice`, `minPrice`, `maxPrice`, `maxStock`, `restockCost`, `benefitType`, and `benefitSummary`.
3. Implement any gameplay effect (e.g., bill rebate or assignment XP bonus) cleanly in `ShopEngine.ts` or `gameStore.ts`, or mark `decorative: true`.
