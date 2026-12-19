import {
    PLAYER_CHECKING_ACCOUNT_ID,
    PLAYER_SAVINGS_ACCOUNT_ID,
} from '@/features/economy/economyCatalog';
import {
    executeLedgerTransaction,
    type ExecuteTransactionResult,
} from '@/features/economy/TransactionLedger';
import type {
    EconomySimulationState,
    LedgerCategory,
    LedgerTransactionRecord,
} from '@/features/economy/types';

export function getPlayerAccounts(state: EconomySimulationState) {
    return {
        current: state.accounts[PLAYER_CHECKING_ACCOUNT_ID],
        savings: state.accounts[PLAYER_SAVINGS_ACCOUNT_ID],
    };
}

export function transferBetweenOwnedPlayerAccounts(
    state: EconomySimulationState,
    params: {
        fromAccountId: string;
        toAccountId: string;
        amount: number;
        day: number;
        worldMinute: number;
        memo?: string;
        idempotencyKey?: string;
    },
): ExecuteTransactionResult {
    const fromAcct = state.accounts[params.fromAccountId];
    const toAcct = state.accounts[params.toAccountId];
    if (!fromAcct || !toAcct) {
        return { applied: false, reason: 'Account not found.', state };
    }
    if (fromAcct.ownerType !== 'player' || toAcct.ownerType !== 'player') {
        return {
            applied: false,
            reason: 'Transfers here are restricted strictly to your own NovaBank accounts.',
            state,
        };
    }

    const key =
        params.idempotencyKey ??
        `xfer:${params.fromAccountId}:${params.toAccountId}:${params.day}:${params.worldMinute}:${params.amount}`;

    return executeLedgerTransaction(state, {
        idempotencyKey: key,
        category: 'transfer',
        sourceAccountId: params.fromAccountId,
        destinationAccountId: params.toAccountId,
        amount: params.amount,
        day: params.day,
        worldMinute: params.worldMinute,
        description: params.memo?.trim() || `NovaBank transfer: ${fromAcct.name} -> ${toAcct.name}`,
    });
}

export function filterPlayerTransactions(
    state: EconomySimulationState,
    options?: {
        category?: LedgerCategory | 'all';
        search?: string;
        accountId?: string;
    },
): LedgerTransactionRecord[] {
    const playerIds = new Set([PLAYER_CHECKING_ACCOUNT_ID, PLAYER_SAVINGS_ACCOUNT_ID]);
    const searchLower = options?.search?.trim().toLowerCase() ?? '';

    return state.transactions.filter((tx) => {
        const involvesPlayer =
            playerIds.has(tx.sourceAccountId) || playerIds.has(tx.destinationAccountId);
        if (!involvesPlayer) return false;

        if (
            options?.accountId &&
            tx.sourceAccountId !== options.accountId &&
            tx.destinationAccountId !== options.accountId
        ) {
            return false;
        }
        if (options?.category && options.category !== 'all' && tx.category !== options.category) {
            return false;
        }
        if (searchLower.length > 0) {
            const hay = `${tx.description} ${tx.category} ${tx.txId}`.toLowerCase();
            if (!hay.includes(searchLower)) return false;
        }
        return true;
    });
}

export function summarizePlayerCashflow(state: EconomySimulationState): {
    checkingBalance: number;
    savingsBalance: number;
    totalNetWorth: number;
    totalIncome: number;
    totalExpenses: number;
    upcomingBillsTotal: number;
} {
    const checking = state.accounts[PLAYER_CHECKING_ACCOUNT_ID]?.balance ?? 0;
    const savings = state.accounts[PLAYER_SAVINGS_ACCOUNT_ID]?.balance ?? 0;
    const playerAccountIds = new Set([PLAYER_CHECKING_ACCOUNT_ID, PLAYER_SAVINGS_ACCOUNT_ID]);

    let totalIncome = 0;
    let totalExpenses = 0;

    for (const tx of state.transactions) {
        const srcOwned = playerAccountIds.has(tx.sourceAccountId);
        const dstOwned = playerAccountIds.has(tx.destinationAccountId);
        if (srcOwned && dstOwned) continue; // Internal self-transfer doesn't inflate income/expense
        if (dstOwned) totalIncome += tx.amount;
        if (srcOwned) totalExpenses += tx.amount;
    }

    const upcomingBillsTotal = Object.values(state.scheduledExpenses)
        .filter((e) => e.status !== 'paid')
        .reduce((acc, e) => acc + e.amount, 0);

    return {
        checkingBalance: checking,
        savingsBalance: savings,
        totalNetWorth: checking + savings,
        totalIncome,
        totalExpenses,
        upcomingBillsTotal,
    };
}
