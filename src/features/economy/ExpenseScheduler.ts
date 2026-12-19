import {
    EMERGENCY_RELIEF_AMOUNT_NC,
    PLAYER_CHECKING_ACCOUNT_ID,
    PLAYER_SAVINGS_ACCOUNT_ID,
    SYSTEM_TREASURY_ACCOUNT_ID,
} from '@/features/economy/economyCatalog';
import { executeLedgerTransaction } from '@/features/economy/TransactionLedger';
import type { EconomySimulationState, ScheduledExpenseRecord } from '@/features/economy/types';

export function processScheduledPersonalExpenses(
    state: EconomySimulationState,
    day: number,
    worldMinute: number,
): {
    state: EconomySimulationState;
    paidLabels: string[];
    overdueLabels: string[];
} {
    let nextState = state;
    const paidLabels: string[] = [];
    const overdueLabels: string[] = [];
    const nextExpenses: Record<string, ScheduledExpenseRecord> = {
        ...nextState.scheduledExpenses,
    };

    for (const [id, exp] of Object.entries(nextExpenses)) {
        if (day < exp.nextDueDay) continue;
        if (exp.lastPaidDay >= day) continue;

        const key = `bill:${exp.expenseId}:day:${exp.nextDueDay}`;
        const res = executeLedgerTransaction(nextState, {
            idempotencyKey: key,
            category: exp.category === 'rent' ? 'rent' : 'utilities',
            sourceAccountId: exp.accountId,
            destinationAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
            amount: exp.amount,
            day,
            worldMinute,
            description: `Scheduled payment: ${exp.label}`,
        });

        if (res.applied) {
            nextState = res.state;
            nextExpenses[id] = {
                ...exp,
                lastPaidDay: day,
                nextDueDay: day + exp.cadenceDays,
                status: 'scheduled',
            };
            paidLabels.push(exp.label);
        } else {
            // Gracefully mark overdue without soft-locking gameplay
            nextExpenses[id] = {
                ...exp,
                status: 'overdue',
            };
            overdueLabels.push(exp.label);
        }
    }

    return {
        state: {
            ...nextState,
            scheduledExpenses: nextExpenses,
        },
        paidLabels,
        overdueLabels,
    };
}

export function payScheduledExpenseManually(
    state: EconomySimulationState,
    expenseId: string,
    day: number,
    worldMinute: number,
): { applied: boolean; reason?: string; state: EconomySimulationState } {
    const exp = state.scheduledExpenses[expenseId];
    if (!exp) {
        return { applied: false, reason: 'Scheduled bill not found.', state };
    }

    const res = executeLedgerTransaction(state, {
        idempotencyKey: `bill_manual:${exp.expenseId}:due:${exp.nextDueDay}`,
        category: exp.category === 'rent' ? 'rent' : 'utilities',
        sourceAccountId: exp.accountId,
        destinationAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
        amount: exp.amount,
        day,
        worldMinute,
        description: `Manual bill settlement: ${exp.label}`,
    });

    if (!res.applied) {
        return { applied: false, reason: res.reason, state };
    }

    return {
        applied: true,
        state: {
            ...res.state,
            scheduledExpenses: {
                ...res.state.scheduledExpenses,
                [expenseId]: {
                    ...exp,
                    lastPaidDay: day,
                    nextDueDay: Math.max(day + exp.cadenceDays, exp.nextDueDay + exp.cadenceDays),
                    status: 'scheduled',
                },
            },
        },
    };
}

/**
 * Guarantees the player can recover from zero balance without permanent bankruptcy deadlock.
 */
export function claimNovaCityEmergencyAssistance(
    state: EconomySimulationState,
    day: number,
    worldMinute: number,
): { applied: boolean; reason?: string; state: EconomySimulationState } {
    const checking = state.accounts[PLAYER_CHECKING_ACCOUNT_ID]?.balance ?? 0;
    const savings = state.accounts[PLAYER_SAVINGS_ACCOUNT_ID]?.balance ?? 0;
    if (checking + savings >= 200) {
        return {
            applied: false,
            reason: 'Emergency stipend is reserved for households below 200 NC total funds.',
            state,
        };
    }
    if (state.lastReliefGrantDay > 0 && day - state.lastReliefGrantDay < 3) {
        return {
            applied: false,
            reason: 'Emergency stipend already claimed within the past 3 game days.',
            state,
        };
    }

    const res = executeLedgerTransaction(state, {
        idempotencyKey: `relief:${day}`,
        category: 'assistance',
        sourceAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
        destinationAccountId: PLAYER_CHECKING_ACCOUNT_ID,
        amount: EMERGENCY_RELIEF_AMOUNT_NC,
        day,
        worldMinute,
        description: 'Nova City Emergency Civic Assistance Stipend',
        allowTreasuryOverdraft: true,
    });

    if (!res.applied) {
        return { applied: false, reason: res.reason, state };
    }

    return {
        applied: true,
        state: {
            ...res.state,
            lastReliefGrantDay: day,
        },
    };
}
