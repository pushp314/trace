import { CITIZEN_PROFILES } from '@/features/living-world/citizensCatalog';
import type {
    CitizenAgentState,
    EconomyLedgerState,
    EconomyTransactionRecord,
    WorldClockState,
} from '@/features/living-world/types';
import { getTotalWorldMinutes, isWeekend } from '@/features/living-world/WorldClock';

export interface ShopCatalogItem {
    id: string;
    name: string;
    price: number;
    description: string;
}

export const SHOP_CATALOG: Record<string, ShopCatalogItem> = {
    item_espresso_coffee: {
        id: 'item_espresso_coffee',
        name: 'Nova Roast Coffee',
        price: 12,
        description: 'Boosts alertness during long debugging shifts.',
    },
    item_usb_logic_probe: {
        id: 'item_usb_logic_probe',
        name: 'USB Serial Logic Probe',
        price: 85,
        description: 'Handy diagnostic adapter stocked by Hale Electronics.',
    },
    item_cs_interview_workbook: {
        id: 'item_cs_interview_workbook',
        name: 'Systems Interview Workbook',
        price: 45,
        description: 'Annotated algorithms and API design workbook.',
    },
    item_hardware_repair_kit: {
        id: 'item_hardware_repair_kit',
        name: 'Precision Soldering & Multimeter Kit',
        price: 110,
        description: 'Compact bench repair bundle for home labs.',
    },
};

const MAX_TRANSACTIONS = 60;

export function createInitialEconomyLedger(): EconomyLedgerState {
    return {
        transactions: [],
        shopCatalogIds: Object.keys(SHOP_CATALOG),
    };
}

function recordTransaction(
    ledger: EconomyLedgerState,
    tx: Omit<EconomyTransactionRecord, 'id'>,
): EconomyLedgerState {
    const record: EconomyTransactionRecord = {
        ...tx,
        id: `tx_${tx.day}_${tx.worldMinute}_${ledger.transactions.length}`,
    };
    return {
        ...ledger,
        transactions: [record, ...ledger.transactions].slice(0, MAX_TRANSACTIONS),
    };
}

export function processDailyFinanceForAgent(
    agent: CitizenAgentState,
    ledger: EconomyLedgerState,
    clock: WorldClockState,
): { agent: CitizenAgentState; ledger: EconomyLedgerState } {
    const spec = CITIZEN_PROFILES[agent.id];
    const worldMinute = getTotalWorldMinutes(clock);
    let nextAgent = agent;
    let nextLedger = ledger;

    // Pay salary once per workday when attending work (or storefront work)
    if (
        !clock.isHoliday &&
        !isWeekend(clock) &&
        nextAgent.lastPaidDay < clock.day &&
        nextAgent.currentLocation === spec.workMapId &&
        Math.floor(clock.minuteOfDay / 60) >= 12
    ) {
        const pay = Math.round(spec.dailySalary);
        nextAgent = {
            ...nextAgent,
            balance: Math.max(0, nextAgent.balance + pay),
            lastPaidDay: clock.day,
        };
        nextLedger = recordTransaction(nextLedger, {
            agentId: nextAgent.id,
            kind: 'salary',
            amount: pay,
            description: `Daily compensation (${spec.occupation})`,
            day: clock.day,
            worldMinute,
        });
    }

    // Deduct household living expenses once per evening (18:00+)
    if (nextAgent.lastExpenseDay < clock.day && Math.floor(clock.minuteOfDay / 60) >= 18) {
        const expense = Math.min(nextAgent.balance, Math.round(spec.dailyExpenses));
        nextAgent = {
            ...nextAgent,
            balance: Math.max(0, nextAgent.balance - expense),
            lastExpenseDay: clock.day,
        };
        nextLedger = recordTransaction(nextLedger, {
            agentId: nextAgent.id,
            kind: 'expense',
            amount: -expense,
            description: `Household utilities & groceries (${spec.homeLabel})`,
            day: clock.day,
            worldMinute,
        });
    }

    return { agent: nextAgent, ledger: nextLedger };
}

/**
 * Authoritative deterministic purchase validator.
 * AI proposals may suggest `BUY_ITEM`, but only this function approves and debits balances.
 */
export function validateAndExecutePurchase(
    agent: CitizenAgentState,
    ledger: EconomyLedgerState,
    itemId: string,
    clock: WorldClockState,
): {
    approved: boolean;
    reason: string;
    agent: CitizenAgentState;
    ledger: EconomyLedgerState;
} {
    const item = SHOP_CATALOG[itemId];
    if (!item) {
        return {
            approved: false,
            reason: `Item "${itemId}" is not in the approved Nova City shop catalog.`,
            agent,
            ledger,
        };
    }

    const price = Math.round(item.price);
    if (agent.balance < price) {
        return {
            approved: false,
            reason: `Insufficient balance (${agent.balance} < ${price} credits).`,
            agent,
            ledger,
        };
    }

    const worldMinute = getTotalWorldMinutes(clock);
    const nextAgent: CitizenAgentState = {
        ...agent,
        balance: agent.balance - price,
    };
    const nextLedger = recordTransaction(ledger, {
        agentId: agent.id,
        kind: 'purchase',
        amount: -price,
        description: `Purchased ${item.name}`,
        day: clock.day,
        worldMinute,
    });

    return {
        approved: true,
        reason: `Purchased ${item.name} for ${price} credits.`,
        agent: nextAgent,
        ledger: nextLedger,
    };
}
