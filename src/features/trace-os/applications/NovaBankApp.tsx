'use client';

import { useMemo, useState } from 'react';
import {
    ArrowRightLeft,
    Building2,
    CheckCircle2,
    LifeBuoy,
    Search,
    ShieldCheck,
} from 'lucide-react';
import {
    filterPlayerTransactions,
    getPlayerAccounts,
    summarizePlayerCashflow,
} from '@/features/economy/BankingService';
import {
    PLAYER_CHECKING_ACCOUNT_ID,
    PLAYER_SAVINGS_ACCOUNT_ID,
} from '@/features/economy/economyCatalog';
import type { LedgerCategory } from '@/features/economy/types';
import { useGameStore } from '@/stores/gameStore';

const CATEGORY_OPTIONS: Array<{ value: LedgerCategory | 'all'; label: string }> = [
    { value: 'all', label: 'All Categories' },
    { value: 'salary', label: 'Salary' },
    { value: 'purchase', label: 'Purchases' },
    { value: 'rent', label: 'Rent' },
    { value: 'utilities', label: 'Utilities' },
    { value: 'transfer', label: 'Transfers' },
    { value: 'mission_reward', label: 'Mission Rewards' },
    { value: 'assistance', label: 'Civic Assistance' },
];

export function NovaBankApp() {
    const economy = useGameStore((s) => s.economy);
    const livingWorld = useGameStore((s) => s.livingWorld);
    const transferBankFunds = useGameStore((s) => s.transferBankFunds);
    const payBillNow = useGameStore((s) => s.payBillNow);
    const claimReliefAssistance = useGameStore((s) => s.claimReliefAssistance);

    const [direction, setDirection] = useState<'to_savings' | 'to_checking'>('to_savings');
    const [amountText, setAmountText] = useState('100');
    const [memo, setMemo] = useState('Savings reserve deposit');
    const [feedback, setFeedback] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<LedgerCategory | 'all'>('all');

    const { current, savings } = useMemo(() => getPlayerAccounts(economy), [economy]);
    const summary = useMemo(() => summarizePlayerCashflow(economy), [economy]);
    const transactions = useMemo(
        () =>
            filterPlayerTransactions(economy, {
                category: categoryFilter,
                search,
            }),
        [economy, categoryFilter, search],
    );
    const bills = Object.values(economy.scheduledExpenses);

    const handleTransfer = () => {
        const parsed = Number.parseInt(amountText, 10);
        if (!Number.isFinite(parsed) || parsed <= 0) {
            setFeedback('Enter a positive whole-number Nova Credits (NC) amount.');
            return;
        }
        const fromId =
            direction === 'to_savings' ? PLAYER_CHECKING_ACCOUNT_ID : PLAYER_SAVINGS_ACCOUNT_ID;
        const toId =
            direction === 'to_savings' ? PLAYER_SAVINGS_ACCOUNT_ID : PLAYER_CHECKING_ACCOUNT_ID;
        const res = transferBankFunds(fromId, toId, parsed, memo);
        setFeedback(res.message);
    };

    const lowFundsEligible = summary.totalNetWorth < 200;

    return (
        <div
            data-testid="trace-os-novabank"
            className="flex h-full flex-col gap-3 overflow-y-auto bg-[#0D1A22] p-4 font-sans text-cream"
        >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal/30 pb-3">
                <div className="flex items-center gap-2.5">
                    <Building2 className="h-5 w-5 text-amber" />
                    <div>
                        <h3 className="font-pixel text-xs text-amber">
                            NOVABANK • DISTRICT 01 CLEARINGHOUSE
                        </h3>
                        <p className="text-xs text-sand">
                            Fictional Nova Credits (NC) Ledger • Day {livingWorld.clock.day}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="border border-teal/40 bg-[#132530] px-2.5 py-1 text-teal">
                        Net Worth: {summary.totalNetWorth.toLocaleString()} NC
                    </span>
                </div>
            </div>

            {feedback && (
                <div
                    data-testid="novabank-feedback"
                    className="flex items-center gap-2 border border-amber/60 bg-amber/15 px-3 py-2 text-xs text-amber"
                >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{feedback}</span>
                </div>
            )}

            {/* Account Summary Cards */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <div className="border border-teal/40 bg-[#132530] p-3">
                    <div className="text-[11px] text-sand uppercase">Current Account</div>
                    <div
                        data-testid="novabank-checking-balance"
                        className="mt-1 font-mono text-lg font-bold text-cream"
                    >
                        {(current?.balance ?? 0).toLocaleString()} NC
                    </div>
                    <div className="mt-0.5 text-[11px] text-teal">Available Spendable</div>
                </div>
                <div className="border border-amber/40 bg-[#132530] p-3">
                    <div className="text-[11px] text-sand uppercase">Savings Reserve</div>
                    <div
                        data-testid="novabank-savings-balance"
                        className="mt-1 font-mono text-lg font-bold text-amber"
                    >
                        {(savings?.balance ?? 0).toLocaleString()} NC
                    </div>
                    <div className="mt-0.5 text-[11px] text-sand">Protected Household Buffer</div>
                </div>
                <div className="border border-cream/20 bg-[#132530] p-3">
                    <div className="text-[11px] text-sand uppercase">Ledger Inflow</div>
                    <div className="mt-1 font-mono text-base font-semibold text-grass">
                        +{summary.totalIncome.toLocaleString()} NC
                    </div>
                    <div className="mt-0.5 text-[11px] text-sand">Payroll &amp; Rewards</div>
                </div>
                <div className="border border-cream/20 bg-[#132530] p-3">
                    <div className="text-[11px] text-sand uppercase">Ledger Outflow</div>
                    <div className="mt-1 font-mono text-base font-semibold text-cream">
                        -{summary.totalExpenses.toLocaleString()} NC
                    </div>
                    <div className="mt-0.5 text-[11px] text-sand">Purchases &amp; Bills</div>
                </div>
            </div>

            {/* Transfer & Bills Grid */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <div className="border border-cream/20 bg-[#132530] p-3">
                    <div className="mb-2 flex items-center gap-2 text-xs font-bold text-teal uppercase">
                        <ArrowRightLeft className="h-4 w-4" />
                        <span>Transfer Between Owned Accounts</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                        <button
                            type="button"
                            onClick={() => setDirection('to_savings')}
                            className={`border px-2.5 py-1.5 font-semibold ${
                                direction === 'to_savings'
                                    ? 'border-amber bg-amber text-midnight'
                                    : 'border-cream/25 bg-[#0F1B23] text-cream'
                            }`}
                        >
                            Current → Savings
                        </button>
                        <button
                            type="button"
                            onClick={() => setDirection('to_checking')}
                            className={`border px-2.5 py-1.5 font-semibold ${
                                direction === 'to_checking'
                                    ? 'border-amber bg-amber text-midnight'
                                    : 'border-cream/25 bg-[#0F1B23] text-cream'
                            }`}
                        >
                            Savings → Current
                        </button>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                        <input
                            type="number"
                            min={1}
                            step={1}
                            data-testid="novabank-transfer-amount"
                            value={amountText}
                            onChange={(e) => setAmountText(e.target.value)}
                            className="w-28 border border-cream/30 bg-[#0D1820] px-2.5 py-1.5 font-mono text-xs text-cream focus:border-teal focus:outline-none"
                            placeholder="Amount NC"
                        />
                        <input
                            type="text"
                            value={memo}
                            onChange={(e) => setMemo(e.target.value)}
                            maxLength={80}
                            className="min-w-0 flex-1 border border-cream/30 bg-[#0D1820] px-2.5 py-1.5 text-xs text-cream focus:border-teal focus:outline-none"
                            placeholder="Transfer memo"
                        />
                        <button
                            type="button"
                            data-testid="novabank-transfer-btn"
                            onClick={handleTransfer}
                            className="border border-teal bg-teal px-3 py-1.5 text-xs font-bold text-midnight hover:bg-amber"
                        >
                            Transfer NC
                        </button>
                    </div>
                    {lowFundsEligible && (
                        <div className="mt-3 flex items-center justify-between border border-amber/50 bg-amber/10 px-2.5 py-2 text-xs">
                            <span className="flex items-center gap-1.5 text-amber">
                                <LifeBuoy className="h-4 w-4" />
                                Low funds safety net eligible (+500 NC grant)
                            </span>
                            <button
                                type="button"
                                data-testid="novabank-relief-btn"
                                onClick={() => setFeedback(claimReliefAssistance().message)}
                                className="border border-amber bg-amber px-2.5 py-1 text-[11px] font-bold text-midnight"
                            >
                                Claim 500 NC
                            </button>
                        </div>
                    )}
                </div>

                {/* Upcoming Scheduled Payments */}
                <div className="border border-cream/20 bg-[#132530] p-3">
                    <div className="mb-2 flex items-center justify-between text-xs font-bold text-amber uppercase">
                        <span>Upcoming Scheduled Bills</span>
                        <span className="font-mono text-[11px] text-sand">
                            Total Due: {summary.upcomingBillsTotal.toLocaleString()} NC
                        </span>
                    </div>
                    <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                        {bills.map((bill) => (
                            <div
                                key={bill.expenseId}
                                className="flex items-center justify-between gap-2 border border-cream/15 bg-[#0F1B23] px-2.5 py-1.5 text-xs"
                            >
                                <div>
                                    <div className="font-medium text-cream">{bill.label}</div>
                                    <div className="text-[11px] text-sand">
                                        Due Day {bill.nextDueDay} • Every {bill.cadenceDays}d •{' '}
                                        <span
                                            className={
                                                bill.status === 'overdue'
                                                    ? 'font-bold text-amber'
                                                    : 'text-teal'
                                            }
                                        >
                                            {bill.status.toUpperCase()}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="font-mono text-xs font-semibold text-amber">
                                        {bill.amount.toLocaleString()} NC
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFeedback(payBillNow(bill.expenseId).message)
                                        }
                                        className="border border-teal/60 px-2 py-0.5 text-[11px] text-teal hover:bg-teal hover:text-midnight"
                                    >
                                        Pay Now
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Transaction Ledger */}
            <div className="flex flex-1 flex-col border border-cream/20 bg-[#132530] p-3">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-cream uppercase">
                        <ShieldCheck className="h-4 w-4 text-teal" />
                        <span>Auditable Double-Entry Ledger ({transactions.length})</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-2 left-2 h-3.5 w-3.5 text-sand" />
                            <input
                                type="text"
                                data-testid="novabank-ledger-search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search ledger..."
                                className="border border-cream/30 bg-[#0D1820] py-1 pr-2 pl-7 text-xs text-cream focus:border-teal focus:outline-none"
                            />
                        </div>
                        <select
                            data-testid="novabank-ledger-category"
                            value={categoryFilter}
                            onChange={(e) =>
                                setCategoryFilter(e.target.value as LedgerCategory | 'all')
                            }
                            className="border border-cream/30 bg-[#0D1820] px-2 py-1 text-xs text-cream focus:border-teal focus:outline-none"
                        >
                            {CATEGORY_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div
                    data-testid="novabank-ledger-list"
                    className="max-h-52 space-y-1 overflow-y-auto pr-1"
                >
                    {transactions.length === 0 ? (
                        <div className="py-4 text-center text-xs text-sand">
                            No ledger transactions match this filter.
                        </div>
                    ) : (
                        transactions.map((tx) => {
                            const isInflow =
                                tx.destinationAccountId === PLAYER_CHECKING_ACCOUNT_ID ||
                                (tx.destinationAccountId === PLAYER_SAVINGS_ACCOUNT_ID &&
                                    tx.sourceAccountId !== PLAYER_CHECKING_ACCOUNT_ID);
                            return (
                                <div
                                    key={tx.txId}
                                    className="flex items-center justify-between gap-3 border-b border-cream/10 py-1.5 text-xs"
                                >
                                    <div className="min-w-0">
                                        <div className="truncate font-medium text-cream">
                                            {tx.description}
                                        </div>
                                        <div className="font-mono text-[10px] text-sand">
                                            Day {tx.day} • {tx.category} • {tx.txId}
                                        </div>
                                    </div>
                                    <div
                                        className={`shrink-0 font-mono text-xs font-bold ${
                                            tx.category === 'transfer'
                                                ? 'text-teal'
                                                : isInflow
                                                  ? 'text-grass'
                                                  : 'text-amber'
                                        }`}
                                    >
                                        {tx.category === 'transfer'
                                            ? `${tx.amount.toLocaleString()} NC`
                                            : isInflow
                                              ? `+${tx.amount.toLocaleString()} NC`
                                              : `-${tx.amount.toLocaleString()} NC`}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
