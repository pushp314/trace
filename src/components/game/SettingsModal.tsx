'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Maximize2, Minimize2, Music, Speech, Volume2, VolumeX, X } from 'lucide-react';
import { stopSpeechNarration } from '@/lib/audio/voice';
import {
    isFullscreenActive,
    isFullscreenSupported,
    toggleDocumentFullscreen,
} from '@/lib/ui/fullscreen';
import { useGameStore } from '@/stores/gameStore';

interface SettingsModalProps {
    onClose: () => void;
    inGame?: boolean;
}

export function SettingsModal({ onClose, inGame = false }: SettingsModalProps) {
    const settings = useGameStore((s) => s.settings);
    const syncStatus = useGameStore((s) => s.syncStatus);
    const syncErrorMessage = useGameStore((s) => s.syncErrorMessage);
    const updateSettings = useGameStore((s) => s.updateSettings);
    const saveNow = useGameStore((s) => s.saveNow);
    const retryCloudSync = useGameStore((s) => s.retryCloudSync);
    const returnToMenu = useGameStore((s) => s.returnToMenu);

    const [fullscreen, setFullscreen] = useState(false);

    useEffect(() => {
        setFullscreen(isFullscreenActive());
        const onFsChange = () => setFullscreen(isFullscreenActive());
        document.addEventListener('fullscreenchange', onFsChange);
        return () => document.removeEventListener('fullscreenchange', onFsChange);
    }, []);

    const voiceEnabled = settings.voiceNarrationEnabled !== false;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Game Settings"
            data-testid="settings-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#091218]/85 p-4 backdrop-blur-sm"
        >
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto border-2 border-teal bg-[#1A2C37] p-6 text-cream shadow-[0_20px_60px_rgba(0,0,0,0.8)]">
                <div className="mb-4 flex items-center justify-between border-b border-cream/25 pb-3">
                    <div>
                        <h2 className="font-pixel text-sm text-amber">SETTINGS &amp; DISPLAY</h2>
                        <p className="mt-1 text-xs text-sand">
                            Configure sound, read-aloud narration, fullscreen mode, and save
                            options.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close settings"
                        className="border border-cream/35 bg-[#101C24] p-2 text-cream transition hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-3 text-sm">
                    {/* Audio, Ambience & Voice Read-Aloud */}
                    <div className="border border-cream/20 bg-[#101C24]/90 p-3.5">
                        <div className="flex items-center justify-between">
                            <span className="font-semibold text-cream">Master Audio / SFX</span>
                            <button
                                type="button"
                                onClick={() => updateSettings({ sfxEnabled: !settings.sfxEnabled })}
                                className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition ${
                                    settings.sfxEnabled
                                        ? 'border-teal bg-teal/20 text-teal'
                                        : 'border-cream/30 bg-[#1E313D] text-sand'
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
                            <span className="text-xs font-medium text-sand">Master Vol</span>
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
                            <span className="w-10 text-right font-mono text-xs font-semibold text-cream">
                                {Math.round(settings.sfxVolume * 100)}%
                            </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-cream/15 pt-2.5">
                            <span className="flex items-center gap-1.5 text-xs font-medium text-sand">
                                <Music className="h-3.5 w-3.5 text-teal" /> Room Ambience
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    updateSettings({ ambienceEnabled: !settings.ambienceEnabled })
                                }
                                className={`border px-3 py-1 text-xs font-semibold transition ${
                                    settings.ambienceEnabled
                                        ? 'border-teal bg-teal/20 text-teal'
                                        : 'border-cream/30 bg-[#1E313D] text-sand'
                                }`}
                            >
                                {settings.ambienceEnabled ? 'On' : 'Off'}
                            </button>
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-cream/15 pt-2.5">
                            <div>
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-cream">
                                    <Speech className="h-3.5 w-3.5 text-amber" /> Voice Read-Aloud
                                </div>
                                <div className="text-xs text-sand">
                                    Spoken browser narration for dialogue &amp; briefings
                                </div>
                            </div>
                            <button
                                type="button"
                                data-testid="settings-voice-btn"
                                onClick={() => {
                                    const next = !voiceEnabled;
                                    if (!next) stopSpeechNarration();
                                    updateSettings({ voiceNarrationEnabled: next });
                                }}
                                className={`border px-3 py-1 text-xs font-semibold transition ${
                                    voiceEnabled
                                        ? 'border-amber bg-amber/20 text-amber'
                                        : 'border-cream/30 bg-[#1E313D] text-sand'
                                }`}
                            >
                                {voiceEnabled ? 'On' : 'Off'}
                            </button>
                        </div>
                    </div>

                    {/* Typewriter toggle & speed */}
                    <div className="space-y-2.5 border border-cream/20 bg-[#101C24]/90 p-3.5">
                        <div className="flex items-center justify-between">
                            <span className="font-semibold text-cream">Typewriter Dialogue</span>
                            <button
                                type="button"
                                onClick={() =>
                                    updateSettings({
                                        typewriterEnabled: !settings.typewriterEnabled,
                                    })
                                }
                                className={`border px-3 py-1 text-xs font-semibold transition ${
                                    settings.typewriterEnabled
                                        ? 'border-teal bg-teal/20 text-teal'
                                        : 'border-cream/30 bg-[#1E313D] text-sand'
                                }`}
                            >
                                {settings.typewriterEnabled ? 'Enabled' : 'Instant'}
                            </button>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-sand">Dialogue Speed</span>
                            <div className="flex gap-1.5">
                                {(['normal', 'fast'] as const).map((speed) => (
                                    <button
                                        key={speed}
                                        type="button"
                                        onClick={() => updateSettings({ textSpeed: speed })}
                                        className={`border px-3 py-1 text-xs font-semibold capitalize transition ${
                                            settings.textSpeed === speed
                                                ? 'border-teal bg-teal text-midnight'
                                                : 'border-cream/30 bg-[#1E313D] text-cream hover:border-teal'
                                        }`}
                                    >
                                        {speed}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Display & Fullscreen */}
                    <div className="space-y-3 border border-cream/20 bg-[#101C24]/90 p-3.5">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="font-semibold text-cream">Fullscreen Gameplay</div>
                                <div className="text-xs text-sand">
                                    Expand TRACE to fill your monitor (or press F11)
                                </div>
                            </div>
                            <button
                                type="button"
                                data-testid="settings-fullscreen-btn"
                                disabled={!isFullscreenSupported()}
                                onClick={async () => {
                                    const next = await toggleDocumentFullscreen();
                                    setFullscreen(next);
                                }}
                                className={`flex items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition ${
                                    fullscreen
                                        ? 'border-amber bg-amber text-midnight'
                                        : 'border-teal bg-teal/20 text-teal hover:bg-teal hover:text-midnight disabled:cursor-not-allowed disabled:opacity-50'
                                }`}
                            >
                                {fullscreen ? (
                                    <>
                                        <Minimize2 className="h-3.5 w-3.5" /> Exit
                                    </>
                                ) : (
                                    <>
                                        <Maximize2 className="h-3.5 w-3.5" /> Fullscreen
                                    </>
                                )}
                            </button>
                        </div>
                        <div className="flex items-center justify-between border-t border-cream/15 pt-2.5">
                            <div>
                                <div className="font-semibold text-cream">Pixel Scaling</div>
                                <div className="text-xs text-sand">384×216 base viewport</div>
                            </div>
                            <div className="flex gap-1.5">
                                {(['integer', 'fit'] as const).map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        onClick={() => updateSettings({ scalingMode: mode })}
                                        className={`border px-3 py-1 text-xs font-semibold capitalize transition ${
                                            settings.scalingMode === mode
                                                ? 'border-teal bg-teal text-midnight'
                                                : 'border-cream/30 bg-[#1E313D] text-cream hover:border-teal'
                                        }`}
                                    >
                                        {mode}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {inGame && (
                        <div className="flex flex-col gap-2 border-t border-cream/25 pt-3">
                            <div className="flex items-center justify-between font-mono text-xs text-sand">
                                <span>Save Status:</span>
                                <span className="font-semibold text-teal uppercase">
                                    {syncStatus.replace('_', ' ')}
                                </span>
                            </div>
                            {syncErrorMessage && (
                                <div className="border border-amber/50 bg-amber/15 p-2.5 font-mono text-xs text-amber">
                                    {syncErrorMessage}
                                </div>
                            )}
                            <button
                                type="button"
                                onClick={() => {
                                    saveNow();
                                }}
                                className="w-full border border-teal bg-teal/20 py-2.5 font-sans text-xs font-bold tracking-wider text-teal uppercase transition hover:bg-teal hover:text-midnight"
                            >
                                Save Progress
                            </button>
                            {(syncStatus === 'offline' || syncStatus === 'error') && (
                                <button
                                    type="button"
                                    onClick={() => void retryCloudSync()}
                                    className="w-full border border-cream/35 bg-[#101C24] py-2 font-mono text-xs text-cream hover:border-teal hover:text-teal"
                                >
                                    Retry Cloud Sync
                                </button>
                            )}
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <Link
                                    href="/credits"
                                    className="flex items-center justify-center gap-1.5 border border-cream/35 bg-[#101C24] py-2 font-sans text-xs font-semibold text-cream transition hover:border-teal hover:text-teal"
                                >
                                    <BookOpen className="h-3.5 w-3.5" />
                                    Credits &amp; Assets
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => {
                                        returnToMenu();
                                    }}
                                    className="border border-amber bg-amber/20 py-2 font-sans text-xs font-bold text-amber transition hover:bg-amber hover:text-midnight"
                                >
                                    Save &amp; Return to Menu
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-5 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="border-2 border-teal bg-teal px-5 py-2 font-sans text-xs font-bold tracking-wider text-midnight uppercase transition hover:border-amber hover:bg-amber"
                    >
                        Resume
                    </button>
                </div>
            </div>
        </div>
    );
}
