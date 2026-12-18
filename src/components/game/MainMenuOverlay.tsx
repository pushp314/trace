'use client';

import { useEffect, useState } from 'react';
import {
    Maximize2,
    Minimize2,
    BookOpen,
    CloudUpload,
    FolderOpen,
    Play,
    RotateCcw,
    Settings,
    User,
} from 'lucide-react';
import { CAREERS } from '@/content/careers';
import { OPENING_QUEST } from '@/content/quests/openingQuest';
import { AccountProfileModal } from '@/components/game/AccountProfileModal';
import { CreditsModal } from '@/components/game/CreditsModal';
import { SettingsModal } from '@/components/game/SettingsModal';
import {
    isFullscreenActive,
    isFullscreenSupported,
    toggleDocumentFullscreen,
} from '@/lib/ui/fullscreen';
import { useGameStore } from '@/stores/gameStore';

export function MainMenuOverlay() {
    const savedPreview = useGameStore((s) => s.savedPreview);
    const authUser = useGameStore((s) => s.authUser);
    const cloudCharacters = useGameStore((s) => s.cloudCharacters);
    const pendingGuestImportPreview = useGameStore((s) => s.pendingGuestImportPreview);

    const goToCharacterSelect = useGameStore((s) => s.goToCharacterSelect);
    const continueSavedGame = useGameStore((s) => s.continueSavedGame);

    const [showSettings, setShowSettings] = useState(false);
    const [showCredits, setShowCredits] = useState(false);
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
        <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-midnight/75 via-midnight/45 to-midnight/85 p-6">
            <div className="flex w-full max-w-4xl items-center justify-between text-xs text-sand">
                <span className="border border-teal/40 bg-midnight/80 px-2.5 py-1 font-mono text-[11px] text-teal">
                    NOVA CITY • 2032
                </span>
                <div className="flex items-center gap-2">
                    {authUser && (
                        <span
                            data-testid="menu-auth-badge"
                            className="border border-grass/50 bg-midnight/85 px-2.5 py-1 font-mono text-[11px] text-grass"
                        >
                            Signed in: {authUser.displayName ?? authUser.email}
                        </span>
                    )}
                    <a
                        href="/credits"
                        className="border border-cream/35 bg-[#101C24]/90 px-3 py-1 font-sans text-xs font-medium text-cream transition hover:border-teal hover:text-teal"
                    >
                        Asset Manifest &amp; Credits
                    </a>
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

            <div className="flex w-full max-w-md flex-col items-center text-center">
                {/* Title plaque */}
                <div className="mb-6 border-2 border-teal bg-midnight/90 px-8 py-5 shadow-[0_0_40px_rgba(23,37,46,0.9)]">
                    <div className="mb-2 font-mono text-[11px] tracking-[0.28em] text-amber uppercase">
                        TRACE v1.0 Alpha • Nova City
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
                    Desktop viewport (1280x720+) with keyboard recommended for Phaser movement &amp;
                    Code Studio.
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

                {/* Menu buttons */}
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
            </div>

            <div className="text-center font-mono text-[11px] text-sand/75">
                WASD / Arrows: Move • E / Enter: Interact • J: Journal • I: Inventory • Esc: Pause
            </div>

            {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
            {showCredits && <CreditsModal onClose={() => setShowCredits(false)} />}
            {accountModalTab !== null && (
                <AccountProfileModal
                    initialTab={accountModalTab}
                    onClose={() => setAccountModalTab(null)}
                />
            )}
        </div>
    );
}
