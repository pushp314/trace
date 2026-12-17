'use client';

import { Music, Volume2, VolumeX, X } from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';

interface SettingsModalProps {
    onClose: () => void;
    inGame?: boolean;
}

export function SettingsModal({ onClose, inGame = false }: SettingsModalProps) {
    const settings = useGameStore((s) => s.settings);
    const updateSettings = useGameStore((s) => s.updateSettings);
    const saveNow = useGameStore((s) => s.saveNow);
    const returnToMenu = useGameStore((s) => s.returnToMenu);

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Game Settings"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-midnight/80 p-4 backdrop-blur-xs"
        >
            <div className="w-full max-w-md border-2 border-teal bg-slate p-6 text-cream shadow-2xl">
                <div className="mb-4 flex items-center justify-between border-b border-cream/20 pb-3">
                    <h2 className="font-pixel text-sm text-amber">SETTINGS</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close settings"
                        className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-3 text-sm">
                    {/* Master Sound & Ambience */}
                    <div className="border border-cream/15 bg-midnight/60 p-3">
                        <div className="flex items-center justify-between">
                            <span className="font-medium text-cream">Master Audio / SFX</span>
                            <button
                                type="button"
                                onClick={() => updateSettings({ sfxEnabled: !settings.sfxEnabled })}
                                className={`flex items-center gap-1.5 border px-2.5 py-1 text-xs font-medium transition ${
                                    settings.sfxEnabled
                                        ? 'border-teal bg-teal/20 text-teal'
                                        : 'border-cream/25 bg-slate text-cream/60'
                                }`}
                            >
                                {settings.sfxEnabled ? (
                                    <>
                                        <Volume2 className="h-3.5 w-3.5" /> Enabled
                                    </>
                                ) : (
                                    <>
                                        <VolumeX className="h-3.5 w-3.5" /> Muted
                                    </>
                                )}
                            </button>
                        </div>
                        <div className="mt-3 flex items-center gap-3">
                            <span className="text-xs text-sand">Master Vol</span>
                            <input
                                type="range"
                                min={0}
                                max={100}
                                value={Math.round(settings.sfxVolume * 100)}
                                onChange={(e) =>
                                    updateSettings({ sfxVolume: Number(e.target.value) / 100 })
                                }
                                aria-label="Master audio volume"
                                className="flex-1 accent-teal"
                            />
                            <span className="w-9 text-right font-mono text-xs text-cream">
                                {Math.round(settings.sfxVolume * 100)}%
                            </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-cream/10 pt-2.5">
                            <span className="flex items-center gap-1.5 text-xs text-sand">
                                <Music className="h-3.5 w-3.5 text-teal" /> Room Ambience
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    updateSettings({ ambienceEnabled: !settings.ambienceEnabled })
                                }
                                className={`border px-2.5 py-1 text-xs transition ${
                                    settings.ambienceEnabled
                                        ? 'border-teal bg-teal/20 text-teal'
                                        : 'border-cream/25 bg-slate text-cream/60'
                                }`}
                            >
                                {settings.ambienceEnabled ? 'On' : 'Off'}
                            </button>
                        </div>
                    </div>

                    {/* Typewriter toggle & speed */}
                    <div className="space-y-2.5 border border-cream/15 bg-midnight/60 p-3">
                        <div className="flex items-center justify-between">
                            <span className="font-medium text-cream">Typewriter Dialogue</span>
                            <button
                                type="button"
                                onClick={() =>
                                    updateSettings({
                                        typewriterEnabled: !settings.typewriterEnabled,
                                    })
                                }
                                className={`border px-2.5 py-1 text-xs transition ${
                                    settings.typewriterEnabled
                                        ? 'border-teal bg-teal/20 text-teal'
                                        : 'border-cream/25 bg-slate text-cream/60'
                                }`}
                            >
                                {settings.typewriterEnabled ? 'Enabled' : 'Instant'}
                            </button>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-sand">Dialogue Speed</span>
                            <div className="flex gap-1.5">
                                {(['normal', 'fast'] as const).map((speed) => (
                                    <button
                                        key={speed}
                                        type="button"
                                        onClick={() => updateSettings({ textSpeed: speed })}
                                        className={`border px-2.5 py-1 text-xs capitalize transition ${
                                            settings.textSpeed === speed
                                                ? 'border-teal bg-teal font-semibold text-midnight'
                                                : 'border-cream/25 bg-slate text-cream/80 hover:border-teal/60'
                                        }`}
                                    >
                                        {speed}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Scaling mode */}
                    <div className="flex items-center justify-between border border-cream/15 bg-midnight/60 p-3">
                        <div>
                            <div className="font-medium text-cream">Pixel Scaling</div>
                            <div className="text-xs text-sand">384×216 base viewport</div>
                        </div>
                        <div className="flex gap-1.5">
                            {(['integer', 'fit'] as const).map((mode) => (
                                <button
                                    key={mode}
                                    type="button"
                                    onClick={() => updateSettings({ scalingMode: mode })}
                                    className={`border px-2.5 py-1 text-xs capitalize transition ${
                                        settings.scalingMode === mode
                                            ? 'border-teal bg-teal font-semibold text-midnight'
                                            : 'border-cream/25 bg-slate text-cream/80 hover:border-teal/60'
                                    }`}
                                >
                                    {mode}
                                </button>
                            ))}
                        </div>
                    </div>

                    {inGame && (
                        <div className="flex flex-col gap-2 border-t border-cream/20 pt-3">
                            <button
                                type="button"
                                onClick={() => {
                                    saveNow();
                                }}
                                className="w-full border border-teal bg-teal/20 py-2 font-pixel text-[10px] text-teal transition hover:bg-teal hover:text-midnight"
                            >
                                SAVE PROGRESS
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    returnToMenu();
                                }}
                                className="w-full border border-amber/70 bg-amber/15 py-2 font-pixel text-[10px] text-amber transition hover:bg-amber hover:text-midnight"
                            >
                                SAVE &amp; RETURN TO MENU
                            </button>
                        </div>
                    )}
                </div>

                <div className="mt-5 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="border border-cream/40 bg-midnight px-4 py-2 font-pixel text-[10px] text-cream transition hover:border-teal hover:text-teal"
                    >
                        RESUME
                    </button>
                </div>
            </div>
        </div>
    );
}
