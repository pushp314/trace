'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
    ArrowLeft,
    Download,
    Filter,
    MessageSquare,
    RefreshCw,
    Save,
    TrendingUp,
} from 'lucide-react';
import { FEEDBACK_CATEGORY_OPTIONS } from '@/components/game/FeedbackModal';

interface FeedbackRow {
    id: string;
    createdAt: string;
    rating: number;
    category: string;
    message: string;
    career: string | null;
    isGuest: boolean;
    contactEmail: string | null;
    appVersion: string;
    status: string;
    severity: string;
    adminNotes: string | null;
}

interface AdminFeedbackResponse {
    ok: boolean;
    summary: {
        totalSubmissions: number;
        averageRating: number;
        categoryDistribution: Record<string, number>;
    };
    items: FeedbackRow[];
    metrics: Record<string, number>;
}

const STATUS_OPTIONS = ['new', 'under_review', 'planned', 'fixed', 'closed'] as const;
const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'] as const;

export function AdminFeedbackDashboard({ adminEmail }: { adminEmail: string }) {
    const [data, setData] = useState<AdminFeedbackResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [savingId, setSavingId] = useState<string | null>(null);
    const [draftEdits, setDraftEdits] = useState<
        Record<string, { status: string; severity: string; adminNotes: string }>
    >({});

    const loadFeedback = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            if (categoryFilter !== 'all') params.set('category', categoryFilter);
            if (statusFilter !== 'all') params.set('status', statusFilter);
            if (searchQuery.trim()) params.set('search', searchQuery.trim());
            const response = await fetch(`/api/admin/feedback?${params.toString()}`, {
                cache: 'no-store',
            });
            const json = (await response.json()) as AdminFeedbackResponse & { error?: string };
            if (!response.ok || !json.ok) {
                setError(json.error || 'Failed to load feedback inbox.');
                return;
            }
            setData(json);
            setDraftEdits((prev) => {
                const next = { ...prev };
                for (const item of json.items) {
                    next[item.id] = next[item.id] ?? {
                        status: item.status,
                        severity: item.severity,
                        adminNotes: item.adminNotes ?? '',
                    };
                }
                return next;
            });
        } catch {
            setError('Network error loading feedback records.');
        } finally {
            setLoading(false);
        }
    }, [categoryFilter, statusFilter, searchQuery]);

    useEffect(() => {
        void loadFeedback();
    }, [loadFeedback]);

    async function handleSaveTriage(id: string) {
        const draft = draftEdits[id];
        if (!draft) return;
        setSavingId(id);
        setError(null);
        try {
            const response = await fetch('/api/admin/feedback', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id,
                    status: draft.status,
                    severity: draft.severity,
                    adminNotes: draft.adminNotes,
                }),
            });
            const payload = (await response.json()) as { ok?: boolean; error?: string };
            if (!response.ok || !payload.ok) {
                setError(payload.error || 'Could not update triage record.');
                return;
            }
            await loadFeedback();
        } catch {
            setError('Network error updating triage record.');
        } finally {
            setSavingId(null);
        }
    }

    return (
        <main className="h-screen w-screen overflow-y-auto bg-midnight px-4 py-6 text-cream sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl space-y-6 pb-12">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-teal/35 pb-4">
                    <div>
                        <p className="font-mono text-xs text-teal uppercase">
                            TRACE Operations • Signed in as {adminEmail}
                        </p>
                        <h1
                            className="mt-1 text-lg font-bold text-amber sm:text-xl"
                            style={{ fontFamily: 'var(--font-pixel)' }}
                        >
                            Beta Feedback & Funnel Triage
                        </h1>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <a
                            href="/api/admin/feedback?format=csv"
                            data-testid="admin-export-csv"
                            className="inline-flex items-center gap-2 border border-teal bg-teal/20 px-3 py-2 font-mono text-xs font-bold text-cream hover:bg-teal/35"
                        >
                            <Download className="h-4 w-4" />
                            Export CSV
                        </a>
                        <button
                            type="button"
                            onClick={() => void loadFeedback()}
                            className="inline-flex items-center gap-2 border border-cream/30 bg-slate px-3 py-2 font-mono text-xs text-cream hover:border-teal"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Refresh
                        </button>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-2 border border-cream/30 bg-slate px-3 py-2 font-mono text-xs text-cream hover:border-amber"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Game
                        </Link>
                    </div>
                </header>

                {error && (
                    <div className="border border-red-400/70 bg-red-950/60 px-4 py-3 text-sm text-red-100">
                        {error}
                    </div>
                )}

                {data && (
                    <>
                        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div className="border border-teal/35 bg-slate/65 p-4">
                                <p className="font-mono text-xs text-sand/80 uppercase">
                                    Total Feedback Reports
                                </p>
                                <p className="mt-1 text-3xl font-bold text-amber">
                                    {data.summary.totalSubmissions}
                                </p>
                                <p className="mt-1 font-mono text-xs text-teal">
                                    Average rating: {data.summary.averageRating} / 5.0
                                </p>
                            </div>

                            <div className="border border-teal/35 bg-slate/65 p-4">
                                <p className="mb-2 flex items-center gap-1.5 font-mono text-xs text-sand/80 uppercase">
                                    <MessageSquare className="h-3.5 w-3.5 text-teal" />
                                    Top Categories
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {Object.entries(data.summary.categoryDistribution).length ===
                                    0 ? (
                                        <span className="text-xs text-sand/70">
                                            No categories yet.
                                        </span>
                                    ) : (
                                        Object.entries(data.summary.categoryDistribution).map(
                                            ([cat, count]) => (
                                                <span
                                                    key={cat}
                                                    className="border border-cream/25 bg-midnight px-2 py-0.5 font-mono text-xs text-cream"
                                                >
                                                    {cat}: {count}
                                                </span>
                                            ),
                                        )
                                    )}
                                </div>
                            </div>

                            <div className="border border-teal/35 bg-slate/65 p-4">
                                <p className="mb-2 flex items-center gap-1.5 font-mono text-xs text-sand/80 uppercase">
                                    <TrendingUp className="h-3.5 w-3.5 text-amber" />
                                    Beta Funnel Metrics
                                </p>
                                <div className="grid grid-cols-2 gap-1 font-mono text-xs">
                                    <span>Started: {data.metrics.game_started ?? 0}</span>
                                    <span>Career: {data.metrics.career_selected ?? 0}</span>
                                    <span>
                                        1st Mission: {data.metrics.first_mission_completed ?? 0}
                                    </span>
                                    <span>Completed: {data.metrics.campaign_completed ?? 0}</span>
                                </div>
                            </div>
                        </section>

                        <section className="flex flex-wrap items-center gap-3 border border-cream/20 bg-slate/50 p-3">
                            <Filter className="h-4 w-4 text-teal" />
                            <select
                                aria-label="Filter category"
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                className="border border-cream/25 bg-midnight px-2.5 py-1.5 text-xs text-cream"
                            >
                                <option value="all">All Categories</option>
                                {FEEDBACK_CATEGORY_OPTIONS.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Filter status"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="border border-cream/25 bg-midnight px-2.5 py-1.5 text-xs text-cream"
                            >
                                <option value="all">All Statuses</option>
                                {STATUS_OPTIONS.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>

                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search feedback text..."
                                className="min-w-[220px] flex-1 border border-cream/25 bg-midnight px-3 py-1.5 text-xs text-cream placeholder:text-sand/55"
                            />
                        </section>

                        <section className="space-y-3">
                            {loading && data.items.length === 0 ? (
                                <p className="text-sm text-sand">Loading reports...</p>
                            ) : data.items.length === 0 ? (
                                <div className="border border-cream/20 bg-slate/40 p-6 text-center text-sm text-sand">
                                    No feedback items match the current filter.
                                </div>
                            ) : (
                                data.items.map((item) => {
                                    const draft = draftEdits[item.id] ?? {
                                        status: item.status,
                                        severity: item.severity,
                                        adminNotes: item.adminNotes ?? '',
                                    };
                                    return (
                                        <article
                                            key={item.id}
                                            data-testid={`admin-feedback-row-${item.id}`}
                                            className="space-y-3 border border-teal/30 bg-slate/60 p-4"
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/15 pb-2">
                                                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                                                    <span className="border border-amber/60 bg-amber/20 px-2 py-0.5 font-bold text-amber">
                                                        {item.rating}/5 ★
                                                    </span>
                                                    <span className="border border-teal/50 bg-teal/15 px-2 py-0.5 text-teal">
                                                        {item.category}
                                                    </span>
                                                    <span className="text-sand/85">
                                                        {item.career ?? 'unspecified'} •{' '}
                                                        {item.isGuest ? 'Guest' : 'Account'} • v
                                                        {item.appVersion}
                                                    </span>
                                                </div>
                                                <span className="font-mono text-xs text-sand/70">
                                                    {new Date(item.createdAt).toLocaleString()}
                                                </span>
                                            </div>

                                            <p className="text-sm leading-relaxed text-cream">
                                                {item.message}
                                            </p>

                                            {item.contactEmail && (
                                                <p className="font-mono text-xs text-teal">
                                                    Contact: {item.contactEmail}
                                                </p>
                                            )}

                                            <div className="grid grid-cols-1 gap-2 border-t border-cream/15 pt-3 sm:grid-cols-4">
                                                <select
                                                    aria-label={`Status for ${item.id}`}
                                                    value={draft.status}
                                                    onChange={(e) =>
                                                        setDraftEdits((prev) => ({
                                                            ...prev,
                                                            [item.id]: {
                                                                ...draft,
                                                                status: e.target.value,
                                                            },
                                                        }))
                                                    }
                                                    className="border border-cream/25 bg-midnight px-2 py-1.5 font-mono text-xs text-cream"
                                                >
                                                    {STATUS_OPTIONS.map((s) => (
                                                        <option key={s} value={s}>
                                                            status: {s}
                                                        </option>
                                                    ))}
                                                </select>

                                                <select
                                                    aria-label={`Severity for ${item.id}`}
                                                    value={draft.severity}
                                                    onChange={(e) =>
                                                        setDraftEdits((prev) => ({
                                                            ...prev,
                                                            [item.id]: {
                                                                ...draft,
                                                                severity: e.target.value,
                                                            },
                                                        }))
                                                    }
                                                    className="border border-cream/25 bg-midnight px-2 py-1.5 font-mono text-xs text-cream"
                                                >
                                                    {SEVERITY_OPTIONS.map((s) => (
                                                        <option key={s} value={s}>
                                                            severity: {s}
                                                        </option>
                                                    ))}
                                                </select>

                                                <input
                                                    type="text"
                                                    aria-label={`Admin notes for ${item.id}`}
                                                    value={draft.adminNotes}
                                                    onChange={(e) =>
                                                        setDraftEdits((prev) => ({
                                                            ...prev,
                                                            [item.id]: {
                                                                ...draft,
                                                                adminNotes: e.target.value,
                                                            },
                                                        }))
                                                    }
                                                    placeholder="Maintainer notes..."
                                                    className="border border-cream/25 bg-midnight px-2.5 py-1.5 text-xs text-cream placeholder:text-sand/50"
                                                />

                                                <button
                                                    type="button"
                                                    disabled={savingId === item.id}
                                                    onClick={() => void handleSaveTriage(item.id)}
                                                    className="inline-flex items-center justify-center gap-1.5 border border-amber bg-amber/20 px-3 py-1.5 font-mono text-xs font-bold text-amber hover:bg-amber/35 disabled:opacity-50"
                                                >
                                                    <Save className="h-3.5 w-3.5" />
                                                    {savingId === item.id
                                                        ? 'Saving...'
                                                        : 'Save Triage'}
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })
                            )}
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}
