'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import type { IRefPhaserGame } from '@/components/game/PhaserGame';
import { CharacterSelectOverlay } from '@/components/game/CharacterSelectOverlay';
import { GameHud } from '@/components/game/GameHud';
import { MainMenuOverlay } from '@/components/game/MainMenuOverlay';
import { SaveConflictModal } from '@/components/game/SaveConflictModal';
import { useGameStore } from '@/stores/gameStore';

const PhaserGameNoSSR = dynamic(
    () => import('@/components/game/PhaserGame').then((mod) => mod.PhaserGame),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center bg-midnight font-pixel text-xs text-teal">
                LOADING ENGINE...
            </div>
        ),
    },
);

export function TraceGameShell() {
    const phaserRef = useRef<IRefPhaserGame | null>(null);
    const initialized = useGameStore((s) => s.initialized);
    const screen = useGameStore((s) => s.screen);
    const initFromStorage = useGameStore((s) => s.initFromStorage);

    useEffect(() => {
        initFromStorage();
    }, [initFromStorage]);

    return (
        <main className="relative h-screen w-screen overflow-hidden bg-midnight select-none">
            <PhaserGameNoSSR ref={phaserRef} />

            {initialized && screen === 'menu' && <MainMenuOverlay />}
            {initialized && screen === 'character_select' && <CharacterSelectOverlay />}
            {initialized && screen === 'playing' && <GameHud />}
            {initialized && <SaveConflictModal />}
        </main>
    );
}
