'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
    BookOpen,
    ChevronDown,
    CloudUpload,
    Cpu,
    FolderOpen,
    HelpCircle,
    Landmark,
    Maximize2,
    MessageSquarePlus,
    Minimize2,
    Monitor,
    Play,
    RotateCcw,
    Settings,
    Shield,
    Sparkles,
    Terminal,
    User,
} from 'lucide-react';
import { CAREERS } from '@/content/careers';
import { OPENING_QUEST } from '@/content/quests/openingQuest';
import { AccountProfileModal } from '@/components/game/AccountProfileModal';
import { CreditsModal } from '@/components/game/CreditsModal';
import { FeedbackModal } from '@/components/game/FeedbackModal';
import { HelpOnboardingModal } from '@/components/game/HelpOnboardingModal';
import { PixelSpritePreview } from '@/components/game/PixelSpritePreview';
import { SettingsModal } from '@/components/game/SettingsModal';
import {
    isFullscreenActive,
    isFullscreenSupported,
    toggleDocumentFullscreen,
} from '@/lib/ui/fullscreen';
import { TRACE_FULL_VERSION_LABEL } from '@/lib/version';
import { useGameStore } from '@/stores/gameStore';

const SHOWCASE_SCREENSHOTS = [
    {
        src: '/showcase/nova-city.png',
        title: 'Nova City — District 01',
        caption: 'Explore apartments, parks, NovaBank, NovaMart, citizen homes, and Acme Labs.',
    },
    {
        src: '/showcase/engineering-dept.png',
        title: 'Acme Labs Engineering Dept',
        caption: 'Collaborate with Adrian Cole & Maya Chen at assigned developer workstations.',
    },
    {
        src: '/showcase/code-studio.png',
        title: 'TRACE OS Code Studio',
        caption: 'Write, execute, and verify real Python in an isolated browser Pyodide sandbox.',
    },
    {
        src: '/showcase/security-center.png',
        title: 'TRACE OS Security Center & Evidence Board',
        caption: 'Analyze auth logs, correlate evidence, form deductions, and harden policies.',
    },
    {
        src: '/showcase/ai-citizens.png',
        title: 'Living World Autonomous Citizens',
        caption: 'Five named citizens follow daily routines, memories, and voiced dialogue.',
    },
    {
        src: '/showcase/novabank.png',
        title: 'NovaBank & Persistent Economy',
        caption:
            'Earn salaries, pay recurring rent, transfer Nova Credits (NC), and review ledgers.',
    },
];

