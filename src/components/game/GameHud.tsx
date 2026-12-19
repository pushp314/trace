'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
    AlertTriangle,
    Backpack,
    BookOpen,
    CheckCircle2,
    Circle,
    Clock,
    Cloud,
    CloudOff,
    Compass,
    FileSearch,
    HardDrive,
    HelpCircle,
    MapPin,
    Maximize2,
    MessageSquare,
    MessageSquarePlus,
    Minimize2,
    Pause,
    Play,
    RefreshCw,
    Save,
    Settings,
    Sparkles,
    Speech,
    User,
    VolumeX,
} from 'lucide-react';
import { CAREERS } from '@/content/careers';
import { WORLD_MAPS } from '@/content/maps/worldMaps';
import { OPENING_QUEST, QUESTS_BY_ID } from '@/content/quests/openingQuest';
import { TraceOsMessagesModal } from '@/components/computer/TraceOsMessagesModal';
import { WorkstationBriefModal } from '@/components/computer/WorkstationBriefModal';
import { CitizenChatModal } from '@/components/dialogue/CitizenChatModal';
import { DialogueBox } from '@/components/dialogue/DialogueBox';
import { ChapterCompleteModal } from '@/components/game/ChapterCompleteModal';
import { DevDiagnosticsModal } from '@/components/game/DevDiagnosticsModal';
import { FeedbackModal } from '@/components/game/FeedbackModal';
import { HelpOnboardingModal } from '@/components/game/HelpOnboardingModal';
import { SettingsModal } from '@/components/game/SettingsModal';
import { ShopModal } from '@/components/game/ShopModal';
import { EvidenceBoardModal } from '@/components/investigation/EvidenceBoardModal';
import { InventoryModal } from '@/components/investigation/InventoryModal';
import { JournalModal } from '@/components/investigation/JournalModal';
import { ProfileModal } from '@/components/investigation/ProfileModal';
import { SkillTreeModal } from '@/components/investigation/SkillTreeModal';
import { formatWorldClock } from '@/features/living-world/WorldClock';
import { stopSpeechNarration } from '@/lib/audio/voice';
import {
    isFullscreenActive,
    isFullscreenSupported,
    toggleDocumentFullscreen,
} from '@/lib/ui/fullscreen';
import { useGameStore } from '@/stores/gameStore';

