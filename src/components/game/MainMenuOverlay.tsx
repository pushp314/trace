'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookOpen, Play, RotateCcw, Settings } from 'lucide-react';
import { CAREERS } from '@/content/careers';
import { OPENING_QUEST } from '@/content/quests/openingQuest';
import { CreditsModal } from '@/components/game/CreditsModal';
import { SettingsModal } from '@/components/game/SettingsModal';
import { useGameStore } from '@/stores/gameStore';

export function MainMenuOverlay() {
    const savedPreview = useGameStore((s) => s.savedPreview);
    const goToCharacterSelect = useGameStore((s) => s.goToCharacterSelect);
    const continueSavedGame = useGameStore((s) => s.continueSavedGame);

    const [showSettings, setShowSettings] = useState(false);
    const [showCredits, setShowCredits] = useState(false);

    const hasSave = savedPreview !== null;

    return (
        <div className="pointer-events-auto absolute inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-midnight/75 via-midnight/45 to-midnight/85 p-6">
            <div className="flex w-full max-w-4xl items-center justify-between text-xs text-sand">
                <span className="border border-teal/40 bg-midnight/80 px-2.5 py-1 font-mono text-[11px] text-teal">
                    NOVA CITY • 2032
                </span>
                <Link
                    href="/credits"
                    className="border border-cream/25 bg-midnight/80 px-2.5 py-1 font-mono text-[11px] text-cream/80 transition hover:border-teal hover:text-teal"
                >
                    Asset Manifest &amp; Credits
                </Link>
            </div>

            <div className="flex w-full max-w-md flex-col items-center text-center">
                {/* Title plaque */}
                <div className="mb-8 border-2 border-teal bg-midnight/90 px-8 py-6 shadow-[0_0_40px_rgba(23,37,46,0.9)]">
                    <div className="mb-2 font-mono text-[11px] tracking-[0.28em] text-amber uppercase">
                        Case File 001 • Vertical Slice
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

                {/* Menu buttons */}
                <div className="flex w-full max-w-xs flex-col gap-3">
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
                        className={`flex flex-col items-center justify-center border-2 px-5 py-3 transition focus:outline-none ${
                            hasSave
                                ? 'border-amber bg-slate/95 text-cream shadow-lg hover:bg-amber hover:text-midnight focus:ring-2 focus:ring-teal'
                                : 'cursor-not-allowed border-cream/20 bg-midnight/75 text-cream/35'
                        }`}
                    >
                        <span className="flex items-center gap-2 font-pixel text-xs">
                            <RotateCcw className="h-4 w-4" />
                            CONTINUE
                        </span>
                        {hasSave && savedPreview && (
                            <span className="mt-1 font-mono text-[11px] opacity-85">
                                {savedPreview.playerName} • Lv. {savedPreview.level}{' '}
                                {CAREERS[savedPreview.career].title} (
                                {
                                    OPENING_QUEST.objectives.filter((o) =>
                                        savedPreview.completedObjectives.includes(o.id),
                                    ).length
                                }
                                /12)
                            </span>
                        )}
                    </button>

                    <div className="grid grid-cols-2 gap-3">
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
        </div>
    );
}
