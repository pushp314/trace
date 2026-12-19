import type {
    EconomicAccountRecord,
    EconomySimulationState,
    LedgerCategory,
    LedgerTransactionRecord,
} from '@/features/economy/types';

const MAX_RETAINED_LEDGER_TXS = 140;

export interface ExecuteTransactionInput {
    idempotencyKey: string;
    category: LedgerCategory;
    sourceAccountId: string;
    destinationAccountId: string;
    amount: number;
    day: number;
    worldMinute: number;
    description: string;
    relatedEventId?: string;
    allowTreasuryOverdraft?: boolean;
}

export interface ExecuteTransactionResult {
    applied: boolean;
    duplicate?: boolean;
    reason?: string;
    transaction?: LedgerTransactionRecord;
    state: EconomySimulationState;
}

/**
 * Authoritative double-entry integer NC ledger.
 * Rejects duplicate idempotency keys, non-integer/non-positive amounts, missing/frozen accounts, and overdrafts.
 */
export function executeLedgerTransaction(
    state: EconomySimulationState,
    input: ExecuteTransactionInput,
): ExecuteTransactionResult {
    const cleanKey = input.idempotencyKey.trim();
    if (!cleanKey) {
        return { applied: false, reason: 'Missing transaction idempotency key.', state };
    }

    const existing = state.transactions.find((t) => t.idempotencyKey === cleanKey);
    if (existing) {
        return {
            applied: false,
            duplicate: true,
            reason: `Duplicate transaction blocked (${cleanKey}).`,
            transaction: existing,
            state,
        };
    }

    if (!Number.isInteger(input.amount) || input.amount <= 0) {
        return {
            applied: false,
            reason: 'Transaction amount must be a positive integer in Nova Credits (NC).',
            state,
        };
    }

    if (input.sourceAccountId === input.destinationAccountId) {
        return {
            applied: false,
            reason: 'Source and destination accounts must differ.',
            state,
        };
    }

    const source = state.accounts[input.sourceAccountId];
    const dest = state.accounts[input.destinationAccountId];
    if (!source || !dest) {
        return {
            applied: false,
            reason: 'Source or destination account does not exist.',
            state,
        };
    }
    if (source.status !== 'active' || dest.status !== 'active') {
        return {
            applied: false,
            reason: 'Frozen account cannot participate in ledger transfers.',
            state,
        };
    }

    const allowNegative = Boolean(input.allowTreasuryOverdraft) && source.ownerType === 'system';
    if (!allowNegative && source.balance < input.amount) {
        return {
            applied: false,
            reason: `Insufficient funds in ${source.name} (${source.balance} NC < ${input.amount} NC).`,
            state,
        };
    }

    const nextSource: EconomicAccountRecord = {
        ...source,
        balance: source.balance - input.amount,
    };
    const nextDest: EconomicAccountRecord = {
        ...dest,
        balance: dest.balance + input.amount,
    };

    let hash = 2166136261;
    for (let i = 0; i < cleanKey.length; i += 1) {
        hash ^= cleanKey.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    const keyHash = (hash >>> 0).toString(36);

    const txRecord: LedgerTransactionRecord = {
        txId: `ltx_${input.day}_${input.worldMinute}_${keyHash}`,
        idempotencyKey: cleanKey,
        category: input.category,
        sourceAccountId: source.accountId,
        destinationAccountId: dest.accountId,
        amount: input.amount,
        worldMinute: input.worldMinute,
        day: input.day,
        description: input.description.slice(0, 180),
        relatedEventId: input.relatedEventId,
        entries: [
            { accountId: source.accountId, direction: 'debit', amount: input.amount },
            { accountId: dest.accountId, direction: 'credit', amount: input.amount },
        ],
    };

    return {
        applied: true,
        transaction: txRecord,
        state: {
            ...state,
            accounts: {
                ...state.accounts,
                [nextSource.accountId]: nextSource,
                [nextDest.accountId]: nextDest,
            },
            transactions: [txRecord, ...state.transactions].slice(0, MAX_RETAINED_LEDGER_TXS),
        },
    };
}

/**
 * Refunds a completed transaction by inserting an inverse compensating transaction without mutating past history.
 */
export function createCompensatingRefund(
    state: EconomySimulationState,
    originalTxId: string,
    day: number,
    worldMinute: number,
    reason: string,
): ExecuteTransactionResult {
    const orig = state.transactions.find((t) => t.txId === originalTxId);
    if (!orig) {
        return { applied: false, reason: 'Original transaction not found for refund.', state };
    }
    return executeLedgerTransaction(state, {
        idempotencyKey: `refund:${orig.txId}`,
        category: 'refund',
        sourceAccountId: orig.destinationAccountId,
        destinationAccountId: orig.sourceAccountId,
        amount: orig.amount,
        day,
        worldMinute,
        description: `Refund for ${orig.txId}: ${reason}`,
        relatedEventId: orig.relatedEventId,
    });
}
