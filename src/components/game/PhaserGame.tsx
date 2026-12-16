'use client';

import { forwardRef, useEffect, useLayoutEffect, useRef } from 'react';
import type * as Phaser from 'phaser';
import { EventBus } from '@/game/EventBus';
import StartGame, { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '@/game/main';
import { useGameStore } from '@/stores/gameStore';

export interface IRefPhaserGame {
    game: Phaser.Game | null;
    scene: Phaser.Scene | null;
}

interface IProps {
    currentActiveScene?: (sceneInstance: Phaser.Scene) => void;
}

export const PhaserGame = forwardRef<IRefPhaserGame, IProps>(function PhaserGame(
    { currentActiveScene },
    ref,
) {
    const gameRef = useRef<Phaser.Game | null>(null);
    const sceneRef = useRef<Phaser.Scene | null>(null);
    const containerWrapRef = useRef<HTMLDivElement | null>(null);
    const screen = useGameStore((s) => s.screen);
    const scalingMode = useGameStore((s) => s.settings.scalingMode);

    useLayoutEffect(() => {
        if (gameRef.current === null) {
            // Ensure clean container (no leftover canvases)
            const host = document.getElementById('game-container');
            if (host) {
                host.innerHTML = '';
            }

            gameRef.current = StartGame('game-container');

            if (typeof ref === 'function') {
                ref({ game: gameRef.current, scene: null });
            } else if (ref) {
                ref.current = { game: gameRef.current, scene: null };
            }
        }

        return () => {
            if (gameRef.current) {
                gameRef.current.destroy(true);
                gameRef.current = null;
                sceneRef.current = null;
            }
        };
    }, [ref]);

    useEffect(() => {
        const onSceneReady = (sceneInstance: Phaser.Scene) => {
            sceneRef.current = sceneInstance;
            currentActiveScene?.(sceneInstance);

            if (typeof ref === 'function') {
                ref({ game: gameRef.current, scene: sceneInstance });
            } else if (ref) {
                ref.current = { game: gameRef.current, scene: sceneInstance };
            }
        };

        EventBus.on('current-scene-ready', onSceneReady);
        return () => {
            EventBus.removeListener('current-scene-ready', onSceneReady);
        };
    }, [currentActiveScene, ref]);

    // Switch active Phaser scene when React transitions between menu/character select and playing
    useEffect(() => {
        const game = gameRef.current;
        if (!game) return;

        const targetKey = screen === 'playing' ? 'ApartmentScene' : 'MenuBackdropScene';
        if (!game.scene.getScene(targetKey)) return;

        // Wait until Preloader finishes before switching
        if (game.scene.isActive('Boot') || game.scene.isActive('Preloader')) return;

        if (screen === 'playing') {
            if (game.scene.isActive('MenuBackdropScene')) {
                game.scene.stop('MenuBackdropScene');
            }
            game.scene.start('ApartmentScene');
        } else {
            if (game.scene.isActive('ApartmentScene')) {
                game.scene.stop('ApartmentScene');
            }
            if (!game.scene.isActive('MenuBackdropScene')) {
                game.scene.start('MenuBackdropScene');
            }
        }
    }, [screen]);

    // Responsive integer scaling container sizing
    useEffect(() => {
        const applyIntegerBounds = () => {
            const wrap = containerWrapRef.current;
            const host = document.getElementById('game-container');
            if (!wrap || !host) return;

            if (scalingMode === 'fit') {
                host.style.width = `${wrap.clientWidth}px`;
                host.style.height = `${wrap.clientHeight}px`;
            } else {
                const vw = wrap.clientWidth || window.innerWidth;
                const vh = wrap.clientHeight || window.innerHeight;
                const factor = Math.max(
                    1,
                    Math.floor(Math.min(vw / LOGICAL_WIDTH, vh / LOGICAL_HEIGHT)),
                );
                host.style.width = `${LOGICAL_WIDTH * factor}px`;
                host.style.height = `${LOGICAL_HEIGHT * factor}px`;
            }

            const scale = gameRef.current?.scale;
            if (scale) {
                scale.getParentBounds();
                scale.refresh();
            }
        };

        applyIntegerBounds();
        const wrap = containerWrapRef.current;
        const observer = wrap ? new ResizeObserver(applyIntegerBounds) : null;
        if (wrap && observer) {
            observer.observe(wrap);
        }
        window.addEventListener('resize', applyIntegerBounds);
        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', applyIntegerBounds);
        };
    }, [scalingMode]);

    return (
        <div
            ref={containerWrapRef}
            className="relative flex h-full w-full items-center justify-center overflow-hidden bg-midnight"
        >
            <div
                id="game-container"
                data-testid="phaser-host"
                className="pixelated flex items-center justify-center"
            />
        </div>
    );
});
