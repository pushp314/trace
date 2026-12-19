'use client';

import {
    Compass,
    HelpCircle,
    Keyboard,
    Laptop,
    MessageSquarePlus,
    Save,
    Speech,
    X,
} from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';

interface HelpOnboardingModalProps {
    onClose: () => void;
    onOpenFeedback?: () => void;
}

export function HelpOnboardingModal({ onClose, onOpenFeedback }: HelpOnboardingModalProps) {
    const currentMap = useGameStore((s) => s.currentMap);
    const trackedQuestId = useGameStore((s) => s.trackedQuestId);

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Field Guide & Controls"
            data-testid="help-onboarding-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border-2 border-amber bg-midnight p-5 text-cream shadow-2xl">
                <div className="mb-4 flex items-start justify-between gap-4 border-b border-amber/35 pb-3">
                    <div>
                        <p className="font-mono text-xs tracking-wider text-teal uppercase">
                            TRACE Field Guide • Current Map: {currentMap.replaceAll('_', ' ')}
                        </p>
                        <h2
                            className="mt-1 flex items-center gap-2 text-lg font-bold text-amber"
                            style={{ fontFamily: 'var(--font-pixel)' }}
                        >
                            <HelpCircle className="h-5 w-5" aria-hidden="true" />
                            How to Play & Quick Controls
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close help modal"
                        className="border border-cream/30 bg-slate/70 p-2 text-cream hover:border-amber hover:text-amber"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <section className="border border-teal/35 bg-slate/55 p-3.5">
                        <h3 className="mb-1.5 flex items-center gap-2 text-sm font-bold text-teal">
                            <Keyboard className="h-4 w-4" />
                            Movement & Interaction
                        </h3>
                        <ul className="space-y-1.5 text-sm text-sand">
                            <li>
                                <kbd className="border border-cream/30 bg-midnight px-1.5 py-0.5 font-mono text-xs text-cream">
                                    WASD
                                </kbd>{' '}
                                or{' '}
                                <kbd className="border border-cream/30 bg-midnight px-1.5 py-0.5 font-mono text-xs text-cream">
                                    Arrows
                                </kbd>{' '}
                                — Walk around Nova City & interiors.
                            </li>
                            <li>
                                <kbd className="border border-amber/60 bg-midnight px-1.5 py-0.5 font-mono text-xs font-bold text-amber">
                                    E
                                </kbd>{' '}
                                or{' '}
                                <kbd className="border border-cream/30 bg-midnight px-1.5 py-0.5 font-mono text-xs text-cream">
                                    Enter
                                </kbd>{' '}
                                — Inspect objects, talk to NPCs, enter doors, open PCs.
                            </li>
                            <li>
                                <kbd className="border border-cream/30 bg-midnight px-1.5 py-0.5 font-mono text-xs text-cream">
                                    Esc
                                </kbd>{' '}
                                — Close active window, dialogue, or menu.
                            </li>
                        </ul>
                    </section>

                    <section className="border border-teal/35 bg-slate/55 p-3.5">
                        <h3 className="mb-1.5 flex items-center gap-2 text-sm font-bold text-teal">
                            <Compass className="h-4 w-4" />
                            Finding Your Next Step
                        </h3>
                        <ul className="space-y-1.5 text-sm text-sand">
                            <li>
                                Watch the{' '}
                                <strong className="text-cream">Current Quest tracker</strong> at top
                                left (Active: <code className="text-amber">{trackedQuestId}</code>).
                            </li>
                            <li>
                                Press{' '}
                                <kbd className="border border-cream/30 bg-midnight px-1.5 py-0.5 font-mono text-xs text-cream">
                                    J
                                </kbd>{' '}
                                for Journal,{' '}
                                <kbd className="border border-cream/30 bg-midnight px-1.5 py-0.5 font-mono text-xs text-cream">
                                    I
                                </kbd>{' '}
                                for Inventory,{' '}
                                <kbd className="border border-cream/30 bg-midnight px-1.5 py-0.5 font-mono text-xs text-cream">
                                    C
                                </kbd>{' '}
                                for Profile.
                            </li>
                            <li>
                                Outside in <strong className="text-cream">Nova City</strong>, walk
                                east along Main Street toward the{' '}
                                <strong className="text-amber">Acme Labs</strong> glass entrance.
                            </li>
                        </ul>
                    </section>

                    <section className="border border-teal/35 bg-slate/55 p-3.5">
                        <h3 className="mb-1.5 flex items-center gap-2 text-sm font-bold text-teal">
                            <Laptop className="h-4 w-4" />
                            Using TRACE OS Workstations
                        </h3>
                        <p className="text-sm leading-relaxed text-sand">
                            Approach your <strong className="text-cream">Apartment Laptop</strong>{' '}
                            or your assigned <strong className="text-cream">Acme Labs PC</strong>{' '}
                            and press{' '}
                            <kbd className="border border-amber/60 bg-midnight px-1.5 py-0.5 font-mono text-xs font-bold text-amber">
                                E
                            </kbd>
                            . Open <strong className="text-cream">Work Portal</strong>,{' '}
                            <strong className="text-cream">Code Studio</strong> (Python), or{' '}
                            <strong className="text-cream">Security Center</strong> (Cybersecurity).
                        </p>
                    </section>

                    <section className="border border-teal/35 bg-slate/55 p-3.5">
                        <h3 className="mb-1.5 flex items-center gap-2 text-sm font-bold text-teal">
                            <Save className="h-4 w-4" />
                            Saving, Audio & Fullscreen
                        </h3>
                        <p className="text-sm leading-relaxed text-sand">
                            Progress saves automatically to browser storage (and Cloud Save if
                            signed in). Toggle <strong className="text-cream">Fullscreen</strong> or{' '}
                            <strong className="text-cream">Voice Narration</strong> from the top
                            toolbar or{' '}
                            <span className="inline-flex items-center gap-1 text-amber">
                                <Speech className="h-3.5 w-3.5" /> Settings
                            </span>
                            .
                        </p>
                    </section>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-amber/30 pt-3">
                    {onOpenFeedback ? (
                        <button
                            type="button"
                            onClick={onOpenFeedback}
                            className="flex items-center gap-2 border border-teal/60 bg-teal/15 px-3.5 py-2 text-sm font-semibold text-teal hover:bg-teal/30"
                        >
                            <MessageSquarePlus className="h-4 w-4" />
                            Report a Bug or Send Feedback
                        </button>
                    ) : (
                        <span className="text-xs text-sand/80">
                            Need help? Re-open this guide anytime with the Help (?) button.
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="border-2 border-amber bg-amber/20 px-5 py-2 font-mono text-sm font-bold text-amber hover:bg-amber/35"
                    >
                        Got It — Resume Game
                    </button>
                </div>
            </div>
        </div>
    );
}
