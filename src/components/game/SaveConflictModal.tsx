'use client';

import { useState } from 'react';
import { AlertTriangle, Cloud, HardDrive } from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';

export function SaveConflictModal() {
    const pendingConflict = useGameStore((s) => s.pendingConflict);
    const resolveCloudConflict = useGameStore((s) => s.resolveCloudConflict);
    const [busy, setBusy] = useState(false);

    if (!pendingConflict) return null;

    const localSnap = pendingConflict.localSnapshot;
    const serverSave = pendingConflict.serverSave;
    const serverSnap = serverSave.snapshot;

    const handleChoice = async (choice: 'keep_local' | 'use_cloud') => {
        setBusy(true);
        await resolveCloudConflict(choice);
        setBusy(false);
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Save Conflict Resolution"
            data-testid="save-conflict-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#081015]/90 p-4 backdrop-blur-sm"
        >
            <div className="w-full max-w-2xl border-2 border-amber bg-[#1A2C37] p-6 text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                <div className="flex items-center gap-2.5 border-b border-amber/30 pb-3">
                    <AlertTriangle className="h-5 w-5 text-amber" />
                    <h2 className="font-pixel text-xs text-amber sm:text-sm">
                        CLOUD SAVE CONFLICT DETECTED
                    </h2>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-sand">
                    {pendingConflict.message} Server revisions determine authoritative progression
                    so progress from another device is never silently overwritten. Choose which
                    snapshot to keep:
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {/* Local Version */}
                    <div
                        data-testid="conflict-local-card"
                        className="flex flex-col justify-between border border-teal/50 bg-midnight/90 p-4"
                    >
                        <div>
                            <div className="flex items-center gap-1.5 font-pixel text-[10px] text-teal">
                                <HardDrive className="h-3.5 w-3.5" />
                                THIS BROWSER (LOCAL)
                            </div>
                            <div className="mt-2 space-y-1 font-mono text-[11px] text-cream">
                                <div>Agent: {localSnap.playerName}</div>
                                <div>
                                    Level: {localSnap.level} ({localSnap.totalXp} XP)
                                </div>
                                <div>Location: {localSnap.currentMap}</div>
                                <div>
                                    Missions Completed: {localSnap.completedMissions.length} •
                                    Objectives: {localSnap.completedObjectives.length}
                                </div>
                                <div className="text-sand/80">
                                    Base Revision: {pendingConflict.expectedRevision}
                                </div>
                                <div className="text-[10px] text-sand/70">
                                    Client Clock: {localSnap.updatedAt}
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            data-testid="conflict-keep-local-btn"
                            disabled={busy}
                            onClick={() => void handleChoice('keep_local')}
                            className="mt-4 w-full border border-teal bg-teal px-3 py-2 font-pixel text-[10px] text-midnight transition hover:bg-amber"
                        >
                            KEEP LOCAL PROGRESS
                        </button>
                    </div>

                    {/* Cloud Version */}
                    <div
                        data-testid="conflict-cloud-card"
                        className="flex flex-col justify-between border border-amber/50 bg-midnight/90 p-4"
                    >
                        <div>
                            <div className="flex items-center gap-1.5 font-pixel text-[10px] text-amber">
                                <Cloud className="h-3.5 w-3.5" />
                                CLOUD SAVE (AUTHORITATIVE)
                            </div>
                            <div className="mt-2 space-y-1 font-mono text-[11px] text-cream">
                                <div>Agent: {serverSnap.playerName}</div>
                                <div>
                                    Level: {serverSnap.level} ({serverSnap.totalXp} XP)
                                </div>
                                <div>Location: {serverSnap.currentMap}</div>
                                <div>
                                    Missions Completed: {serverSnap.completedMissions.length} •
                                    Objectives: {serverSnap.completedObjectives.length}
                                </div>
                                <div className="text-amber">
                                    Server Revision: {serverSave.revision}
                                </div>
                                <div className="text-[10px] text-sand/70">
                                    Server Saved: {serverSave.updatedAt}
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            data-testid="conflict-use-cloud-btn"
                            disabled={busy}
                            onClick={() => void handleChoice('use_cloud')}
                            className="mt-4 w-full border border-amber bg-amber px-3 py-2 font-pixel text-[10px] text-midnight transition hover:bg-teal"
                        >
                            USE CLOUD VERSION
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
