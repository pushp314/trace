import type {
    EconomicEventRecord,
    EconomySimulationState,
    ShopId,
    ShopProductRecord,
} from '@/features/economy/types';

/**
 * Deterministic bounded pricing engine.
 * Adjusts currentPrice within [minPrice, maxPrice] based on active EconomicEvents and stock scarcity.
 */
export function computeDynamicProductPrice(
    product: ShopProductRecord,
    events: EconomicEventRecord[],
): number {
    let multiplierBps = 10_000;

    for (const ev of events) {
        if (!ev.active) continue;
        if (ev.shopId && ev.shopId !== product.shopId) continue;
        if (ev.priceMultiplierBps !== 10_000) {
            multiplierBps = Math.round((multiplierBps * ev.priceMultiplierBps) / 10_000);
        }
    }

    // Slight scarcity adjustment if stock drops to <= 2 units (+8%), slight surplus discount if full (-5%)
    if (product.stock <= 2 && product.maxStock > 2) {
        multiplierBps = Math.round((multiplierBps * 10_800) / 10_000);
    } else if (product.stock >= product.maxStock) {
        multiplierBps = Math.round((multiplierBps * 9_500) / 10_000);
    }

    const raw = Math.round((product.basePrice * multiplierBps) / 10_000);
    return Math.max(product.minPrice, Math.min(product.maxPrice, raw));
}

export function recalculateAllShopPrices(
    state: EconomySimulationState,
    currentDay: number,
): EconomySimulationState {
    const updatedEvents = state.economicEvents.map((ev) => ({
        ...ev,
        active: currentDay >= ev.startDay && currentDay <= ev.endDay,
    }));

    const updatedProducts: Record<string, ShopProductRecord> = {};
    for (const [id, prod] of Object.entries(state.products)) {
        updatedProducts[id] = {
            ...prod,
            currentPrice: computeDynamicProductPrice(prod, updatedEvents),
        };
    }

    return {
        ...state,
        economicEvents: updatedEvents,
        products: updatedProducts,
    };
}

/**
 * Bounded price override used when Victor or shop ops propose an approved price tune within [minPrice, maxPrice].
 */
export function adjustProductPriceWithinBounds(
    state: EconomySimulationState,
    shopId: ShopId,
    productId: string,
    proposedPrice: number,
): EconomySimulationState {
    const prod = state.products[productId];
    if (!prod || prod.shopId !== shopId) return state;
    const clamped = Math.max(prod.minPrice, Math.min(prod.maxPrice, Math.round(proposedPrice)));
    return {
        ...state,
        products: {
            ...state.products,
            [productId]: {
                ...prod,
                currentPrice: clamped,
            },
        },
    };
}