const TraceOsDesktop = dynamic(
    () => import('@/features/trace-os/desktop/TraceOsDesktop').then((mod) => mod.TraceOsDesktop),
    { ssr: false },
);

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
    const activeWorkstationId = useGameStore((s) => s.activeWorkstationId);
    const storyProgress = useGameStore((s) => s.storyProgress);
    const livingWorld = useGameStore((s) => s.livingWorld);
    const settings = useGameStore((s) => s.settings);
    const toastMessage = useGameStore((s) => s.toastMessage);
    const interactionPrompt = useGameStore((s) => s.interactionPrompt);
    const syncStatus = useGameStore((s) => s.syncStatus);
    const cloudRevision = useGameStore((s) => s.cloudRevision);
    const activeCloudCharacterId = useGameStore((s) => s.activeCloudCharacterId);

    const toggleOverlay = useGameStore((s) => s.toggleOverlay);
    const setOverlay = useGameStore((s) => s.setOverlay);
    const closeOverlay = useGameStore((s) => s.closeOverlay);
    const clearToast = useGameStore((s) => s.clearToast);
    const saveNow = useGameStore((s) => s.saveNow);
    const retryCloudSync = useGameStore((s) => s.retryCloudSync);
    const updateSettings = useGameStore((s) => s.updateSettings);
    const tickLivingWorld = useGameStore((s) => s.tickLivingWorld);
    const toggleWorldClockPaused = useGameStore((s) => s.toggleWorldClockPaused);
    const openCitizenChat = useGameStore((s) => s.openCitizenChat);

    const [fullscreen, setFullscreen] = useState(false);

    useEffect(() => {
        setFullscreen(isFullscreenActive());
        const onFs = () => setFullscreen(isFullscreenActive());
        document.addEventListener('fullscreenchange', onFs);
        return () => document.removeEventListener('fullscreenchange', onFs);
    }, []);

    // Lightweight Living World Clock scheduler (runs 1 game min every 2s * speed while exploring)
    useEffect(() => {
        if (livingWorld.clock.paused || activeOverlay !== 'none') return;
        const speed = settings.simulationSpeed ?? 1;
        const intervalMs = Math.max(
            400,
            Math.round((livingWorld.clock.secondsPerGameMinute * 1000) / speed),
        );
        const timer = window.setInterval(() => {
            tickLivingWorld(1);
        }, intervalMs);
        return () => window.clearInterval(timer);
    }, [
        livingWorld.clock.paused,
        livingWorld.clock.secondsPerGameMinute,
        activeOverlay,
        settings.simulationSpeed,
        tickLivingWorld,
    ]);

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
            } else if (e.key === 'l' || e.key === 'L') {
                e.preventDefault();
                if (activeOverlay === 'citizen_chat') {
                    closeOverlay();
                } else {
                    openCitizenChat('maya_chen');
                }
            } else if (e.key === 'F11') {
                e.preventDefault();
                void toggleDocumentFullscreen().then(setFullscreen);
            } else if (e.key === 'Tab') {
                e.preventDefault();
                toggleOverlay('objectives');
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [activeOverlay, toggleOverlay, setOverlay, closeOverlay, openCitizenChat]);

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
                        <span
                            data-testid="hud-funds-badge"
                            className="border border-teal/50 bg-[#0F1B23] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal"
                        >
                            {credits.toLocaleString()} NC
                        </span>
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
                        className="mt-1.5 flex items-center justify-between gap-2 border-t border-cream/10 pt-1 font-mono text-[10px] text-amber"
                    >
                        <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span>{mapDef.displayName}</span>
                        </span>
                    </div>
                    <div
                        data-testid="hud-world-clock"
                        className="mt-1 flex items-center justify-between gap-2 border-t border-cream/10 pt-1 font-mono text-[11px] text-teal"
                    >
                        <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span>{formatWorldClock(livingWorld.clock)}</span>
                        </span>
                        <button
                            type="button"
                            data-testid="hud-clock-toggle-btn"
                            onClick={toggleWorldClockPaused}
                            aria-label={
                                livingWorld.clock.paused
                                    ? 'Resume world clock'
                                    : 'Pause world clock'
                            }
                            className="flex items-center gap-1 border border-cream/25 bg-slate/80 px-1.5 py-0.5 text-[10px] text-cream hover:border-amber hover:text-amber"
                        >
                            {livingWorld.clock.paused ? (
                                <>
                                    <Play className="h-2.5 w-2.5" /> Resume
                                </>
                            ) : (
                                <>
                                    <Pause className="h-2.5 w-2.5" /> Pause
                                </>
                            )}
                        </button>
                    </div>
                    <div
                        data-testid="hud-sync-status"
                        className="mt-1 flex items-center justify-between gap-2 border-t border-cream/10 pt-1 font-mono text-[10px]"
                    >
                        {syncStatus === 'syncing' ? (
                            <span className="flex items-center gap-1 text-teal">
                                <RefreshCw className="h-3 w-3 animate-spin" />
                                Synchronizing...
                            </span>
                        ) : syncStatus === 'synced' && activeCloudCharacterId ? (
                            <span className="flex items-center gap-1 text-grass">
                                <Cloud className="h-3 w-3" />
                                Cloud save complete (r{cloudRevision})
                            </span>
                        ) : syncStatus === 'offline' ? (
                            <button
                                type="button"
                                onClick={() => void retryCloudSync()}
                                className="flex items-center gap-1 text-amber hover:underline"
                            >
                                <CloudOff className="h-3 w-3" />
                                Offline • Saved locally (Retry)
                            </button>
                        ) : syncStatus === 'conflict' ? (
                            <span className="flex items-center gap-1 text-amber">
                                <AlertTriangle className="h-3 w-3" />
                                Conflict detected
                            </span>
                        ) : syncStatus === 'error' ? (
                            <button
                                type="button"
                                onClick={() => void retryCloudSync()}
                                className="flex items-center gap-1 text-amber hover:underline"
                            >
                                <AlertTriangle className="h-3 w-3" />
                                Save failed (Retry)
                            </button>
                        ) : (
                            <span className="flex items-center gap-1 text-sand/85">
                                <HardDrive className="h-3 w-3" />
                                Saved locally
                            </span>
                        )}
                        <button
                            type="button"
                            data-testid="hud-save-btn"
                            onClick={() => saveNow()}
                            className="flex items-center gap-1 border border-cream/25 bg-slate/80 px-1.5 py-0.5 text-[9px] text-cream hover:border-teal hover:text-teal"
                        >
                            <Save className="h-2.5 w-2.5" />
                            Save
                        </button>
                    </div>
                </div>

                {/* Quest + Visible CTA Navigation + Quick Controls */}
                <div className="pointer-events-none flex max-w-[540px] flex-col items-end gap-2">
                    <div
                        data-testid="hud-quest-card"
                        className="pointer-events-auto max-w-sm border-2 border-teal/80 bg-[#0F1C24]/92 px-3.5 py-2.5 text-right text-cream shadow-xl backdrop-blur-xs"
                    >
                        <div className="font-sans text-xs font-extrabold tracking-wide text-amber uppercase">
                            QUEST: {trackedQuest.title}
                        </div>
                        <div className="mt-1 flex items-center justify-end gap-1.5 text-sm font-semibold text-cream">
                            {nextObjective ? (
                                <>
                                    <Circle className="h-3.5 w-3.5 shrink-0 text-amber" />
                                    <span>{nextObjective.label}</span>
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-grass" />
                                    <span className="text-grass">All objectives complete</span>
                                </>
                            )}
                        </div>
                        {nextObjective?.hint && (
                            <div className="mt-1 font-sans text-xs leading-snug text-teal">
                                {nextObjective.hint}
                            </div>
                        )}
                        <div className="mt-2 flex flex-wrap items-center justify-end gap-2 border-t border-cream/15 pt-2">
                            <span className="font-mono text-xs text-sand">
                                {completedForTracked}/{requiredObjectives.length} completed
                            </span>
                            <button
                                type="button"
                                data-testid="hud-route-guide-cta"
                                onClick={() => setOverlay('journal')}
                                className="flex items-center gap-1 border border-teal bg-teal/20 px-2.5 py-1 font-sans text-xs font-bold text-teal transition hover:bg-teal hover:text-midnight"
                            >
                                <Compass className="h-3.5 w-3.5" />
                                <span>Open Route Map</span>
                            </button>
                            {skillPoints > 0 && (
                                <button
                                    type="button"
                                    data-testid="hud-spend-sp-cta"
                                    onClick={() => setOverlay('skills')}
                                    className="flex items-center gap-1 border border-amber bg-amber px-2.5 py-1 font-sans text-xs font-bold text-midnight transition hover:bg-cream"
                                >
                                    <Sparkles className="h-3.5 w-3.5" />
                                    <span>Spend {skillPoints} SP</span>
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
                        {storyProgress.completedAlphaCampaign && (
                            <button
                                type="button"
                                data-testid="hud-alpha-debrief-btn"
                                onClick={() => setOverlay('chapter_complete')}
                                className="flex items-center gap-1 border-2 border-amber bg-amber px-2.5 py-1 font-sans text-xs font-extrabold text-midnight transition hover:bg-cream"
                            >
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>ALPHA DEBRIEF</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => toggleOverlay('profile')}
                            className="flex items-center gap-1 border border-cream/35 bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-amber hover:text-amber"
                        >
                            <User className="h-3.5 w-3.5" />
                            <span>Profile [C]</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleOverlay('journal')}
                            className="flex items-center gap-1 border border-cream/35 bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-teal hover:text-teal"
                        >
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>Journal [J]</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleOverlay('inventory')}
                            className="flex items-center gap-1 border border-cream/35 bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-teal hover:text-teal"
                        >
                            <Backpack className="h-3.5 w-3.5" />
                            <span>Bag [I]</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleOverlay('skills')}
                            className="flex items-center gap-1 border border-cream/35 bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-teal hover:text-teal"
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Skills [K]</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => toggleOverlay('evidence')}
                            className="flex items-center gap-1 border border-cream/35 bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-amber hover:text-amber"
                        >
                            <FileSearch className="h-3.5 w-3.5" />
                            <span>Board [B]</span>
                        </button>
                        <button
                            type="button"
                            data-testid="hud-citizens-btn"
                            onClick={() => openCitizenChat('maya_chen')}
                            className="flex items-center gap-1 border border-cream/35 bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium text-teal transition hover:border-amber hover:text-amber"
                        >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>Citizens [L]</span>
                        </button>
                        <button
                            type="button"
                            data-testid="hud-voice-btn"
                            aria-label="Toggle voice read aloud"
                            onClick={() => {
                                const next = !(settings.voiceNarrationEnabled !== false);
                                if (!next) stopSpeechNarration();
                                updateSettings({ voiceNarrationEnabled: next });
                            }}
                            className={`flex items-center gap-1 border bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium transition ${
                                settings.voiceNarrationEnabled !== false
                                    ? 'border-teal/70 text-teal hover:border-amber hover:text-amber'
                                    : 'border-cream/35 text-sand hover:border-teal'
                            }`}
                        >
                            {settings.voiceNarrationEnabled !== false ? (
                                <Speech className="h-3.5 w-3.5" />
                            ) : (
                                <VolumeX className="h-3.5 w-3.5" />
                            )}
                            <span>Voice</span>
                        </button>
                        {isFullscreenSupported() && (
                            <button
                                type="button"
                                data-testid="hud-fullscreen-btn"
                                aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                                onClick={async () => {
                                    const next = await toggleDocumentFullscreen();
                                    setFullscreen(next);
                                }}
                                className={`flex items-center gap-1 border px-2.5 py-1 font-sans text-xs font-semibold transition ${
                                    fullscreen
                                        ? 'border-amber bg-amber text-midnight'
                                        : 'border-teal/70 bg-[#0F1C24]/92 text-teal hover:bg-teal hover:text-midnight'
                                }`}
                            >
                                {fullscreen ? (
                                    <Minimize2 className="h-3.5 w-3.5" />
                                ) : (
                                    <Maximize2 className="h-3.5 w-3.5" />
                                )}
                                <span>{fullscreen ? 'Exit Full' : 'Fullscreen'}</span>
                            </button>
                        )}
                        <button
                            type="button"
                            data-testid="hud-help-btn"
                            aria-label="Field Guide & Controls"
                            onClick={() => toggleOverlay('help')}
                            className="flex items-center gap-1 border border-cream/35 bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-amber hover:text-amber"
                        >
                            <HelpCircle className="h-3.5 w-3.5" />
                            <span>Help</span>
                        </button>
                        <button
                            type="button"
                            data-testid="hud-feedback-btn"
                            aria-label="Send Beta Feedback"
                            onClick={() => toggleOverlay('feedback')}
                            className="flex items-center gap-1 border border-teal/55 bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium text-teal transition hover:border-amber hover:text-amber"
                        >
                            <MessageSquarePlus className="h-3.5 w-3.5" />
                            <span>Feedback</span>
                        </button>
                        <button
                            type="button"
                            aria-label="Settings"
                            onClick={() => setOverlay('settings')}
                            className="flex items-center gap-1 border border-cream/35 bg-[#0F1C24]/92 px-2.5 py-1 font-sans text-xs font-medium text-cream transition hover:border-amber hover:text-amber"
                        >
                            <Settings className="h-3.5 w-3.5" />
                            <span>Menu [Esc]</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Toast & Crystal-Clear Bottom Prompt & Controls Bar */}
            <div className="flex flex-col items-center gap-2">
                {toastMessage && (
                    <div
                        data-testid="hud-toast"
                        className="border-2 border-amber bg-[#0F1C24]/95 px-4 py-1.5 font-sans text-sm font-semibold text-amber shadow-lg"
                    >
                        {toastMessage}
                    </div>
                )}

                {interactionPrompt && activeOverlay === 'none' && (
                    <div
                        data-testid="hud-interaction-prompt"
                        className="flex items-center gap-2 border-2 border-amber bg-[#0F1C24]/95 px-4 py-2 font-sans text-sm font-semibold text-cream shadow-[0_8px_24px_rgba(0,0,0,0.75)]"
                    >
                        <span>Press</span>
                        <kbd className="border border-cream bg-amber px-2 py-0.5 font-sans text-sm font-extrabold text-midnight shadow-xs">
                            E
                        </kbd>
                        <span className="text-sand">or</span>
                        <kbd className="border border-cream/50 bg-[#223642] px-2 py-0.5 font-sans text-xs font-bold text-cream">
                            Enter
                        </kbd>
                        <span className="text-teal">— {interactionPrompt.label}</span>
                    </div>
                )}

                {activeOverlay === 'none' && (
                    <div className="border border-cream/15 bg-[#0F1C24]/88 px-3.5 py-1 font-sans text-xs text-sand">
                        <span className="hidden lg:inline">
                            WASD / Arrows: Move •{' '}
                            <strong className="text-amber">E / Enter: Interact</strong> • C: Profile
                            • J: Journal / Map • I: Bag • K: Skills • B: Evidence • F11: Fullscreen
                            • Esc: Pause
                        </span>
                        <span className="lg:hidden">
                            Desktop viewport (1280x720+) &amp; keyboard recommended for full
                            gameplay.
                        </span>
                    </div>
                )}
            </div>

            {/* Active Overlays */}
            <DialogueBox />
            <TraceOsMessagesModal />
            {activeOverlay === 'profile' && <ProfileModal />}
            {(activeOverlay === 'journal' || activeOverlay === 'objectives') && <JournalModal />}
            {activeOverlay === 'inventory' && <InventoryModal />}
            {activeOverlay === 'skills' && <SkillTreeModal />}
            {activeOverlay === 'evidence' && <EvidenceBoardModal />}
            <WorkstationBriefModal />
            {activeOverlay === 'trace_os' && activeWorkstationId && <TraceOsDesktop />}
            {activeOverlay === 'citizen_chat' && <CitizenChatModal />}
            <ShopModal />
            {activeOverlay === 'chapter_complete' && <ChapterCompleteModal />}
            {activeOverlay === 'help' && (
                <HelpOnboardingModal
                    onClose={closeOverlay}
                    onOpenFeedback={() => setOverlay('feedback')}
                />
            )}
            {activeOverlay === 'feedback' && <FeedbackModal onClose={closeOverlay} />}
            {process.env.NODE_ENV === 'development' && <DevDiagnosticsModal />}
            {activeOverlay === 'settings' && <SettingsModal inGame onClose={closeOverlay} />}
        </div>
    );
}
