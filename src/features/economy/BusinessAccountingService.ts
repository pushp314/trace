import { SYSTEM_TREASURY_ACCOUNT_ID } from '@/features/economy/economyCatalog';
import { executeLedgerTransaction } from '@/features/economy/TransactionLedger';
import type {
    BusinessRecord,
    EconomySimulationState,
    ShopId,
    ShopProductRecord,
} from '@/features/economy/types';

/**
 * Deterministic daily business accounting & automated restocking for NovaMart and Victor's Electronics.
 */
export function processDailyBusinessOperations(
    state: EconomySimulationState,
    day: number,
    worldMinute: number,
): EconomySimulationState {
    let nextState = state;
    const nextBusinesses = { ...nextState.businesses } as Record<ShopId, BusinessRecord>;
    const nextProducts = { ...nextState.products };

    for (const shopId of ['shop_victor', 'shop_novamart'] as const) {
        const biz = nextBusinesses[shopId];
        if (!biz || biz.lastOperatingDay >= day) continue;

        let revenueDelta = 0;
        let expenseDelta = 0;

        // Deduct operating overhead (rent + wages + utilities) safely against available shop cash
        const fixedCost = biz.dailyRent + biz.dailyWages + biz.dailyUtilities;
        const cashBalance = nextState.accounts[biz.cashAccountId]?.balance ?? 0;
        const affordableOverhead = Math.min(cashBalance, fixedCost);
        if (affordableOverhead > 0) {
            const ovRes = executeLedgerTransaction(nextState, {
                idempotencyKey: `biz_overhead:${shopId}:day:${day}`,
                category: 'business_expense',
                sourceAccountId: biz.cashAccountId,
                destinationAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
                amount: affordableOverhead,
                day,
                worldMinute,
                description: `${biz.name} daily rent, wages & utilities`,
            });
            if (ovRes.applied) {
                nextState = ovRes.state;
                expenseDelta += affordableOverhead;
            }
        }

        // Baseline walk-in citizen foot traffic keeps shop ecosystem alive daily
        const walkInSales = shopId === 'shop_novamart' ? 920 : 1_350;
        const walkRes = executeLedgerTransaction(nextState, {
            idempotencyKey: `biz_walkin:${shopId}:day:${day}`,
            category: 'business_revenue',
            sourceAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
            destinationAccountId: biz.cashAccountId,
            amount: walkInSales,
            day,
            worldMinute,
            description: `${biz.name} District 01 counter & neighborhood sales`,
            allowTreasuryOverdraft: true,
        });
        if (walkRes.applied) {
            nextState = walkRes.state;
            revenueDelta += walkInSales;
        }

        // Restock any SKU at <= 50% capacity when shop cash permits
        for (const [prodId, prod] of Object.entries(nextProducts)) {
            if (prod.shopId !== shopId) continue;
            if (prod.stock > Math.floor(prod.maxStock / 2)) continue;
            const unitsToOrder = prod.maxStock - prod.stock;
            const orderCost = unitsToOrder * prod.restockCost;
            const currentCash = nextState.accounts[biz.cashAccountId]?.balance ?? 0;
            if (orderCost <= 0 || currentCash < orderCost) continue;

            const restockRes = executeLedgerTransaction(nextState, {
                idempotencyKey: `biz_restock:${shopId}:${prodId}:day:${day}`,
                category: 'business_expense',
                sourceAccountId: biz.cashAccountId,
                destinationAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
                amount: orderCost,
                day,
                worldMinute,
                description: `${biz.name} wholesale restock: ${unitsToOrder}x ${prod.name}`,
            });
            if (restockRes.applied) {
                nextState = restockRes.state;
                expenseDelta += orderCost;
                nextProducts[prodId] = {
                    ...prod,
                    stock: prod.maxStock,
                    lastRestockedDay: day,
                } satisfies ShopProductRecord;
            }
        }

        nextBusinesses[shopId] = {
            ...biz,
            revenueTotal: biz.revenueTotal + revenueDelta,
            expensesTotal: biz.expensesTotal + expenseDelta,
            lastOperatingDay: day,
        };
    }

    return {
        ...nextState,
        businesses: nextBusinesses,
        products: nextProducts,
    };
}

export function getBusinessProfitLossSummary(biz: BusinessRecord): {
    revenueTotal: number;
    expensesTotal: number;
    netProfit: number;
} {
    return {
        revenueTotal: biz.revenueTotal,
        expensesTotal: biz.expensesTotal,
        netProfit: biz.revenueTotal - biz.expensesTotal,
    };
}
