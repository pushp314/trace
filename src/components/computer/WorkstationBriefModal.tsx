'use client';

import { CheckCircle2, Clock, Terminal, X } from 'lucide-react';
import { CAREERS, MISSIONS } from '@/content/careers';
import { QUESTS_BY_ID } from '@/content/quests/openingQuest';
import { useGameStore } from '@/stores/gameStore';

export function WorkstationBriefModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const career = useGameStore((s) => s.career);
    const playerName = useGameStore((s) => s.playerName);
    const level = useGameStore((s) => s.level);
    const totalXp = useGameStore((s) => s.totalXp);
    const completedObjectives = useGameStore((s) => s.completedObjectives);
    const closeOverlay = useGameStore((s) => s.closeOverlay);
    const setOverlay = useGameStore((s) => s.setOverlay);

    if (activeOverlay !== 'workstation_brief') return null;

    const careerDef = CAREERS[career];
    const mission = career === 'python_engineer' ? MISSIONS.py_001 : MISSIONS.sec_001;
    const careerQuest = QUESTS_BY_ID[mission.id];

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Assigned Workstation Briefing"
            data-testid="workstation-brief-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-midnight/85 p-4 backdrop-blur-xs"
        >
            <div className="w-full max-w-xl border-2 border-teal bg-slate p-6 text-cream shadow-2xl">
                <div className="mb-4 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div className="flex items-center gap-2.5">
                        <Terminal className="h-5 w-5 text-teal" />
                        <div>
                            <div className="font-pixel text-[10px] text-amber">
                                ASSIGNED WORKSTATION • {mission.workstationLocation}
                            </div>
                            <h2 className="mt-0.5 font-pixel text-sm text-cream">
                                {mission.code} — {mission.title}
                            </h2>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={closeOverlay}
                        aria-label="Close workstation briefing"
                        className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2 border border-grass/50 bg-forest/25 px-3 py-2 text-xs text-cream">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-grass" />
                        <span>
                            Quest <strong>A New Beginning</strong> completed! ({playerName} •{' '}
                            {careerDef.title} • Lv. {level}, {totalXp} Total XP)
                        </span>
                    </div>

                    <div className="border border-cream/15 bg-midnight/75 p-4">
                        <div className="font-pixel text-[10px] text-teal">MISSION BRIEFING</div>
                        <p className="mt-2 text-xs leading-relaxed text-cream/95">
                            {mission.summary}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-sand">{mission.context}</p>
                        <div className="mt-3 font-mono text-[11px] text-amber">
                            Assigned by: {mission.assignedBy} • Planned Reward: +150 XP, +250
                            Credits
                        </div>
                    </div>

                    {careerQuest && (
                        <div className="border border-cream/15 bg-midnight/65 p-3">
                            <div className="mb-2 font-pixel text-[9px] text-amber">
                                {mission.code} MISSION OBJECTIVES
                            </div>
                            <div className="space-y-1">
                                {careerQuest.objectives.map((obj) => {
                                    const done = completedObjectives.includes(obj.id);
                                    return (
                                        <div
                                            key={obj.id}
                                            className="flex items-center gap-2 font-mono text-[11px]"
                                        >
                                            {done ? (
                                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-grass" />
                                            ) : (
                                                <Clock className="h-3.5 w-3.5 shrink-0 text-sand/70" />
                                            )}
                                            <span
                                                className={
                                                    done ? 'text-grass line-through' : 'text-sand'
                                                }
                                            >
                                                {obj.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-5 flex flex-wrap justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setOverlay('evidence')}
                        className="border border-amber bg-amber/20 px-4 py-2 font-pixel text-[10px] text-amber transition hover:bg-amber hover:text-midnight"
                    >
                        EVIDENCE BOARD
                    </button>
                    <button
                        type="button"
                        onClick={closeOverlay}
                        className="border border-teal bg-teal px-5 py-2 font-pixel text-[10px] text-midnight transition hover:border-amber hover:bg-amber"
                    >
                        CONTINUE EXPLORING
                    </button>
                </div>
            </div>
        </div>
    );
}
