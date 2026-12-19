import { processDailyBusinessOperations } from '@/features/economy/BusinessAccountingService';
import {
    createCitizenFinancialProfiles,
    createInitialEconomicEvents,
    createInitialScheduledExpenses,
    createInitialShopProducts,
    INITIAL_EMPLOYERS,
    PLAYER_CHECKING_ACCOUNT_ID,
    PLAYER_SAVINGS_ACCOUNT_ID,
    SYSTEM_TREASURY_ACCOUNT_ID,
} from '@/features/economy/economyCatalog';
import {
    buildDefaultPlayerContract,
    recordEmployeeShiftEvaluation,
    syncContractWithCareerRank,
} from '@/features/economy/EmploymentEngine';
import { processScheduledPersonalExpenses } from '@/features/economy/ExpenseScheduler';
import { processScheduledPayroll } from '@/features/economy/PayrollService';
import { recalculateAllShopPrices } from '@/features/economy/PricingEngine';
import { executeShopPurchase } from '@/features/economy/ShopEngine';
import { executeLedgerTransaction } from '@/features/economy/TransactionLedger';
import type { EconomicAccountRecord, EconomySimulationState } from '@/features/economy/types';
import { CITIZEN_IDS, CITIZEN_PROFILES } from '@/features/living-world/citizensCatalog';
import type { CitizenAgentState, CitizenId, WorldClockState } from '@/features/living-world/types';
import { getTotalWorldMinutes, isWeekend } from '@/features/living-world/WorldClock';
import type { CareerId } from '@/types/game';

export function createInitialEconomyState(params?: {
    initialCredits?: number;
    career?: CareerId;
    rankTitle?: string;
    employeeId?: string;
    existingCitizens?: Record<CitizenId, CitizenAgentState>;
}): EconomySimulationState {
    const career = params?.career ?? 'python_engineer';
    const rankTitle =
        params?.rankTitle ??
        (career === 'python_engineer' ? 'Engineering Intern' : 'Security Intern');
    const employeeId = params?.employeeId ?? 'ACM-0172';
    const startingChecking = Math.max(0, Math.round(params?.initialCredits ?? 50));

    const accounts: Record<string, EconomicAccountRecord> = {
        [PLAYER_CHECKING_ACCOUNT_ID]: {
            accountId: PLAYER_CHECKING_ACCOUNT_ID,
            ownerType: 'player',
            ownerId: 'player',
            accountType: 'current',
            name: 'NovaBank Current Account',
            balance: startingChecking,
            status: 'active',
        },
        [PLAYER_SAVINGS_ACCOUNT_ID]: {
            accountId: PLAYER_SAVINGS_ACCOUNT_ID,
            ownerType: 'player',
            ownerId: 'player',
            accountType: 'savings',
            name: 'NovaBank Savings Reserve',
            balance: 250,
            status: 'active',
        },
        acct_emp_acme: {
            accountId: 'acct_emp_acme',
            ownerType: 'employer',
            ownerId: 'emp_acme',
            accountType: 'corporate',
            name: 'Acme Labs Payroll Account',
            balance: 1_500_000,
            status: 'active',
        },
        acct_shop_victor: {
            accountId: 'acct_shop_victor',
            ownerType: 'business',
            ownerId: 'shop_victor',
            accountType: 'corporate',
            name: "Victor's Electronics Operating Account",
            balance: 18_500,
            status: 'active',
        },
        acct_shop_novamart: {
            accountId: 'acct_shop_novamart',
            ownerType: 'business',
            ownerId: 'shop_novamart',
            accountType: 'corporate',
            name: 'NovaMart Store Operating Account',
            balance: 24_000,
            status: 'active',
        },
        [SYSTEM_TREASURY_ACCOUNT_ID]: {
            accountId: SYSTEM_TREASURY_ACCOUNT_ID,
            ownerType: 'system',
            ownerId: 'nova_city_treasury',
            accountType: 'treasury',
            name: 'Nova City Civic Clearinghouse',
            balance: 10_000_000,
            status: 'active',
        },
    };

    const citizenProfiles = createCitizenFinancialProfiles();
    for (const cid of CITIZEN_IDS) {
        const prof = citizenProfiles[cid];
        const fallbackBal = CITIZEN_PROFILES[cid].startingBalance;
        const citizenBal = Math.max(
            0,
            Math.round(params?.existingCitizens?.[cid]?.balance ?? fallbackBal),
        );
        accounts[prof.checkingAccountId] = {
            accountId: prof.checkingAccountId,
            ownerType: 'citizen',
            ownerId: cid,
            accountType: 'current',
            name: `${CITIZEN_PROFILES[cid].name} Account`,
            balance: citizenBal,
            status: 'active',
        };
    }

    const baseState: EconomySimulationState = {
        currencyCode: 'NC',
        migratedLegacyCredits: true,
        accounts,
        transactions: [
            {
                txId: 'ltx_init_opening',
                idempotencyKey: 'init:opening_balances',
                category: 'assistance',
                sourceAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
                destinationAccountId: PLAYER_CHECKING_ACCOUNT_ID,
                amount: startingChecking,
                worldMinute: 510,
                day: 1,
                description: 'Opening NovaBank balance migrated cleanly into Nova Credits (NC)',
                entries: [
                    {
                        accountId: SYSTEM_TREASURY_ACCOUNT_ID,
                        direction: 'debit',
                        amount: startingChecking,
                    },
                    {
                        accountId: PLAYER_CHECKING_ACCOUNT_ID,
                        direction: 'credit',
                        amount: startingChecking,
                    },
                ],
            },
        ],
        employers: INITIAL_EMPLOYERS,
        playerContract: buildDefaultPlayerContract(career, rankTitle, employeeId),
        appliedOfferIds: [],
        payrollRecords: [],
        scheduledExpenses: createInitialScheduledExpenses(),
        businesses: {
            shop_victor: {
                businessId: 'shop_victor',
                name: "Victor's Electronics",
                ownerCitizenId: 'victor_hale',
                cashAccountId: 'acct_shop_victor',
                dailyRent: 420,
                dailyWages: 350,
                dailyUtilities: 140,
                revenueTotal: 0,
                expensesTotal: 0,
                lastOperatingDay: 0,
            },
            shop_novamart: {
                businessId: 'shop_novamart',
                name: 'NovaMart',
                cashAccountId: 'acct_shop_novamart',
                dailyRent: 560,
                dailyWages: 480,
                dailyUtilities: 190,
                revenueTotal: 0,
                expensesTotal: 0,
                lastOperatingDay: 0,
            },
        },
        products: createInitialShopProducts(),
        purchases: [],
        economicEvents: createInitialEconomicEvents(),
        citizenProfiles,
        lastAttendanceDay: 1,
        lastReliefGrantDay: 0,
        lastBankruptcyWarningDay: 0,
        eco003DiscrepancyResolved: false,
    };

    return recalculateAllShopPrices(baseState, 1);
}

