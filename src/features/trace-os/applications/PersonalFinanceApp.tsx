'use client';

import { useEffect } from 'react';
import { Briefcase, Coins, Target, TrendingUp, Users } from 'lucide-react';
import { summarizePlayerCashflow } from '@/features/economy/BankingService';
import { CITIZEN_IDS } from '@/features/living-world/citizensCatalog';
import { useGameStore } from '@/stores/gameStore';

export function PersonalFinanceApp() {
    const economy = useGameStore((s) => s.economy);
    const livingWorld = useGameStore((s) => s.livingWorld);
    const completeObjective = useGameStore((s) => s.completeObjective);

    useEffect(() => {
        completeObjective('eco004_review_finance');
    }, [completeObjective]);

    const cashflow = summarizePlayerCashflow(economy);
    const contract = economy.playerContract;
    const employer = economy.employers[contract.employerId];
    const bills = Object.values(economy.scheduledExpenses);
    const recentTx = economy.transactions.filter(
        (t) =>
            t.sourceAccountId.startsWith('acct_player_') ||
            t.destinationAccountId.startsWith('acct_player_'),
    );

    return (
        <div
            data-testid="trace-os-finance"
            className="flex h-full flex-col gap-3 overflow-y-auto bg-[#0D1A22] p-4 font-sans text-cream"
        >
            <div className="flex items-center justify-between border-b border-teal/30 pb-3">
                <div className="flex items-center gap-2.5">
                    <Coins className="h-5 w-5 text-amber" />
                    <div>
                        <h3 className="font-pixel text-xs text-amber">
                            PERSONAL FINANCE &amp; HOUSEHOLD BUDGET
                        </h3>
                        <p className="text-xs text-sand">
                            Authoritative Nova Credits (NC) Overview
                        </p>
                    </div>
                </div>
                <span className="border border-amber/40 bg-[#132530] px-2.5 py-1 font-mono text-xs text-amber">
                    Net Worth: {cashflow.totalNetWorth.toLocaleString()} NC
                </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                <div className="border border-cream/20 bg-[#132530] p-2.5">
                    <div className="text-[10px] text-sand uppercase">Current Account</div>
                    <div className="mt-1 font-mono text-base font-bold text-cream">
                        {cashflow.checkingBalance.toLocaleString()} NC
                    </div>
                </div>
                <div className="border border-cream/20 bg-[#132530] p-2.5">
                    <div className="text-[10px] text-sand uppercase">Savings Reserve</div>
                    <div className="mt-1 font-mono text-base font-bold text-amber">
                        {cashflow.savingsBalance.toLocaleString()} NC
                    </div>
                </div>
                <div className="border border-cream/20 bg-[#132530] p-2.5">
                    <div className="text-[10px] text-sand uppercase">Monthly Salary Rate</div>
                    <div className="mt-1 font-mono text-base font-bold text-teal">
                        {contract.status === 'resigned'
                            ? '0 NC'
                            : `${contract.monthlySalary.toLocaleString()} NC`}
                    </div>
                </div>
                <div className="border border-cream/20 bg-[#132530] p-2.5">
                    <div className="text-[10px] text-sand uppercase">Upcoming Bills</div>
                    <div className="mt-1 font-mono text-base font-bold text-cream">
                        {cashflow.upcomingBillsTotal.toLocaleString()} NC
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="border border-cream/20 bg-[#132530] p-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-teal uppercase">
                        <Briefcase className="h-4 w-4" />
                        <span>Active Employment &amp; Schedule</span>
                    </div>
                    <div className="space-y-1 text-xs">
                        <div className="font-semibold text-cream">
                            {contract.jobTitle} — {employer.name}
                        </div>
                        <div className="text-sand">
                            Department: {contract.department} ({contract.status.toUpperCase()})
                        </div>
                        <div className="text-sand">Schedule: {contract.scheduleLabel}</div>
                        <div className="font-mono text-[11px] text-amber">
                            Next Payday: Day {contract.nextPaydayDay} • Perf:{' '}
                            {contract.performanceScore}% • Leave Left: {contract.leaveRemaining}d
                        </div>
                    </div>
                </div>

                <div className="border border-cream/20 bg-[#132530] p-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber uppercase">
                        <Target className="h-4 w-4" />
                        <span>Household Reserve Goal</span>
                    </div>
                    <div className="text-xs text-sand">
                        Target: Build 5,000 NC Savings Buffer &amp; purchase dual-monitor setup
                        (ECO-002)
                    </div>
                    <div className="mt-2 h-2.5 w-full overflow-hidden border border-cream/25 bg-[#0A131A]">
                        <div
                            className="h-full bg-teal"
                            style={{
                                width: `${Math.min(100, Math.round((cashflow.savingsBalance / 5000) * 100))}%`,
                            }}
                        />
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-teal">
                        {cashflow.savingsBalance.toLocaleString()} / 5,000 NC saved
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="border border-cream/20 bg-[#132530] p-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-cream uppercase">
                        <TrendingUp className="h-4 w-4 text-amber" />
                        <span>Scheduled Bills &amp; Recent Ledger</span>
                    </div>
                    <div className="space-y-1 text-xs">
                        {bills.map((b) => (
                            <div
                                key={b.expenseId}
                                className="flex justify-between border-b border-cream/10 py-1"
                            >
                                <span className="text-sand">
                                    {b.label} (Day {b.nextDueDay})
                                </span>
                                <span className="font-mono text-cream">
                                    {b.amount.toLocaleString()} NC
                                </span>
                            </div>
                        ))}
                        {recentTx.slice(0, 3).map((tx) => (
                            <div
                                key={tx.txId}
                                className="flex justify-between pt-1 text-[11px] text-teal"
                            >
                                <span className="truncate">{tx.description}</span>
                                <span className="shrink-0 font-mono">
                                    {tx.amount.toLocaleString()} NC
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="border border-cream/20 bg-[#132530] p-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-teal uppercase">
                        <Users className="h-4 w-4" />
                        <span>District 01 Citizen Savings Snapshot</span>
                    </div>
                    <div className="space-y-1.5 text-xs">
                        {CITIZEN_IDS.map((cid) => {
                            const agent = livingWorld.agents[cid];
                            const prof = economy.citizenProfiles[cid];
                            const acctBal =
                                economy.accounts[prof?.checkingAccountId ?? '']?.balance ??
                                agent.balance;
                            return (
                                <div
                                    key={cid}
                                    className="flex items-center justify-between border-b border-cream/10 py-1"
                                >
                                    <div>
                                        <div className="font-medium text-cream">{agent.name}</div>
                                        <div className="text-[10px] text-sand">
                                            Goal: {prof?.savingsGoalLabel}
                                        </div>
                                    </div>
                                    <span className="font-mono text-xs text-amber">
                                        {acctBal.toLocaleString()} NC
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}
