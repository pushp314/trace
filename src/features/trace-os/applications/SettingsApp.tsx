'use client';

import { useGameStore } from '@/stores/gameStore';

export function SettingsApp() {
    const settings = useGameStore((s) => s.settings);
    const updateSettings = useGameStore((s) => s.updateSettings);

    return (
        <div
            data-testid="trace-os-settings"
            className="h-full min-h-0 space-y-4 overflow-y-auto bg-midnight/80 p-4 text-xs text-cream"
        >
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-3 border border-cream/15 bg-slate/50 p-3">
                    <div className="font-pixel text-[10px] text-amber">AUDIO CONTROLS</div>

                    <label className="block">
                        <div className="mb-1 flex justify-between font-mono text-[11px]">
                            <span>Master / SFX Volume</span>
                            <span className="text-teal">
                                {Math.round(settings.sfxVolume * 100)}%
                            </span>
                        </div>
                        <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={settings.sfxVolume}
                            onChange={(e) => updateSettings({ sfxVolume: Number(e.target.value) })}
                            className="w-full accent-teal"
                        />
                    </label>

                    <label className="block">
                        <div className="mb-1 flex justify-between font-mono text-[11px]">
                            <span>Ambient / Music Volume</span>
                            <span className="text-teal">
                                {Math.round(settings.musicVolume * 100)}%
                            </span>
                        </div>
                        <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={settings.musicVolume}
                            onChange={(e) =>
                                updateSettings({ musicVolume: Number(e.target.value) })
                            }
                            className="w-full accent-amber"
                        />
                    </label>

                    <div className="flex items-center justify-between pt-1">
                        <span>SFX Enabled</span>
                        <button
                            type="button"
                            onClick={() => updateSettings({ sfxEnabled: !settings.sfxEnabled })}
                            className={`border px-2.5 py-0.5 font-mono text-[11px] ${
                                settings.sfxEnabled
                                    ? 'border-teal bg-teal/20 text-teal'
                                    : 'border-cream/25 text-sand'
                            }`}
                        >
                            {settings.sfxEnabled ? 'ON' : 'OFF'}
                        </button>
                    </div>

                    <div className="flex items-center justify-between">
                        <span>Notifications</span>
                        <button
                            type="button"
                            onClick={() =>
                                updateSettings({
                                    notificationsEnabled: !settings.notificationsEnabled,
                                })
                            }
                            className={`border px-2.5 py-0.5 font-mono text-[11px] ${
                                settings.notificationsEnabled
                                    ? 'border-teal bg-teal/20 text-teal'
                                    : 'border-cream/25 text-sand'
                            }`}
                        >
                            {settings.notificationsEnabled ? 'ENABLED' : 'MUTED'}
                        </button>
                    </div>
                </div>

                <div className="space-y-3 border border-cream/15 bg-slate/50 p-3">
                    <div className="font-pixel text-[10px] text-teal">DISPLAY &amp; WORKSPACE</div>

                    <div className="flex items-center justify-between">
                        <span>Editor Font Size ({settings.editorFontSize}px)</span>
                        <div className="flex gap-1">
                            <button
                                type="button"
                                onClick={() =>
                                    updateSettings({
                                        editorFontSize: Math.max(11, settings.editorFontSize - 1),
                                    })
                                }
                                className="border border-cream/30 bg-midnight px-2 py-0.5 font-mono"
                            >
                                -
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    updateSettings({
                                        editorFontSize: Math.min(20, settings.editorFontSize + 1),
                                    })
                                }
                                className="border border-cream/30 bg-midnight px-2 py-0.5 font-mono"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <span>Terminal Font Size ({settings.terminalFontSize}px)</span>
                        <div className="flex gap-1">
                            <button
                                type="button"
                                onClick={() =>
                                    updateSettings({
                                        terminalFontSize: Math.max(
                                            10,
                                            settings.terminalFontSize - 1,
                                        ),
                                    })
                                }
                                className="border border-cream/30 bg-midnight px-2 py-0.5 font-mono"
                            >
                                -
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    updateSettings({
                                        terminalFontSize: Math.min(
                                            18,
                                            settings.terminalFontSize + 1,
                                        ),
                                    })
                                }
                                className="border border-cream/30 bg-midnight px-2 py-0.5 font-mono"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <span>Dialogue Speed</span>
                        <button
                            type="button"
                            onClick={() =>
                                updateSettings({
                                    textSpeed: settings.textSpeed === 'normal' ? 'fast' : 'normal',
                                })
                            }
                            className="border border-teal bg-midnight px-2.5 py-0.5 font-mono text-[11px] text-teal"
                        >
                            {settings.textSpeed.toUpperCase()}
                        </button>
                    </div>

                    <div className="flex items-center justify-between">
                        <span>Reduced Motion</span>
                        <button
                            type="button"
                            onClick={() =>
                                updateSettings({ reducedMotion: !settings.reducedMotion })
                            }
                            className={`border px-2.5 py-0.5 font-mono text-[11px] ${
                                settings.reducedMotion
                                    ? 'border-amber bg-amber/20 text-amber'
                                    : 'border-cream/25 text-sand'
                            }`}
                        >
                            {settings.reducedMotion ? 'ON' : 'OFF'}
                        </button>
                    </div>

                    <div className="flex items-center justify-between">
                        <span>Desktop Theme</span>
                        <button
                            type="button"
                            onClick={() =>
                                updateSettings({
                                    theme:
                                        settings.theme === 'trace_midnight'
                                            ? 'trace_slate'
                                            : 'trace_midnight',
                                })
                            }
                            className="border border-teal bg-midnight px-2.5 py-0.5 font-mono text-[11px] text-teal"
                        >
                            {settings.theme === 'trace_midnight' ? 'Midnight' : 'Slate'}
                        </button>
                    </div>
                </div>
            </div>

            <div className="border border-cream/15 bg-midnight p-3 font-mono text-[11px] text-sand">
                <div className="mb-1 font-pixel text-[9px] text-amber">KEYBOARD SHORTCUTS</div>
                <div>
                    Esc: Close active window (then Exit TRACE OS) • World Keys: WASD move, E/Enter
                    interact, C Profile, J Journal, I Bag, K Skills, B Board
                </div>
            </div>
        </div>
    );
}
