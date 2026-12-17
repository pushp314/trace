'use client';

import { CheckCircle2, Circle, Compass, MapPin } from 'lucide-react';
import { WORLD_MAPS } from '@/content/maps/worldMaps';
import { QUESTS_BY_ID, QUESTS_CATALOG } from '@/content/quests/questsCatalog';
import { evaluateQuestState } from '@/game/systems/QuestEngine';
import { useGameStore } from '@/stores/gameStore';

export function JournalApp() {
    const career = useGameStore((s) => s.career);
    const currentMap = useGameStore((s) => s.currentMap);
    const discoveredLocations = useGameStore((s) => s.discoveredLocations);
    const trackedQuestId = useGameStore((s) => s.trackedQuestId);
    const completedObjectives = useGameStore((s) => s.completedObjectives);
    const completedMissions = useGameStore((s) => s.completedMissions);
    const questStates = useGameStore((s) => s.questStates);
    const unlockedMissions = useGameStore((s) => s.unlockedMissions);
    const setTrackedQuest = useGameStore((s) => s.setTrackedQuest);

    const tracked = QUESTS_BY_ID[trackedQuestId] ?? QUESTS_CATALOG[0];
    const evals = QUESTS_CATALOG.filter(
        (q) => !q.careerRequirement || q.careerRequirement === career,
    ).map((q) =>
        evaluateQuestState(q, {
            career,
            completedObjectives,
            completedMissions,
            questStates,
            unlockedMissions,
        }),
    );

    return (
        <div
            data-testid="trace-os-journal"
            className="h-full min-h-0 space-y-4 overflow-y-auto bg-midnight/75 p-4 text-cream"
        >
            <div className="border border-teal/50 bg-slate/50 p-3">
                <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-pixel text-[10px] text-amber">
                        <Compass className="h-4 w-4" />
                        TRACKED QUEST: {tracked.title}
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[11px] text-teal">
                        <MapPin className="h-3.5 w-3.5" />
                        {WORLD_MAPS[currentMap].displayName}
                    </span>
                </div>
                <div className="mt-2 space-y-1">
                    {tracked.objectives.map((obj) => {
                        const done = completedObjectives.includes(obj.id);
                        return (
                            <div key={obj.id} className="flex items-center gap-2 font-mono text-xs">
                                {done ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-grass" />
                                ) : (
                                    <Circle className="h-3.5 w-3.5 text-amber" />
                                )}
                                <span className={done ? 'text-grass line-through' : 'text-cream'}>
                                    {obj.label}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div>
                <div className="mb-2 font-pixel text-[10px] text-teal">
                    ALL CAREER &amp; STORY QUESTS
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                    {evals.map((entry) => (
                        <div
                            key={entry.quest.id}
                            className="flex flex-col justify-between border border-cream/15 bg-midnight p-2.5 text-xs"
                        >
                            <div>
                                <div className="flex justify-between font-mono text-[10px] text-amber">
                                    <span>{entry.quest.code ?? entry.quest.category}</span>
                                    <span className="uppercase">{entry.state}</span>
                                </div>
                                <div className="mt-0.5 font-semibold">{entry.quest.title}</div>
                            </div>
                            <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-sand">
                                <span>
                                    {entry.completedCount}/{entry.totalCount} objectives
                                </span>
                                {trackedQuestId !== entry.quest.id && entry.state !== 'locked' && (
                                    <button
                                        type="button"
                                        onClick={() => setTrackedQuest(entry.quest.id)}
                                        className="border border-teal/60 px-2 py-0.5 text-teal hover:bg-teal hover:text-midnight"
                                    >
                                        Track
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="font-mono text-[11px] text-sand">
                Locations Discovered:{' '}
                {discoveredLocations.map((id) => WORLD_MAPS[id].displayName).join(' • ')}
            </div>
        </div>
    );
}
