// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

if (!process.env.DATABASE_URL) {
    const envFile = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envFile)) {
        for (const line of fs.readFileSync(envFile, 'utf-8').split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eq = trimmed.indexOf('=');
            if (eq === -1) continue;
            const key = trimmed.slice(0, eq).trim();
            const rawVal = trimmed.slice(eq + 1).trim();
            const val = rawVal.replace(/^"(.*)"$/, '$1');
            if (!process.env[key]) {
                process.env[key] = val;
            }
        }
    }
}

import {
    filterPlayerTransactions,
    transferBetweenOwnedPlayerAccounts,
} from '@/features/economy/BankingService';
import {
    PLAYER_CHECKING_ACCOUNT_ID,
    PLAYER_SAVINGS_ACCOUNT_ID,
    SALARY_SCHEDULE_NC,
    resolveSalaryForRankTitle,
} from '@/features/economy/economyCatalog';
import {
    createInitialEconomyState,
    getAuthoritativePlayerCreditsNc,
    stepEconomySimulation,
} from '@/features/economy/EconomyEngine';
import {
    applyAndAcceptCareerHubOffer,
    recordEmployeeShiftEvaluation,
    requestApprovedLeaveDay,
    resignCurrentEmployment,
} from '@/features/economy/EmploymentEngine';
import {
    claimNovaCityEmergencyAssistance,
    processScheduledPersonalExpenses,
} from '@/features/economy/ExpenseScheduler';
import { processScheduledPayroll } from '@/features/economy/PayrollService';
import { recalculateAllShopPrices } from '@/features/economy/PricingEngine';
import { executeShopPurchase } from '@/features/economy/ShopEngine';
import {
    createCompensatingRefund,
    executeLedgerTransaction,
} from '@/features/economy/TransactionLedger';
import { createInitialLivingWorldState } from '@/features/living-world/AgentManager';
import { CITIZEN_IDS } from '@/features/living-world/citizensCatalog';
import { prisma } from '@/server/db/prisma';
import { createCharacterForUser } from '@/server/services/characterService';
import {
    executeAuthoritativeBankTransferInDb,
    loadEconomyStateFromDb,
    syncEconomyStateToDb,
} from '@/server/services/economyPersistenceService';

