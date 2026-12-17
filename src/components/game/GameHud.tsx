'use client';

import { useEffect } from 'react';
import {
    Backpack,
    BookOpen,
    CheckCircle2,
    Circle,
    FileSearch,
    MapPin,
    Settings,
    Sparkles,
    User,
} from 'lucide-react';
import { CAREERS } from '@/content/careers';
import { WORLD_MAPS } from '@/content/maps/worldMaps';
import { OPENING_QUEST, QUESTS_BY_ID } from '@/content/quests/openingQuest';
import { TraceOsMessagesModal } from '@/components/computer/TraceOsMessagesModal';
import { WorkstationBriefModal } from '@/components/computer/WorkstationBriefModal';
import { DialogueBox } from '@/components/dialogue/DialogueBox';
import { SettingsModal } from '@/components/game/SettingsModal';
import { EvidenceBoardModal } from '@/components/investigation/EvidenceBoardModal';
import { InventoryModal } from '@/components/investigation/InventoryModal';
import { JournalModal } from '@/components/investigation/JournalModal';
import { ProfileModal } from '@/components/investigation/ProfileModal';
import { SkillTreeModal } from '@/components/investigation/SkillTreeModal';
import { TraceOsDesktop } from '@/features/trace-os/desktop/TraceOsDesktop';
import { useGameStore } from '@/stores/gameStore';

