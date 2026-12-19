import { recalculateAllShopPrices } from '@/features/economy/PricingEngine';
import { executeLedgerTransaction } from '@/features/economy/TransactionLedger';
import type {
    EconomySimulationState,
    PurchaseRecordEntry,
    ShopId,
    ShopProductRecord,
} from '@/features/economy/types';

export interface ShopPurchaseResult {
    applied: boolean;
    reason: string;
    product?: ShopProductRecord;
    purchase?: PurchaseRecordEntry;
    state: EconomySimulationState;
}

export function isShopOpenAtHour(shopId: ShopId, hour24: number): boolean {
    if (shopId === 'shop_novamart') {
        return hour24 >= 7 && hour24 < 22;
    }
    return hour24 >= 9 && hour24 < 20;
}

export function executeShopPurchase(
    state: EconomySimulationState,
    params: {
        buyerAccountId: string;
        productId: string;
        quantity?: number;
        day: number;
        worldMinute: number;
        idempotencyKey?: string;
    },
): ShopPurchaseResult {
    const qty = Math.max(1, Math.floor(params.quantity ?? 1));
    const product = state.products[params.productId];
    if (!product) {
        return { applied: false, reason: 'Product not found in store catalog.', state };
    }
    if (product.stock < qty) {
        return {
            applied: false,
            reason: `${product.name} is out of stock (available: ${product.stock}).`,
            state,
        };
    }

    const business = state.businesses[product.shopId];
    const totalAmount = product.currentPrice * qty;
    const key =
        params.idempotencyKey ??
        `shop:${product.shopId}:${product.productId}:${params.buyerAccountId}:${params.day}:${params.worldMinute}:${qty}`;

    const txRes = executeLedgerTransaction(state, {
        idempotencyKey: key,
        category: 'purchase',
        sourceAccountId: params.buyerAccountId,
        destinationAccountId: business.cashAccountId,
        amount: totalAmount,
        day: params.day,
        worldMinute: params.worldMinute,
        description: `Purchased ${qty}x ${product.name} at ${business.name}`,
    });

    if (!txRes.applied || !txRes.transaction) {
        return {
            applied: false,
            reason: txRes.reason ?? 'Transaction declined.',
            state,
        };
    }

    const updatedProduct: ShopProductRecord = {
        ...product,
        stock: product.stock - qty,
    };

    const purchaseRecord: PurchaseRecordEntry = {
        purchaseId: `pur_${params.day}_${params.worldMinute}_${txRes.state.purchases.length + 1}`,
        buyerAccountId: params.buyerAccountId,
        shopId: product.shopId,
        productId: product.productId,
        quantity: qty,
        unitPrice: product.currentPrice,
        totalAmount,
        worldMinute: params.worldMinute,
        day: params.day,
        ledgerTxId: txRes.transaction.txId,
    };

    let nextState: EconomySimulationState = {
        ...txRes.state,
        products: {
            ...txRes.state.products,
            [updatedProduct.productId]: updatedProduct,
        },
        businesses: {
            ...txRes.state.businesses,
            [business.businessId]: {
                ...business,
                revenueTotal: business.revenueTotal + totalAmount,
            },
        },
        purchases: [purchaseRecord, ...txRes.state.purchases].slice(0, 60),
    };

    // Apply genuine implemented grocery discount benefit for Fresh Groceries Basket
    if (
        params.buyerAccountId === 'acct_player_checking' &&
        product.benefitType === 'grocery_discount' &&
        nextState.scheduledExpenses.exp_groceries
    ) {
        const currentBill = nextState.scheduledExpenses.exp_groceries;
        nextState = {
            ...nextState,
            scheduledExpenses: {
                ...nextState.scheduledExpenses,
                exp_groceries: {
                    ...currentBill,
                    amount: Math.max(150, currentBill.amount - 200),
                },
            },
        };
    }

    nextState = recalculateAllShopPrices(nextState, params.day);

    return {
        applied: true,
        reason: `Purchased ${qty}x ${product.name} for ${totalAmount.toLocaleString()} NC.`,
        product: nextState.products[updatedProduct.productId],
        purchase: purchaseRecord,
        state: nextState,
    };
}