export function MainMenuOverlay() {
    const savedPreview = useGameStore((s) => s.savedPreview);
    const authUser = useGameStore((s) => s.authUser);
    const cloudCharacters = useGameStore((s) => s.cloudCharacters);
    const pendingGuestImportPreview = useGameStore((s) => s.pendingGuestImportPreview);

    const goToCharacterSelect = useGameStore((s) => s.goToCharacterSelect);
    const continueSavedGame = useGameStore((s) => s.continueSavedGame);

    const [showSettings, setShowSettings] = useState(false);
    const [showCredits, setShowCredits] = useState(false);
    const [showFeedback, setShowFeedback] = useState(false);
    const [showHelp, setShowHelp] = useState(false);
    const [accountModalTab, setAccountModalTab] = useState<'profile' | 'load' | null>(null);
    const [fullscreen, setFullscreen] = useState(false);

    useEffect(() => {
        setFullscreen(isFullscreenActive());
        const onFs = () => setFullscreen(isFullscreenActive());
        document.addEventListener('fullscreenchange', onFs);
        return () => document.removeEventListener('fullscreenchange', onFs);
    }, []);

    const topCloudChar = cloudCharacters[0] ?? null;
    const hasSave = savedPreview !== null || Boolean(authUser && topCloudChar);

    return (
        <div className="pointer-events-auto fixed inset-0 z-20 overflow-y-auto bg-gradient-to-b from-midnight/70 via-midnight/50 to-midnight/95">
            {/* Hero Title Screen */}
            <section className="flex min-h-screen flex-col items-center justify-between p-5 sm:p-6">
                <div className="flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 text-xs text-sand">
                    <div className="flex items-center gap-2">
                        <span className="border border-teal/40 bg-midnight/85 px-2.5 py-1 font-mono text-[11px] text-teal">
                            NOVA CITY • 2032
                        </span>
                        <span
                            data-testid="menu-beta-badge"
                            className="border border-amber/60 bg-amber/15 px-2.5 py-1 font-mono text-[11px] font-bold text-amber"
                        >
                            PUBLIC BETA MVP
                        </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {authUser && (
                            <span
                                data-testid="menu-auth-badge"
                                className="border border-grass/50 bg-midnight/85 px-2.5 py-1 font-mono text-[11px] text-grass"
                            >
                                Signed in: {authUser.displayName ?? authUser.email}
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={() => setShowHelp(true)}
                            className="flex items-center gap-1 border border-cream/35 bg-[#101C24]/90 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-amber hover:text-amber"
                        >
                            <HelpCircle className="h-3.5 w-3.5" />
                            <span>How to Play</span>
                        </button>
                        <button
                            type="button"
                            data-testid="menu-feedback-btn"
                            onClick={() => setShowFeedback(true)}
                            className="flex items-center gap-1 border border-teal/60 bg-[#101C24]/90 px-2.5 py-1 font-sans text-xs font-semibold text-teal transition hover:bg-teal hover:text-midnight"
                        >
                            <MessageSquarePlus className="h-3.5 w-3.5" />
                            <span>Feedback</span>
                        </button>
                        <Link
                            href="/privacy"
                            className="border border-cream/35 bg-[#101C24]/90 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-teal hover:text-teal"
                        >
                            Privacy
                        </Link>
                        <Link
                            href="/credits"
                            className="border border-cream/35 bg-[#101C24]/90 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-teal hover:text-teal"
                        >
                            Credits
                        </Link>
                        {isFullscreenSupported() && (
                            <button
                                type="button"
                                data-testid="menu-fullscreen-btn"
                                onClick={async () => {
                                    const next = await toggleDocumentFullscreen();
                                    setFullscreen(next);
                                }}
                                className="flex items-center gap-1.5 border border-teal/60 bg-[#101C24]/90 px-3 py-1 font-sans text-xs font-semibold text-teal transition hover:bg-teal hover:text-midnight"
                            >
                                {fullscreen ? (
                                    <>
                                        <Minimize2 className="h-3.5 w-3.5" /> Exit Fullscreen
                                    </>
                                ) : (
                                    <>
                                        <Maximize2 className="h-3.5 w-3.5" /> Fullscreen
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>

                <div className="my-4 flex w-full max-w-md flex-col items-center text-center">
                    {/* Title plaque */}
                    <div className="mb-5 border-2 border-teal bg-midnight/92 px-8 py-5 shadow-[0_0_40px_rgba(23,37,46,0.92)]">
                        <div className="mb-2 font-mono text-[11px] tracking-[0.22em] text-amber uppercase">
                            {TRACE_FULL_VERSION_LABEL} • Nova City
                        </div>
                        <h1 className="font-pixel text-4xl tracking-[0.18em] text-cream sm:text-5xl">
                            TRACE
                        </h1>
                        <p className="mt-3 font-pixel text-[11px] tracking-wider text-teal">
                            The Art of Investigation
                        </p>
                        <p className="mt-3 text-xs italic text-sand/90">
                            Every system leaves a trace. Every person has a secret.
                        </p>
                    </div>

                    <div
                        data-testid="mobile-viewport-advisory"
                        className="mb-3 max-w-xs border border-amber/50 bg-midnight/90 px-3 py-1.5 font-mono text-[10px] text-amber lg:hidden"
                    >
                        Desktop viewport (1280x720+) with keyboard recommended for Phaser movement
                        &amp; Code Studio.
                    </div>

                    {/* Guest migration prompt when signed in with unimported local progress */}
                    {authUser && pendingGuestImportPreview && (
                        <button
                            type="button"
                            data-testid="menu-guest-import-banner"
                            onClick={() => setAccountModalTab('profile')}
                            className="mb-3 flex w-full max-w-xs items-center justify-center gap-2 border border-amber bg-midnight/95 px-3 py-2 font-mono text-[11px] text-amber transition hover:bg-amber hover:text-midnight"
                        >
                            <CloudUpload className="h-3.5 w-3.5 shrink-0" />
                            <span>Import guest save ({pendingGuestImportPreview.playerName})</span>
                        </button>
                    )}

                    {/* Primary Menu buttons */}
                    <div className="flex w-full max-w-xs flex-col gap-2.5">
                        <button
                            type="button"
                            onClick={goToCharacterSelect}
                            className="flex items-center justify-center gap-2.5 border-2 border-teal bg-slate/95 px-5 py-3 font-pixel text-xs text-cream shadow-lg transition hover:bg-teal hover:text-midnight focus:outline-none focus:ring-2 focus:ring-amber"
                        >
                            <Play className="h-4 w-4" />
                            NEW GAME
                        </button>

                        <button
                            type="button"
                            disabled={!hasSave}
                            onClick={() => continueSavedGame()}
                            className={`flex flex-col items-center justify-center border-2 px-5 py-2.5 transition focus:outline-none ${
                                hasSave
                                    ? 'border-amber bg-slate/95 text-cream shadow-lg hover:bg-amber hover:text-midnight focus:ring-2 focus:ring-teal'
                                    : 'cursor-not-allowed border-cream/20 bg-midnight/75 text-cream/35'
                            }`}
                        >
                            <span className="flex items-center gap-2 font-pixel text-xs">
                                <RotateCcw className="h-4 w-4" />
                                CONTINUE
                            </span>
                            {hasSave && (savedPreview || topCloudChar) && (
                                <span className="mt-1 font-mono text-[11px] opacity-85">
                                    {savedPreview ? (
                                        <>
                                            {savedPreview.playerName} • Lv. {savedPreview.level}{' '}
                                            {CAREERS[savedPreview.career].title} (
                                            {
                                                OPENING_QUEST.objectives.filter((o) =>
                                                    savedPreview.completedObjectives.includes(o.id),
                                                ).length
                                            }
                                            /12)
                                        </>
                                    ) : (
                                        <>
                                            {topCloudChar!.displayName} • Lv. {topCloudChar!.level}{' '}
                                            {CAREERS[topCloudChar!.career].title} (Cloud)
                                        </>
                                    )}
                                </span>
                            )}
                        </button>

                        <div className="grid grid-cols-2 gap-2.5">
                            <button
                                type="button"
                                data-testid="menu-load-game-btn"
                                onClick={() => setAccountModalTab('load')}
                                className="flex items-center justify-center gap-1.5 border border-cream/35 bg-midnight/90 px-3 py-2.5 font-pixel text-[10px] text-cream transition hover:border-teal hover:text-teal"
                            >
                                <FolderOpen className="h-3.5 w-3.5" />
                                LOAD GAME
                            </button>
                            <button
                                type="button"
                                data-testid="menu-profile-auth-btn"
                                onClick={() => setAccountModalTab('profile')}
                                className={`flex items-center justify-center gap-1.5 border bg-midnight/90 px-3 py-2.5 font-pixel text-[10px] transition ${
                                    authUser
                                        ? 'border-grass/60 text-grass hover:border-teal hover:text-teal'
                                        : 'border-cream/35 text-cream hover:border-amber hover:text-amber'
                                }`}
                            >
                                <User className="h-3.5 w-3.5" />
                                {authUser ? 'MY PROFILE' : 'SIGN IN'}
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <button
                                type="button"
                                onClick={() => setShowSettings(true)}
                                className="flex items-center justify-center gap-2 border border-cream/35 bg-midnight/90 px-4 py-2.5 font-pixel text-[10px] text-cream transition hover:border-teal hover:text-teal"
                            >
                                <Settings className="h-3.5 w-3.5" />
                                SETTINGS
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowCredits(true)}
                                className="flex items-center justify-center gap-2 border border-cream/35 bg-midnight/90 px-4 py-2.5 font-pixel text-[10px] text-cream transition hover:border-amber hover:text-amber"
                            >
                                <BookOpen className="h-3.5 w-3.5" />
                                CREDITS
                            </button>
                        </div>
                    </div>

                    <a
                        href="#beta-showcase"
                        className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-sand/90 underline decoration-teal/60 underline-offset-4 hover:text-teal"
                    >
                        <span>Explore World Preview, Careers &amp; Screenshots</span>
                        <ChevronDown className="h-3.5 w-3.5" />
                    </a>
                </div>

                <div className="text-center font-mono text-[11px] text-sand/80">
                    Play instantly without registration • WASD/Arrows: Move • E/Enter: Interact • J:
                    Journal • Esc: Pause
                </div>
            </section>

            {/* Below-the-Fold Public Showcase */}
            <section
                id="beta-showcase"
                data-testid="public-landing-showcase"
                className="border-t-2 border-teal/40 bg-midnight/95 px-4 py-12 text-cream sm:px-8"
            >
                <div className="mx-auto max-w-5xl space-y-10">
                    {/* Public Beta Notice */}
                    <div className="border-2 border-amber/60 bg-slate/75 p-5 shadow-lg">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="max-w-2xl space-y-1.5">
                                <p className="font-mono text-xs font-bold tracking-wider text-amber uppercase">
                                    Public Beta Notice • {TRACE_FULL_VERSION_LABEL}
                                </p>
                                <h2 className="text-lg font-bold text-cream">
                                    A Story-Driven Technological Investigation RPG
                                </h2>
                                <p className="text-sm leading-relaxed text-sand">
                                    Begin as a new graduate in Nova City, investigate your missing
                                    brother&apos;s trail inside Acme Labs, write real Python scripts
                                    or investigate deterministic security incidents inside TRACE OS,
                                    and interact with a persistent economy and autonomous citizens.
                                    Act I is playable end-to-end without mandatory sign-up; Act II
                                    is planned for post-beta updates.
                                </p>
                            </div>
                            <div className="flex flex-col gap-2 sm:items-end">
                                <button
                                    type="button"
                                    onClick={goToCharacterSelect}
                                    className="border-2 border-teal bg-teal px-5 py-2.5 font-pixel text-[11px] text-midnight transition hover:bg-amber"
                                >
                                    PLAY NOW (GUEST OK)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowFeedback(true)}
                                    className="font-mono text-xs text-teal underline hover:text-amber"
                                >
                                    Submit Public Beta Feedback →
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Two Career Tracks */}
                    <div className="space-y-4">
                        <h2
                            className="text-base font-bold text-amber"
                            style={{ fontFamily: 'var(--font-pixel)' }}
                        >
                            CHOOSE YOUR ACME LABS DIVISION
                        </h2>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="flex items-start gap-4 border border-teal/50 bg-slate/70 p-4">
                                <div className="shrink-0 border border-teal/40 bg-midnight p-2">
                                    <PixelSpritePreview spriteKey="player-python" scale={2} />
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="flex items-center gap-2 text-base font-bold text-teal">
                                        <Terminal className="h-4 w-4" />
                                        Python Engineer
                                    </h3>
                                    <p className="text-sm leading-relaxed text-sand">
                                        {CAREERS.python_engineer.description} Debug JSON data
                                        pipelines, build log parsers in an isolated browser Python
                                        runtime, and craft reusable automation tools.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4 border border-amber/50 bg-slate/70 p-4">
                                <div className="shrink-0 border border-amber/40 bg-midnight p-2">
                                    <PixelSpritePreview spriteKey="player-security" scale={2} />
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="flex items-center gap-2 text-base font-bold text-amber">
                                        <Shield className="h-4 w-4" />
                                        Cybersecurity Engineer
                                    </h3>
                                    <p className="text-sm leading-relaxed text-sand">
                                        {CAREERS.cybersecurity_engineer.description} Correlate auth
                                        telemetry, assemble evidence boards, verify defensive access
                                        controls, and contain simulated incidents.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Actual Gameplay Screenshots */}
                    <div className="space-y-4">
                        <h2
                            className="text-base font-bold text-amber"
                            style={{ fontFamily: 'var(--font-pixel)' }}
                        >
                            INSIDE NOVA CITY &amp; TRACE OS
                        </h2>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {SHOWCASE_SCREENSHOTS.map((shot) => (
                                <figure
                                    key={shot.src}
                                    className="overflow-hidden border border-cream/20 bg-slate/65"
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={shot.src}
                                        alt={shot.title}
                                        className="aspect-video w-full border-b border-cream/15 object-cover"
                                        loading="lazy"
                                    />
                                    <figcaption className="p-3">
                                        <div className="text-sm font-bold text-cream">
                                            {shot.title}
                                        </div>
                                        <p className="mt-1 text-xs leading-relaxed text-sand/90">
                                            {shot.caption}
                                        </p>
                                    </figcaption>
                                </figure>
                            ))}
                        </div>
                    </div>

                    {/* Features & System Requirements */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-3 border border-teal/35 bg-slate/60 p-5">
                            <h3 className="flex items-center gap-2 text-sm font-bold text-teal uppercase">
                                <Sparkles className="h-4 w-4" />
                                Key Beta Features
                            </h3>
                            <ul className="space-y-2 text-sm text-sand">
                                <li className="flex items-start gap-2">
                                    <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                                    <span>
                                        <strong className="text-cream">Real Browser Python:</strong>{' '}
                                        Sandboxed Pyodide execution with automated test suites and
                                        timeout recovery.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <Shield className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                                    <span>
                                        <strong className="text-cream">Detective Deduction:</strong>{' '}
                                        Evidence Board linking facts, contradictions, and safe
                                        defensive remediation checks.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-grass" />
                                    <span>
                                        <strong className="text-cream">
                                            Living World &amp; NovaBank:
                                        </strong>{' '}
                                        5 autonomous citizens with schedules, memory, salary
                                        payroll, expenses, and shops.
                                    </span>
                                </li>
                            </ul>
                        </div>

                        <div className="space-y-3 border border-cream/25 bg-slate/60 p-5">
                            <h3 className="flex items-center gap-2 text-sm font-bold text-amber uppercase">
                                <Monitor className="h-4 w-4" />
                                System Requirements &amp; Access
                            </h3>
                            <ul className="space-y-2 text-sm text-sand">
                                <li>
                                    <strong className="text-cream">Browser:</strong> Modern desktop
                                    Chrome, Edge, Firefox, or Safari with WebAssembly enabled.
                                </li>
                                <li>
                                    <strong className="text-cream">Display &amp; Input:</strong>{' '}
                                    1280×720+ viewport and physical keyboard recommended for
                                    movement and Code Studio.
                                </li>
                                <li>
                                    <strong className="text-cream">Saves &amp; AI Mode:</strong>{' '}
                                    Local saves work without registration; optional GitHub/Google
                                    sign-in adds cloud sync. Public beta uses deterministic AI
                                    citizens by default.
                                </li>
                            </ul>
                        </div>
                    </div>

                    {/* Footer Links */}
                    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-cream/20 pt-6 text-xs text-sand">
                        <div>
                            {TRACE_FULL_VERSION_LABEL} • Built with Next.js, Phaser, Monaco, Pyodide
                            &amp; PostgreSQL.
                        </div>
                        <div className="flex flex-wrap items-center gap-4 font-mono">
                            {hasSave && (
                                <button
                                    type="button"
                                    onClick={() => continueSavedGame()}
                                    className="font-bold text-amber underline hover:text-cream"
                                >
                                    Continue Saved Game
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setShowFeedback(true)}
                                className="text-teal underline hover:text-amber"
                            >
                                Send Feedback
                            </button>
                            <Link href="/privacy" className="text-cream underline hover:text-teal">
                                Privacy &amp; Data
                            </Link>
                            <Link href="/credits" className="text-cream underline hover:text-teal">
                                Asset Credits
                            </Link>
                        </div>
                    </footer>
                </div>
            </section>

            {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
            {showCredits && <CreditsModal onClose={() => setShowCredits(false)} />}
            {showHelp && (
                <HelpOnboardingModal
                    onClose={() => setShowHelp(false)}
                    onOpenFeedback={() => {
                        setShowHelp(false);
                        setShowFeedback(true);
                    }}
                />
            )}
            {showFeedback && <FeedbackModal onClose={() => setShowFeedback(false)} />}
            {accountModalTab !== null && (
                <AccountProfileModal
                    initialTab={accountModalTab}
                    onClose={() => setAccountModalTab(null)}
                />
            )}
        </div>
    );
}
