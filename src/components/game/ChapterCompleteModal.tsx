'use client';

import {
    ArrowRight,
    FileSearch,
    LockKeyhole,
    MessageSquarePlus,
    Shield,
    Sparkles,
    Terminal,
    Volume2,
    X,
} from 'lucide-react';
import { CAREERS } from '@/content/careers';
import { speakNarration, stopSpeechNarration } from '@/lib/audio/voice';
import { TRACE_FULL_VERSION_LABEL } from '@/lib/version';
import { useGameStore } from '@/stores/gameStore';

export function ChapterCompleteModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const closeOverlay = useGameStore((s) => s.closeOverlay);
    const setOverlay = useGameStore((s) => s.setOverlay);
    const playerName = useGameStore((s) => s.playerName);
    const career = useGameStore((s) => s.career);
    const rank = useGameStore((s) => s.rank);
    const level = useGameStore((s) => s.level);
    const collectedEvidence = useGameStore((s) => s.collectedEvidence);
    const submittedMissions = useGameStore((s) => s.submittedMissions);
    const softwareTools = useGameStore((s) => s.softwareTools);

    if (activeOverlay !== 'chapter_complete') return null;

    const isPython = career === 'python_engineer';
    const careerDef = CAREERS[career];

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Project MIRROR Alpha Campaign Debrief"
            data-testid="chapter-complete-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#081015]/90 p-4 backdrop-blur-sm"
        >
            <div className="flex max-h-[90vh] w-full max-w-2xl flex-col border-2 border-amber bg-[#1A2C37] text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                <div className="flex items-center justify-between border-b border-amber/40 bg-[#0F1B23] px-5 py-4">
                    <div className="flex items-center gap-2.5">
                        <LockKeyhole className="h-5 w-5 text-amber" />
                        <div>
                            <div className="font-mono text-[10px] tracking-widest text-teal uppercase">
                                {TRACE_FULL_VERSION_LABEL} • Act 1 Conclusion
                            </div>
                            <h2 className="font-pixel text-xs text-amber sm:text-sm">
                                TRANSMISSION FROM N — BUILDING B CONVERGENCE
                            </h2>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={closeOverlay}
                        aria-label="Close alpha debrief"
                        className="border border-cream/30 bg-midnight p-1.5 text-cream hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 text-sm leading-relaxed">
                    <div className="border border-teal/55 bg-[#0F1B23] p-4 font-mono">
                        <div className="mb-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber">
                                <Sparkles className="h-3.5 w-3.5" />
                                DECRYPTED RELAY // CASE FILE MIRROR-2029
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    speakNarration(
                                        `Encrypted message from N. You have seen it now. Every lead points back to April 17, 2029. ${
                                            isPython
                                                ? 'Engineering pipelines still carry MIRROR-SYNC scripts and cohort badge E-0412.'
                                                : 'Security telemetry uncovered MIRROR-WATCH, bypassed invoice ACLs, and the live ARCHIVE-MIRR-02 host.'
                                        } Someone known internally only as The Archivist is already erasing the next ledger. Stay sharp.`,
                                        { speaker: 'N', manual: true },
                                    )
                                }
                                className="flex items-center gap-1 border border-teal/60 bg-[#192D38] px-2.5 py-1 font-sans text-xs font-semibold text-teal transition hover:border-amber hover:text-amber"
                            >
                                <Volume2 className="h-3.5 w-3.5" />
                                <span>Read Aloud</span>
                            </button>
                        </div>
                        <p className="text-cream">
                            “You’ve seen it now. Every lead points back to April 17, 2029—three
                            years before Operations claims the Building B archive was retired.
                        </p>
                        <p className="mt-2.5 text-sand">
                            {isPython
                                ? 'Engineering pipelines still carry MIRROR-SYNC scripts and cohort badge E-0412—matching off-hours SOC tags (MIRROR-WATCH) and a forgotten routing rule inside Building B’s DMZ.'
                                : 'Security telemetry uncovered MIRROR-WATCH, bypassed invoice ACLs (MIRR-ACL-BYPASS), and the live ARCHIVE-MIRR-02 host—still answering requests from cohort E-0412 inside Engineering.'}
                        </p>
                        <p className="mt-2.5 text-teal">
                            Whoever signed the Archival override holds keys to both divisions. Keep
                            collecting every clue—someone known internally only as The Archivist is
                            already erasing the next ledger. Stay sharp. — N”
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="border border-cream/15 bg-midnight/75 p-3">
                            <div className="font-mono text-[10px] text-sand/75">AGENT</div>
                            <div className="mt-1 font-pixel text-[11px] text-cream">
                                {playerName}
                            </div>
                        </div>
                        <div className="border border-cream/15 bg-midnight/75 p-3">
                            <div className="font-mono text-[10px] text-sand/75">DIVISION</div>
                            <div className="mt-1 flex items-center gap-1 font-mono text-[11px] text-teal">
                                {isPython ? (
                                    <Terminal className="h-3.5 w-3.5" />
                                ) : (
                                    <Shield className="h-3.5 w-3.5" />
                                )}
                                {careerDef.title}
                            </div>
                        </div>
                        <div className="border border-cream/15 bg-midnight/75 p-3">
                            <div className="font-mono text-[10px] text-sand/75">RANK / LEVEL</div>
                            <div className="mt-1 font-mono text-[11px] text-amber">
                                Lv. {level} • {rank}
                            </div>
                        </div>
                        <div className="border border-cream/15 bg-midnight/75 p-3">
                            <div className="font-mono text-[10px] text-sand/75">RECORDS</div>
                            <div className="mt-1 flex items-center gap-1 font-mono text-[11px] text-grass">
                                <FileSearch className="h-3.5 w-3.5" />
                                {collectedEvidence.length} Clues •{' '}
                                {Object.keys(softwareTools).length} Tools
                            </div>
                        </div>
                    </div>

                    <div className="border border-cream/15 bg-midnight/60 p-3 font-mono text-[11px] text-sand">
                        Completed Beta Assignments:{' '}
                        <span className="text-cream">
                            {submittedMissions.map((m) => m.toUpperCase()).join(', ') ||
                                'Opening Arc'}
                        </span>
                        . Speak with Marcus Vale in Reception or explore Nova City while Act II (
                        <em>Building B &amp; The Archivist</em>) is prepared for post-beta release.
                    </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 border-t border-cream/20 bg-[#0F1B23] px-5 py-3.5">
                    <button
                        type="button"
                        data-testid="chapter-complete-feedback-btn"
                        onClick={() => {
                            stopSpeechNarration();
                            setOverlay('feedback');
                        }}
                        className="flex items-center gap-1.5 border border-teal/70 bg-teal/15 px-4 py-2 font-sans text-xs font-bold text-teal transition hover:bg-teal hover:text-midnight"
                    >
                        <MessageSquarePlus className="h-3.5 w-3.5" />
                        Send Beta Feedback
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            stopSpeechNarration();
                            setOverlay('evidence');
                        }}
                        className="border border-amber/70 bg-amber/15 px-4 py-2 font-sans text-xs font-bold text-amber transition hover:bg-amber hover:text-midnight"
                    >
                        Evidence Board
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            stopSpeechNarration();
                            setOverlay('journal');
                        }}
                        className="border border-cream/35 bg-[#192D38] px-4 py-2 font-sans text-xs font-semibold text-cream transition hover:border-teal hover:text-teal"
                    >
                        World Map &amp; Journal
                    </button>
                    <button
                        type="button"
                        data-testid="chapter-complete-continue-btn"
                        onClick={() => {
                            stopSpeechNarration();
                            closeOverlay();
                        }}
                        className="flex items-center gap-2 border-2 border-teal bg-teal px-5 py-2 font-sans text-xs font-extrabold text-midnight transition hover:border-amber hover:bg-amber"
                    >
                        Continue Exploring Nova City
                        <ArrowRight className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