export function GameHud() {
    const playerName = useGameStore((s) => s.playerName);
    const career = useGameStore((s) => s.career);
    const rank = useGameStore((s) => s.rank);
    const level = useGameStore((s) => s.level);
    const xp = useGameStore((s) => s.xp);
    const xpToNext = useGameStore((s) => s.xpToNext);
    const skillPoints = useGameStore((s) => s.skillPoints);
    const credits = useGameStore((s) => s.credits);
    const currentMap = useGameStore((s) => s.currentMap);
    const trackedQuestId = useGameStore((s) => s.trackedQuestId);
    const completedObjectives = useGameStore((s) => s.completedObjectives);
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const toastMessage = useGameStore((s) => s.toastMessage);
    const interactionPrompt = useGameStore((s) => s.interactionPrompt);

    const toggleOverlay = useGameStore((s) => s.toggleOverlay);
    const setOverlay = useGameStore((s) => s.setOverlay);
    const closeOverlay = useGameStore((s) => s.closeOverlay);
    const clearToast = useGameStore((s) => s.clearToast);

    const careerDef = CAREERS[career];
    const mapDef = WORLD_MAPS[currentMap];
    const trackedQuest = QUESTS_BY_ID[trackedQuestId] ?? OPENING_QUEST;
    const requiredObjectives = trackedQuest.objectives.filter((o) => !o.optional);
    const completedForTracked = requiredObjectives.filter((o) =>
        completedObjectives.includes(o.id),
    ).length;
    const nextObjective = requiredObjectives.find((o) => !completedObjectives.includes(o.id));
    const xpPercent = Math.min(100, Math.round((xp / xpToNext) * 100));

    useEffect(() => {
        if (!toastMessage) return;
        const timer = window.setTimeout(() => {
            clearToast();
        }, 3200);
        return () => window.clearTimeout(timer);
    }, [toastMessage, clearToast]);

    // Global game hotkeys (C, J, I, K, B, Tab, Escape)
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            const isTextInput =
                target?.tagName === 'INPUT' ||
                target?.tagName === 'TEXTAREA' ||
                target?.isContentEditable;
            if (isTextInput) return;

            if (activeOverlay === 'trace_os') {
                return;
            }

            if (e.key === 'Escape') {
                e.preventDefault();
                if (activeOverlay === 'none') {
                    setOverlay('settings');
                } else if (activeOverlay !== 'dialogue') {
                    closeOverlay();
                }
                return;
            }

            if (
                activeOverlay === 'dialogue' ||
                activeOverlay === 'messages' ||
                activeOverlay === 'workstation_brief'
            ) {
                return;
            }

            if (e.key === 'c' || e.key === 'C') {
                e.preventDefault();
                toggleOverlay('profile');
            } else if (e.key === 'j' || e.key === 'J') {
                e.preventDefault();
                toggleOverlay('journal');
            } else if (e.key === 'i' || e.key === 'I') {
                e.preventDefault();
                toggleOverlay('inventory');
            } else if (e.key === 'k' || e.key === 'K') {
                e.preventDefault();
                toggleOverlay('skills');
            } else if (e.key === 'b' || e.key === 'B') {
                e.preventDefault();
                toggleOverlay('evidence');
            } else if (e.key === 'Tab') {
                e.preventDefault();
                toggleOverlay('objectives');
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [activeOverlay, toggleOverlay, setOverlay, closeOverlay]);

    return (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3">
            {/* Top compact HUD bar */}
            <div className="flex flex-wrap items-start justify-between gap-2">
                {/* Player Status & Current Location */}
                <div
                    data-testid="hud-player-card"
                    className="pointer-events-auto border border-teal/70 bg-midnight/90 px-3 py-2 text-cream shadow-lg backdrop-blur-xs"
                >
                    <div className="flex items-center gap-2.5">
                        <span className="font-pixel text-[11px] text-cream">{playerName}</span>
                        <span className="border border-amber/60 bg-amber/15 px-1.5 py-0.5 font-mono text-[10px] text-amber">
                            Lv. {level}
                        </span>
                        <span className="font-mono text-[10px] text-sand">{credits} Cr</span>
                        {skillPoints > 0 && (
                            <span
                                data-testid="hud-sp-badge"
                                className="border border-teal bg-teal/20 px-1 py-0.5 font-mono text-[9px] text-teal"
                            >
                                {skillPoints} SP
                            </span>
                        )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-teal">
                        <span>{careerDef.title}</span>
                        <span className="text-cream/40">•</span>
                        <span className="text-sand">{rank}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 w-28 overflow-hidden bg-slate">
                            <div
                                className="h-full bg-teal transition-all duration-300"
                                style={{ width: `${xpPercent}%` }}
                            />
                        </div>
                        <span data-testid="hud-xp" className="font-mono text-[10px] text-sand">
                            {xp}/{xpToNext} XP
                        </span>
                    </div>
                    <div
                        data-testid="hud-location"
                        className="mt-1.5 flex items-center gap-1 border-t border-cream/10 pt-1 font-mono text-[10px] text-amber"
                    >
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>{mapDef.displayName}</span>
                    </div>
                </div>

                {/* Quest + Quick Controls */}
                <div className="pointer-events-auto flex flex-col items-end gap-2">
                    <div
                        data-testid="hud-quest-card"
                        className="border border-teal/70 bg-midnight/90 px-3 py-2 text-right text-cream shadow-lg backdrop-blur-xs"
                    >
                        <div className="font-pixel text-[9px] text-amber">
                            QUEST: {trackedQuest.title}
                        </div>
                        <div className="mt-1 flex items-center justify-end gap-1.5 text-xs text-cream">
                            {nextObjective ? (
                                <>
                                    <Circle className="h-3 w-3 shrink-0 text-amber" />
                                    <span>{nextObjective.label}</span>
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="h-3 w-3 shrink-0 text-grass" />
                                    <span className="text-grass">All objectives complete</span>
                                </>
                            )}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-sand">
                            {completedForTracked}/{requiredObjectives.length} completed
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1">
                        <button
                            type="button"
                            onClick={() => toggleOverlay('profile')}
                            className="flex items-center gap-1 border border-cream/30 bg-midnight/90 px-2 py-1 font-mono text-[11px] text-cream transition hover:border-amber hover:text-amber"
                        >
                            <User className="h-3.5 w-3.5" />
                            <span>Profile [C]</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleOverlay('journal')}
                            className="flex items-center gap-1 border border-cream/30 bg-midnight/90 px-2 py-1 font-mono text-[11px] text-cream transition hover:border-teal hover:text-teal"
                        >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>Journal [J]</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleOverlay('inventory')}
                            className="flex items-center gap-1 border border-cream/30 bg-midnight/90 px-2 py-1 font-mono text-[11px] text-cream transition hover:border-teal hover:text-teal"
                        >
                            <Backpack className="h-3.5 w-3.5" />
                            <span>Bag [I]</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleOverlay('skills')}
                            className="flex items-center gap-1 border border-cream/30 bg-midnight/90 px-2 py-1 font-mono text-[11px] text-cream transition hover:border-teal hover:text-teal"
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Skills [K]</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleOverlay('evidence')}
                            className="flex items-center gap-1 border border-cream/30 bg-midnight/90 px-2 py-1 font-mono text-[11px] text-cream transition hover:border-amber hover:text-amber"
                        >
                            <FileSearch className="h-3.5 w-3.5" />
                            <span>Board [B]</span>
                        </button>
                        <button
                            type="button"
                            aria-label="Settings"
                            onClick={() => setOverlay('settings')}
                            className="flex items-center gap-1 border border-cream/30 bg-midnight/90 px-2 py-1 font-mono text-[11px] text-cream transition hover:border-amber hover:text-amber"
                        >
                            <Settings className="h-3.5 w-3.5" />
                            <span>[Esc]</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Toast & Subtle Bottom Controls Bar */}
            <div className="flex flex-col items-center gap-2">
                {toastMessage && (
                    <div
                        data-testid="hud-toast"
                        className="border border-amber bg-midnight/95 px-4 py-1.5 font-mono text-xs text-amber shadow-lg"
                    >
                        {toastMessage}
                    </div>
                )}

                {interactionPrompt && activeOverlay === 'none' && (
                    <div
                        data-testid="hud-interaction-prompt"
                        className="border border-teal bg-midnight/95 px-3 py-1 font-mono text-xs text-teal shadow"
                    >
                        Press <span className="font-bold text-cream">E</span> or{' '}
                        <span className="font-bold text-cream">Enter</span> —{' '}
                        {interactionPrompt.label}
                    </div>
                )}

                {activeOverlay === 'none' && (
                    <div className="bg-midnight/75 px-3 py-1 font-mono text-[10px] text-sand/85">
                        WASD / Arrows: Move • E / Enter: Interact • C: Profile • J: Journal • I: Bag
                        • K: Skills • B: Evidence • Esc: Pause
                    </div>
                )}
            </div>

            {/* Active Overlays */}
            <DialogueBox />
            <TraceOsMessagesModal />
            <ProfileModal />
            <JournalModal />
            <InventoryModal />
            <SkillTreeModal />
            <EvidenceBoardModal />
            <WorkstationBriefModal />
            <TraceOsDesktop />
            {activeOverlay === 'settings' && <SettingsModal inGame onClose={closeOverlay} />}
        </div>
    );
}
