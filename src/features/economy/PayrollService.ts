import {
    PAYROLL_CYCLE_DAYS,
    PLAYER_CHECKING_ACCOUNT_ID,
    SYSTEM_TREASURY_ACCOUNT_ID,
} from '@/features/economy/economyCatalog';
import { executeLedgerTransaction } from '@/features/economy/TransactionLedger';
import type { EconomySimulationState, PayrollRecordEntry } from '@/features/economy/types';

const MAX_CATCHUP_PAYROLL_CYCLES = 3;

/**
 * Deterministic calendar-based payroll execution.
 * Processes missed paydays accurately up to bounded catch-up cycles and prevents duplicates via idempotency keys.
 */
export function processScheduledPayroll(
    state: EconomySimulationState,
    currentDay: number,
    worldMinute: number,
): {
    state: EconomySimulationState;
    paidCount: number;
    totalPaidNc: number;
} {
    const contract = state.playerContract;
    if (contract.status === 'resigned') {
        return { state, paidCount: 0, totalPaidNc: 0 };
    }

    let nextState = state;
    let nextContract = { ...contract };
    const newRecords: PayrollRecordEntry[] = [];
    let paidCount = 0;
    let totalPaidNc = 0;

    while (currentDay >= nextContract.nextPaydayDay && paidCount < MAX_CATCHUP_PAYROLL_CYCLES) {
        const payDay = nextContract.nextPaydayDay;
        const payrollId = `pay_${nextContract.contractId}_day_${payDay}`;
        if (nextState.payrollRecords.some((r) => r.payrollId === payrollId)) {
            nextContract.nextPaydayDay = payDay + PAYROLL_CYCLE_DAYS;
            continue;
        }

        const employer = nextState.employers[nextContract.employerId];
        const fundingAcct = nextState.accounts[employer.fundingAccountId];
        const sourceId =
            fundingAcct && fundingAcct.balance >= nextContract.monthlySalary
                ? employer.fundingAccountId
                : SYSTEM_TREASURY_ACCOUNT_ID;

        const res = executeLedgerTransaction(nextState, {
            idempotencyKey: `payroll:${payrollId}`,
            category: 'salary',
            sourceAccountId: sourceId,
            destinationAccountId: PLAYER_CHECKING_ACCOUNT_ID,
            amount: nextContract.monthlySalary,
            day: payDay,
            worldMinute,
            description: `${employer.name} Payroll (${nextContract.jobTitle})`,
            allowTreasuryOverdraft: sourceId === SYSTEM_TREASURY_ACCOUNT_ID,
        });

        if (res.applied && res.transaction) {
            nextState = res.state;
            paidCount += 1;
            totalPaidNc += nextContract.monthlySalary;
            nextContract.lastPaidDay = payDay;
            nextContract.nextPaydayDay = payDay + PAYROLL_CYCLE_DAYS;

            newRecords.push({
                payrollId,
                contractId: nextContract.contractId,
                day: payDay,
                worldMinute,
                grossAmount: nextContract.monthlySalary,
                status: 'paid',
                ledgerTxId: res.transaction.txId,
            });
        } else {
            break;
        }
    }

    if (paidCount === 0 && nextContract.nextPaydayDay === contract.nextPaydayDay) {
        return { state, paidCount: 0, totalPaidNc: 0 };
    }

    return {
        state: {
            ...nextState,
            playerContract: nextContract,
            payrollRecords: [...newRecords, ...nextState.payrollRecords].slice(0, 30),
        },
        paidCount,
        totalPaidNc,
    };
}
