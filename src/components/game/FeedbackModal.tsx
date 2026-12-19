'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, MessageSquarePlus, ShieldAlert, Star, X } from 'lucide-react';
import { emitMvpMetric } from '@/lib/telemetry/mvpMetrics';
import { TRACE_VERSION } from '@/lib/version';
import { useGameStore } from '@/stores/gameStore';

export const FEEDBACK_CATEGORY_OPTIONS = [
    'Gameplay',
    'Story',
    'Graphics and UI',
    'Technical learning',
    'AI citizens',
    'Economy',
    'Performance',
    'Bug',
    'Feature request',
] as const;

interface FeedbackModalProps {
    onClose: () => void;
    defaultCategory?: (typeof FEEDBACK_CATEGORY_OPTIONS)[number];
}

export function FeedbackModal({ onClose, defaultCategory = 'Gameplay' }: FeedbackModalProps) {
    const career = useGameStore((s) => s.career);
    const currentMap = useGameStore((s) => s.currentMap);
    const ollamaStatus = useGameStore((s) => s.ollamaStatus);
    const settings = useGameStore((s) => s.settings);
    const screen = useGameStore((s) => s.screen);

    const [rating, setRating] = useState<number>(5);
    const [category, setCategory] =
        useState<(typeof FEEDBACK_CATEGORY_OPTIONS)[number]>(defaultCategory);
    const [selectedCareer, setSelectedCareer] = useState<
        'python_engineer' | 'cybersecurity_engineer' | 'undecided'
    >(screen === 'playing' ? career : 'undecided');
    const [message, setMessage] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [consentDiagnostics, setConsentDiagnostics] = useState(false);
    const [website, setWebsite] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submittedId, setSubmittedId] = useState<string | null>(null);

    const aiMode = ollamaStatus?.aiMode ?? 'PUBLIC_SIMULATION';
    const viewportLabel =
        typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'unknown';

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);

        const trimmed = message.trim();
        if (trimmed.length < 10) {
            setError('Please write at least 10 characters so we can act on your feedback.');
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch('/api/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    rating,
                    category,
                    career: selectedCareer,
                    message: trimmed,
                    contactEmail: contactEmail.trim(),
                    consentDiagnostics,
                    diagnostics: consentDiagnostics
                        ? {
                              viewport: viewportLabel,
                              currentMap: currentMap || 'menu',
                              aiMode,
                              appVersion: TRACE_VERSION,
                          }
                        : undefined,
                    website,
                }),
            });

            const payload = (await response.json()) as {
                ok?: boolean;
                error?: string | { message?: string };
                submission?: { id: string };
            };

            if (!response.ok || !payload.ok || !payload.submission) {
                const errText =
                    typeof payload.error === 'string'
                        ? payload.error
                        : payload.error?.message || 'Unable to submit feedback right now.';
                setError(errText);
                return;
            }

            setSubmittedId(payload.submission.id);
            emitMvpMetric('feedback_submitted', {
                metricsEnabled: settings.metricsEnabled,
                career: selectedCareer === 'undecided' ? undefined : selectedCareer,
                mapId: currentMap,
            });
        } catch {
            setError('Network error while submitting feedback. Please try again.');
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Send Beta Feedback"
            data-testid="feedback-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
            <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto border-2 border-teal bg-midnight p-5 text-cream shadow-2xl">
                <div className="mb-4 flex items-start justify-between gap-4 border-b border-teal/30 pb-3">
                    <div>
                        <p className="font-mono text-xs tracking-wider text-teal uppercase">
                            TRACE v{TRACE_VERSION} • Public Beta
                        </p>
                        <h2
                            className="mt-1 flex items-center gap-2 text-lg font-bold text-amber"
                            style={{ fontFamily: 'var(--font-pixel)' }}
                        >
                            <MessageSquarePlus className="h-5 w-5" aria-hidden="true" />
                            Send Beta Feedback
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close feedback modal"
                        className="border border-cream/30 bg-slate/70 p-2 text-cream hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {submittedId ? (
                    <div
                        data-testid="feedback-success"
                        className="space-y-4 border border-grass/60 bg-slate/60 p-5 text-cream"
                    >
                        <div className="flex items-center gap-3 text-grass">
                            <CheckCircle2 className="h-6 w-6 shrink-0" />
                            <div>
                                <h3 className="text-base font-bold">
                                    Thank you — your beta report is logged!
                                </h3>
                                <p className="font-mono text-xs text-sand/85">
                                    Reference ID: {submittedId}
                                </p>
                            </div>
                        </div>
                        <p className="text-sm leading-relaxed text-sand">
                            Every bug report, story note, and UX suggestion helps stabilize TRACE
                            before Act II development begins.
                        </p>
                        <div className="flex justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="border-2 border-teal bg-teal/20 px-4 py-2 font-mono text-sm font-bold text-cream hover:bg-teal/35"
                            >
                                Return to TRACE
                            </button>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Honeypot anti-spam field */}
                        <div className="sr-only" aria-hidden="true">
                            <label htmlFor="feedback-website">Leave blank</label>
                            <input
                                id="feedback-website"
                                name="website"
                                type="text"
                                tabIndex={-1}
                                autoComplete="off"
                                value={website}
                                onChange={(e) => setWebsite(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="mb-1.5 block text-sm font-semibold text-cream">
                                Overall Experience Rating
                            </label>
                            <div
                                className="flex flex-wrap gap-2"
                                role="radiogroup"
                                aria-label="Rating"
                            >
                                {[1, 2, 3, 4, 5].map((score) => (
                                    <button
                                        key={score}
                                        type="button"
                                        data-testid={`feedback-rating-${score}`}
                                        aria-pressed={rating === score}
                                        onClick={() => setRating(score)}
                                        className={`flex items-center gap-1.5 border px-3 py-1.5 font-mono text-sm transition ${
                                            rating === score
                                                ? 'border-amber bg-amber/25 font-bold text-amber'
                                                : 'border-cream/25 bg-slate/60 text-sand hover:border-teal'
                                        }`}
                                    >
                                        <Star
                                            className={`h-3.5 w-3.5 ${rating >= score ? 'fill-amber text-amber' : 'text-sand/60'}`}
                                        />
                                        <span>{score}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="feedback-category"
                                    className="mb-1 block text-sm font-semibold text-cream"
                                >
                                    Category
                                </label>
                                <select
                                    id="feedback-category"
                                    data-testid="feedback-category"
                                    value={category}
                                    onChange={(e) =>
                                        setCategory(
                                            e.target
                                                .value as (typeof FEEDBACK_CATEGORY_OPTIONS)[number],
                                        )
                                    }
                                    className="w-full border border-cream/30 bg-slate px-3 py-2 text-sm text-cream focus:border-teal focus:outline-none"
                                >
                                    {FEEDBACK_CATEGORY_OPTIONS.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="feedback-career"
                                    className="mb-1 block text-sm font-semibold text-cream"
                                >
                                    Career Track
                                </label>
                                <select
                                    id="feedback-career"
                                    data-testid="feedback-career"
                                    value={selectedCareer}
                                    onChange={(e) =>
                                        setSelectedCareer(
                                            e.target.value as
                                                | 'python_engineer'
                                                | 'cybersecurity_engineer'
                                                | 'undecided',
                                        )
                                    }
                                    className="w-full border border-cream/30 bg-slate px-3 py-2 text-sm text-cream focus:border-teal focus:outline-none"
                                >
                                    <option value="python_engineer">Python Engineer</option>
                                    <option value="cybersecurity_engineer">
                                        Cybersecurity Engineer
                                    </option>
                                    <option value="undecided">Menu / Not selected yet</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="feedback-message"
                                className="mb-1 block text-sm font-semibold text-cream"
                            >
                                What worked well or needs fixing?
                            </label>
                            <textarea
                                id="feedback-message"
                                data-testid="feedback-message"
                                required
                                rows={4}
                                maxLength={2000}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Describe what happened, what felt confusing or awesome, or steps to reproduce a bug..."
                                className="w-full border border-cream/30 bg-slate px-3 py-2 text-sm leading-relaxed text-cream placeholder:text-sand/55 focus:border-teal focus:outline-none"
                            />
                            <p className="mt-1 text-right font-mono text-xs text-sand/75">
                                {message.trim().length} / 2000 chars
                            </p>
                        </div>

                        <div>
                            <label
                                htmlFor="feedback-email"
                                className="mb-1 block text-sm font-semibold text-cream"
                            >
                                Contact Email{' '}
                                <span className="font-normal text-sand/75">(optional)</span>
                            </label>
                            <input
                                id="feedback-email"
                                data-testid="feedback-email"
                                type="email"
                                maxLength={120}
                                value={contactEmail}
                                onChange={(e) => setContactEmail(e.target.value)}
                                placeholder="player@example.com (only if you want a follow-up)"
                                className="w-full border border-cream/30 bg-slate px-3 py-2 text-sm text-cream placeholder:text-sand/55 focus:border-teal focus:outline-none"
                            />
                        </div>

                        <label className="flex cursor-pointer items-start gap-2.5 border border-teal/30 bg-slate/40 p-3 text-sm">
                            <input
                                type="checkbox"
                                data-testid="feedback-diagnostics-checkbox"
                                checked={consentDiagnostics}
                                onChange={(e) => setConsentDiagnostics(e.target.checked)}
                                className="mt-1 h-4 w-4 accent-teal"
                            />
                            <span className="text-sand">
                                <strong className="text-cream">
                                    Include non-personal diagnostics snapshot
                                </strong>
                                <span className="mt-0.5 block font-mono text-xs text-sand/80">
                                    Sends only: appVersion={TRACE_VERSION}, map=
                                    {currentMap || 'menu'}, viewport={viewportLabel}, aiMode=
                                    {aiMode}. Never includes your code, saves, or chats.
                                </span>
                            </span>
                        </label>

                        {error && (
                            <div
                                role="alert"
                                className="flex items-center gap-2 border border-red-400/70 bg-red-950/60 px-3 py-2 text-sm text-red-100"
                            >
                                <ShieldAlert className="h-4 w-4 shrink-0 text-red-300" />
                                <span>{error}</span>
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-teal/25 pt-3">
                            <Link
                                href="/privacy"
                                target="_blank"
                                className="text-xs text-teal underline hover:text-amber"
                            >
                                Privacy & Telemetry Notice
                            </Link>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="border border-cream/35 bg-slate px-4 py-2 text-sm font-medium text-cream hover:border-cream"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    data-testid="feedback-submit-btn"
                                    disabled={submitting}
                                    className="border-2 border-teal bg-teal/25 px-4 py-2 font-mono text-sm font-bold text-cream hover:bg-teal/40 disabled:opacity-50"
                                >
                                    {submitting ? 'Sending...' : 'Submit Feedback'}
                                </button>
                            </div>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