describe('TRACE-010 Economy, Banking, Employment, Commerce & Ledger Persistence', () => {
    const disposableUserIds: string[] = [];
    let aliceId = '';
    let bobId = '';

    beforeAll(async () => {
        const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const alice = await prisma.user.create({
            data: { name: 'Economy Alice', email: `eco_alice_${suffix}@example.local` },
        });
        const bob = await prisma.user.create({
            data: { name: 'Economy Bob', email: `eco_bob_${suffix}@example.local` },
        });
        aliceId = alice.id;
        bobId = bob.id;
        disposableUserIds.push(aliceId, bobId);
    });

    afterAll(async () => {
        if (disposableUserIds.length > 0) {
            await prisma.user.deleteMany({ where: { id: { in: disposableUserIds } } });
        }
    });

    it('migrates legacy credits, maintains balanced ledger entries, blocks duplicates/overdrafts/invalid amounts, and supports compensating refunds', () => {
        let eco = createInitialEconomyState({ initialCredits: 375 });
        expect(getAuthoritativePlayerCreditsNc(eco)).toBe(375);
        expect(eco.accounts[PLAYER_SAVINGS_ACCOUNT_ID].balance).toBe(250);

        // Balanced transfer Current -> Savings
        const tx1 = transferBetweenOwnedPlayerAccounts(eco, {
            fromAccountId: PLAYER_CHECKING_ACCOUNT_ID,
            toAccountId: PLAYER_SAVINGS_ACCOUNT_ID,
            amount: 125,
            day: 1,
            worldMinute: 520,
            idempotencyKey: 'test_xfer_1',
        });
        expect(tx1.applied).toBe(true);
        expect(tx1.transaction?.entries).toEqual([
            { accountId: PLAYER_CHECKING_ACCOUNT_ID, direction: 'debit', amount: 125 },
            { accountId: PLAYER_SAVINGS_ACCOUNT_ID, direction: 'credit', amount: 125 },
        ]);
        eco = tx1.state;
        expect(getAuthoritativePlayerCreditsNc(eco)).toBe(250);
        expect(eco.accounts[PLAYER_SAVINGS_ACCOUNT_ID].balance).toBe(375);

        // Duplicate prevention via idempotencyKey
        const dup = transferBetweenOwnedPlayerAccounts(eco, {
            fromAccountId: PLAYER_CHECKING_ACCOUNT_ID,
            toAccountId: PLAYER_SAVINGS_ACCOUNT_ID,
            amount: 125,
            day: 1,
            worldMinute: 520,
            idempotencyKey: 'test_xfer_1',
        });
        expect(dup.applied).toBe(false);
        expect(dup.duplicate).toBe(true);

        // Insufficient funds & invalid amounts rejected
        expect(
            transferBetweenOwnedPlayerAccounts(eco, {
                fromAccountId: PLAYER_CHECKING_ACCOUNT_ID,
                toAccountId: PLAYER_SAVINGS_ACCOUNT_ID,
                amount: 9999,
                day: 1,
                worldMinute: 525,
            }).applied,
        ).toBe(false);

        expect(
            executeLedgerTransaction(eco, {
                idempotencyKey: 'invalid_amt',
                category: 'transfer',
                sourceAccountId: PLAYER_CHECKING_ACCOUNT_ID,
                destinationAccountId: PLAYER_SAVINGS_ACCOUNT_ID,
                amount: -50,
                day: 1,
                worldMinute: 526,
                description: 'Negative attempt',
            }).applied,
        ).toBe(false);

        // Cross-owner transfer guard
        expect(
            transferBetweenOwnedPlayerAccounts(eco, {
                fromAccountId: 'acct_emp_acme',
                toAccountId: PLAYER_CHECKING_ACCOUNT_ID,
                amount: 500,
                day: 1,
                worldMinute: 527,
            }).applied,
        ).toBe(false);

        // Compensating refund leaves original tx intact and restores balance
        const historyCountBefore = filterPlayerTransactions(eco).length;
        const refund = createCompensatingRefund(
            eco,
            tx1.transaction!.txId,
            1,
            530,
            'Reversal test',
        );
        expect(refund.applied).toBe(true);
        eco = refund.state;
        expect(getAuthoritativePlayerCreditsNc(eco)).toBe(375);
        expect(filterPlayerTransactions(eco).length).toBe(historyCountBefore + 1);
    });

    it('processes configurable salary schedules, missed payday catch-up, prevents duplicate paydays, and handles rent & emergency relief', () => {
        expect(resolveSalaryForRankTitle('Engineering Intern')).toBe(SALARY_SCHEDULE_NC.intern);
        expect(resolveSalaryForRankTitle('Junior Python Developer')).toBe(
            SALARY_SCHEDULE_NC.junior_engineer,
        );
        expect(resolveSalaryForRankTitle('Software Engineer')).toBe(SALARY_SCHEDULE_NC.engineer);
        expect(resolveSalaryForRankTitle('Senior Engineer')).toBe(
            SALARY_SCHEDULE_NC.senior_engineer,
        );
        expect(resolveSalaryForRankTitle('Principal Engineer')).toBe(
            SALARY_SCHEDULE_NC.principal_engineer,
        );
        expect(resolveSalaryForRankTitle('Department Director')).toBe(
            SALARY_SCHEDULE_NC.department_director,
        );

        let eco = createInitialEconomyState({ initialCredits: 50 });
        // Payday starts at Day 2 -> processing Day 1 yields 0
        const d1Pay = processScheduledPayroll(eco, 1, 600);
        expect(d1Pay.paidCount).toBe(0);

        // Catch-up to Day 2 deposits 22,000 NC once
        const d2Pay = processScheduledPayroll(d1Pay.state, 2, 1900);
        expect(d2Pay.paidCount).toBe(1);
        expect(d2Pay.totalPaidNc).toBe(22_000);
        eco = d2Pay.state;
        expect(getAuthoritativePlayerCreditsNc(eco)).toBe(22_050);

        // Re-running Day 2 payroll or reload must NOT pay duplicate salary
        const d2Replay = processScheduledPayroll(eco, 2, 1910);
        expect(d2Replay.paidCount).toBe(0);
        expect(getAuthoritativePlayerCreditsNc(d2Replay.state)).toBe(22_050);

        // Scheduled bills on Day 5 deduct Apartment Rent cleanly (4,500 NC)
        const billRes = processScheduledPersonalExpenses(eco, 5, 7200);
        eco = billRes.state;
        expect(billRes.paidLabels).toContain('Apartment 4B Monthly Lease');
        expect(getAuthoritativePlayerCreditsNc(eco)).toBeLessThan(22_050);

        // Drain funds to test bankruptcy protection & Emergency Civic Assistance
        const brokeEco = createInitialEconomyState({ initialCredits: 40 });
        brokeEco.accounts[PLAYER_SAVINGS_ACCOUNT_ID].balance = 10;
        const relief = claimNovaCityEmergencyAssistance(brokeEco, 1, 600);
        expect(relief.applied).toBe(true);
        expect(getAuthoritativePlayerCreditsNc(relief.state)).toBe(540);
        // Immediate repeat blocked within 3 days
        expect(claimNovaCityEmergencyAssistance(relief.state, 2, 600).applied).toBe(false);
    });

    it('handles shop purchases, inventory depletion, bounded dynamic pricing, business P&L restocking, and CareerHub job logic', () => {
        let eco = createInitialEconomyState({ initialCredits: 10_000 });
        const initialVictorCash = eco.accounts.acct_shop_victor.balance;
        const monitor = eco.products.prod_ve_monitor;
        expect(monitor.stock).toBe(5);
        expect(monitor.currentPrice).toBeGreaterThanOrEqual(monitor.minPrice);
        expect(monitor.currentPrice).toBeLessThanOrEqual(monitor.maxPrice);

        // Buy 4 monitors to drop stock <= 2 (triggering bounded scarcity markup without exceeding maxPrice)
        for (let i = 0; i < 4; i += 1) {
            const p = executeShopPurchase(eco, {
                buyerAccountId: PLAYER_CHECKING_ACCOUNT_ID,
                productId: 'prod_ve_monitor',
                quantity: 1,
                day: 1,
                worldMinute: 600 + i,
            });
            expect(p.applied).toBe(true);
            eco = p.state;
        }
        expect(eco.products.prod_ve_monitor.stock).toBe(1);
        expect(eco.products.prod_ve_monitor.currentPrice).toBeLessThanOrEqual(monitor.maxPrice);
        expect(eco.accounts.acct_shop_victor.balance).toBeGreaterThan(initialVictorCash);
        expect(eco.businesses.shop_victor.revenueTotal).toBeGreaterThan(0);

        // Buy last unit -> then 6th purchase blocked out-of-stock cleanly
        const lastUnit = executeShopPurchase(eco, {
            buyerAccountId: PLAYER_CHECKING_ACCOUNT_ID,
            productId: 'prod_ve_monitor',
            quantity: 1,
            day: 1,
            worldMinute: 610,
        });
        expect(lastUnit.applied).toBe(true);
        eco = lastUnit.state;
        expect(eco.products.prod_ve_monitor.stock).toBe(0);
        expect(
            executeShopPurchase(eco, {
                buyerAccountId: PLAYER_CHECKING_ACCOUNT_ID,
                productId: 'prod_ve_monitor',
                quantity: 1,
                day: 1,
                worldMinute: 611,
            }).applied,
        ).toBe(false);

        // Step full day simulation -> BusinessAccountingService restocks Victor's monitor back to maxStock!
        const lw = createInitialLivingWorldState();
        const stepped = stepEconomySimulation(
            eco,
            { ...lw.clock, day: 2, minuteOfDay: 19 * 60 },
            {
                career: 'python_engineer',
                rankTitle: 'Engineering Intern',
                currentMap: 'engineering_dept',
                agents: lw.agents,
            },
        );
        eco = stepped.economy;
        expect(eco.products.prod_ve_monitor.stock).toBe(eco.products.prod_ve_monitor.maxStock);
        expect(eco.businesses.shop_victor.expensesTotal).toBeGreaterThan(0);

        // CareerHub eligibility & leave/resignation
        expect(applyAndAcceptCareerHubOffer(eco, 'offer_acme_junior_py', 2, [], 2).applied).toBe(
            false,
        );
        const sideRole = applyAndAcceptCareerHubOffer(eco, 'offer_victor_tech', 2, [], 2);
        expect(sideRole.applied).toBe(true);
        eco = sideRole.state;
        expect(eco.playerContract.employerId).toBe('emp_victor');

        const leave = requestApprovedLeaveDay(eco);
        expect(leave.applied).toBe(true);
        eco = leave.state;
        expect(eco.playerContract.status).toBe('on_leave');

        const shiftEval = recordEmployeeShiftEvaluation(eco, 3, false, true);
        expect(shiftEval.state.playerContract.missedShifts).toBe(0);
        eco = resignCurrentEmployment(shiftEval.state).state;
        expect(eco.playerContract.status).toBe('resigned');
    });

    it('preserves integer consistency across a 14-day multi-citizen simulation and enforces PostgreSQL ownership isolation', async () => {
        const lw = createInitialLivingWorldState();
        let eco = createInitialEconomyState({
            initialCredits: 600,
            existingCitizens: lw.agents,
        });
        let agents = lw.agents;

        for (let day = 1; day <= 14; day += 1) {
            const stepped = stepEconomySimulation(
                eco,
                { ...lw.clock, day, weekdayIndex: (day - 1) % 7, minuteOfDay: 19 * 60 },
                {
                    career: 'cybersecurity_engineer',
                    rankTitle: 'Security Intern',
                    currentMap: 'security_dept',
                    agents,
                },
            );
            eco = stepped.economy;
            agents = stepped.agents;
            eco = recalculateAllShopPrices(eco, day);

            expect(Number.isInteger(getAuthoritativePlayerCreditsNc(eco))).toBe(true);
            for (const cid of CITIZEN_IDS) {
                expect(Number.isInteger(agents[cid].balance)).toBe(true);
                expect(agents[cid].balance).toBeGreaterThanOrEqual(0);
                expect(agents[cid].balance).toBe(
                    eco.accounts[eco.citizenProfiles[cid].checkingAccountId].balance,
                );
            }
        }

        // PostgreSQL authoritative persistence & cross-owner isolation
        const { character: aliceChar } = await createCharacterForUser(aliceId, {
            displayName: 'Alice Banker',
            career: 'python_engineer',
        });

        await syncEconomyStateToDb(aliceId, aliceChar.id, eco);
        const loadedDb = await loadEconomyStateFromDb(aliceId, aliceChar.id);
        expect(loadedDb.accounts.length).toBeGreaterThanOrEqual(10);
        expect(loadedDb.products.length).toBe(11);
        expect(loadedDb.businesses.length).toBe(2);

        const preChecking =
            loadedDb.accounts.find((a) => a.accountId === PLAYER_CHECKING_ACCOUNT_ID)?.balance ?? 0;
        if (preChecking >= 100) {
            const dbXfer = await executeAuthoritativeBankTransferInDb(aliceId, {
                characterId: aliceChar.id,
                fromAccountId: PLAYER_CHECKING_ACCOUNT_ID,
                toAccountId: PLAYER_SAVINGS_ACCOUNT_ID,
                amount: 100,
                day: 14,
                worldMinute: 20100,
                memo: 'DB Transfer Verify',
                idempotencyKey: 'pg_xfer_verify_1',
            });
            expect(dbXfer.duplicate).toBe(false);
        }

        // Cross-account access by Bob MUST fail cleanly
        await expect(loadEconomyStateFromDb(bobId, aliceChar.id)).rejects.toThrow();
        await expect(
            executeAuthoritativeBankTransferInDb(bobId, {
                characterId: aliceChar.id,
                fromAccountId: PLAYER_CHECKING_ACCOUNT_ID,
                toAccountId: PLAYER_SAVINGS_ACCOUNT_ID,
                amount: 50,
                day: 14,
                worldMinute: 20105,
                idempotencyKey: 'pg_hijack_1',
            }),
        ).rejects.toThrow();
    });
});