/**
 * Authoritative step runner invoked whenever the WorldClock advances or recovers from offline/sleep skips.
 */
export function stepEconomySimulation(
    state: EconomySimulationState,
    clock: WorldClockState,
    options: {
        career: CareerId;
        rankTitle: string;
        currentMap: string;
        agents: Record<CitizenId, CitizenAgentState>;
    },
): {
    economy: EconomySimulationState;
    agents: Record<CitizenId, CitizenAgentState>;
    notifications: string[];
} {
    const notifications: string[] = [];
    const worldMinute = getTotalWorldMinutes(clock);

    // 1. Keep Acme contract aligned with player's earned CareerRank title & salary tier
    let nextEconomy = syncContractWithCareerRank(state, options.career, options.rankTitle);

    // 2. Process calendar-based Payroll (bounded catch-up, strict idempotency)
    const payrollRes = processScheduledPayroll(nextEconomy, clock.day, worldMinute);
    nextEconomy = payrollRes.state;
    if (payrollRes.paidCount > 0) {
        notifications.push(
            `Payroll deposited: +${payrollRes.totalPaidNc.toLocaleString()} NC (${nextEconomy.employers[nextEconomy.playerContract.employerId].name})`,
        );
    }

    // 3. Process Scheduled Personal Bills (Rent, Utilities, Internet, Transit, Groceries)
    const billRes = processScheduledPersonalExpenses(nextEconomy, clock.day, worldMinute);
    nextEconomy = billRes.state;
    if (billRes.paidLabels.length > 0) {
        notifications.push(`Scheduled bills settled: ${billRes.paidLabels.join(', ')}`);
    }
    if (billRes.overdueLabels.length > 0 && nextEconomy.lastBankruptcyWarningDay < clock.day) {
        nextEconomy = { ...nextEconomy, lastBankruptcyWarningDay: clock.day };
        notifications.push(
            `Overdue bill alert (${billRes.overdueLabels[0]}): earn NC at work, check CareerHub, or visit NovaBank.`,
        );
    }

    // 4. Employee Shift Attendance Evaluation once per day after 17:00
    const hour24 = Math.floor(clock.minuteOfDay / 60);
    if (hour24 >= 17) {
        const atWork =
            options.currentMap === 'engineering_dept' ||
            options.currentMap === 'security_dept' ||
            options.currentMap === 'forensics_lab';
        const attRes = recordEmployeeShiftEvaluation(
            nextEconomy,
            clock.day,
            atWork,
            !isWeekend(clock) && !clock.isHoliday,
        );
        nextEconomy = attRes.state;
        if (attRes.note) notifications.push(attRes.note);
    }

    // 5. Business Operating Overhead, Walk-in Revenue & Restocking
    nextEconomy = processDailyBusinessOperations(nextEconomy, clock.day, worldMinute);

    // 6. Autonomous AI Citizen Finances via authoritative ledger + periodic citizen shop purchases
    const nextAgents = { ...options.agents };
    for (const cid of CITIZEN_IDS) {
        const agent = nextAgents[cid];
        const prof = nextEconomy.citizenProfiles[cid];
        if (!agent || !prof) continue;

        if (!clock.isHoliday && !isWeekend(clock) && hour24 >= 12) {
            const incRes = executeLedgerTransaction(nextEconomy, {
                idempotencyKey: `citizen_inc:${cid}:day:${clock.day}`,
                category: 'salary',
                sourceAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
                destinationAccountId: prof.checkingAccountId,
                amount: prof.dailyIncome,
                day: clock.day,
                worldMinute,
                description: `${agent.name} income (${prof.incomeSource})`,
                allowTreasuryOverdraft: true,
            });
            if (incRes.applied) nextEconomy = incRes.state;
        }

        if (hour24 >= 18) {
            const acctBal = nextEconomy.accounts[prof.checkingAccountId]?.balance ?? 0;
            const due = Math.min(acctBal, prof.dailyLivingCost);
            if (due > 0) {
                const expRes = executeLedgerTransaction(nextEconomy, {
                    idempotencyKey: `citizen_exp:${cid}:day:${clock.day}`,
                    category: 'utilities',
                    sourceAccountId: prof.checkingAccountId,
                    destinationAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
                    amount: due,
                    day: clock.day,
                    worldMinute,
                    description: `${agent.name} household & savings obligations`,
                });
                if (expRes.applied) nextEconomy = expRes.state;
            }
        }

        // Autonomous afternoon purchase from NovaMart or Victor's when Sofia/Noah/Daniel has plenty of headroom
        if (hour24 >= 14 && hour24 <= 18 && cid !== 'victor_hale') {
            const acctBal = nextEconomy.accounts[prof.checkingAccountId]?.balance ?? 0;
            if (acctBal > 1_200) {
                const preferred = Object.values(nextEconomy.products).find(
                    (p) =>
                        prof.preferredCategories.includes(p.category) &&
                        p.stock > 0 &&
                        p.currentPrice < acctBal - 800,
                );
                if (preferred) {
                    const pRes = executeShopPurchase(nextEconomy, {
                        buyerAccountId: prof.checkingAccountId,
                        productId: preferred.productId,
                        quantity: 1,
                        day: clock.day,
                        worldMinute,
                        idempotencyKey: `citizen_shop:${cid}:day:${clock.day}`,
                    });
                    if (pRes.applied) nextEconomy = pRes.state;
                }
            }
        }

        // Authoritative sync: CitizenAgentState.balance mirrors the authoritative EconomicAccount balance!
        nextAgents[cid] = {
            ...agent,
            balance: nextEconomy.accounts[prof.checkingAccountId]?.balance ?? agent.balance,
            lastPaidDay: clock.day,
            lastExpenseDay: hour24 >= 18 ? clock.day : agent.lastExpenseDay,
        };
    }

    // 7. Recompute bounded shop prices
    nextEconomy = recalculateAllShopPrices(nextEconomy, clock.day);

    return {
        economy: nextEconomy,
        agents: nextAgents,
        notifications,
    };
}

export function getAuthoritativePlayerCreditsNc(state: EconomySimulationState): number {
    return Math.max(0, state.accounts[PLAYER_CHECKING_ACCOUNT_ID]?.balance ?? 0);
}

/**
 * Syncs mission / reward bundle credits strictly through the TransactionLedger so there is one source of truth.
 */
export function recordMissionRewardCredit(
    state: EconomySimulationState,
    params: {
        txId: string;
        amount: number;
        description: string;
        day: number;
        worldMinute: number;
    },
): EconomySimulationState {
    if (params.amount <= 0) return state;
    const res = executeLedgerTransaction(state, {
        idempotencyKey: `reward:${params.txId}`,
        category: 'mission_reward',
        sourceAccountId: SYSTEM_TREASURY_ACCOUNT_ID,
        destinationAccountId: PLAYER_CHECKING_ACCOUNT_ID,
        amount: Math.round(params.amount),
        day: params.day,
        worldMinute: params.worldMinute,
        description: params.description,
        allowTreasuryOverdraft: true,
    });
    return res.state;
}

export function resolveAuthoritativeBalanceOrRepair(
    state: EconomySimulationState,
    legacyCredits: number,
    career: CareerId,
    rankTitle: string,
    employeeId: string,
): EconomySimulationState {
    if (!state || !state.accounts || !state.accounts[PLAYER_CHECKING_ACCOUNT_ID]) {
        return createInitialEconomyState({
            initialCredits: legacyCredits,
            career,
            rankTitle,
            employeeId,
        });
    }
    return state;
}
