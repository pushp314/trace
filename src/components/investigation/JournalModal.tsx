'use client';

import { CheckCircle2, Circle, X } from 'lucide-react';
import { OPENING_QUEST } from '@/content/quests/openingQuest';
import { useGameStore } from '@/stores/gameStore';

export function JournalModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const completedObjectives = useGameStore((s) => s.completedObjectives);
    const storyProgress = useGameStore((s) => s.storyProgress);
    const closeOverlay = useGameStore((s) => s.closeOverlay);

    const isOpen = activeOverlay === 'journal' || activeOverlay === 'objectives';
    if (!isOpen) return null;

    const isObjectivesFocus = activeOverlay === 'objectives';

    const notes: string[] = [];
    if (storyProgress.wokeUp) {
        notes.push(
            '08:12 AM — Woke up in Apartment 4B. Orientation at Acme Labs starts at 9:00 AM.',
        );
    }
    if (storyProgress.collectedId) {
        notes.push('Retrieved Acme Labs Employee ID from the bedroom nightstand.');
    }
    if (storyProgress.readMessages) {
        notes.push(
            'Received an encrypted message from "N": my brother\'s last program is still running inside Acme Labs.',
        );
    }
    if (storyProgress.talkedToCaretaker) {
        notes.push(
            'Spoke with Arthur Vance (Building Caretaker). He remembers my brother carrying network diagrams before disappearing.',
        );
    }
    if (storyProgress.leftApartment) {
        notes.push('Ready for Acme Labs orientation.');
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={isObjectivesFocus ? 'Case Objectives' : 'Investigator Journal'}
            data-testid="journal-modal"
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-midnight/80 p-4 backdrop-blur-xs"
        >
            <div className="w-full max-w-xl border-2 border-teal bg-slate p-6 text-cream shadow-2xl">
                <div className="mb-4 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div>
                        <h2 className="font-pixel text-sm text-amber">
                            {isObjectivesFocus ? 'CASE OBJECTIVES' : 'INVESTIGATOR JOURNAL'}
                        </h2>
                        <p className="mt-1 font-mono text-xs text-teal">
                            Active Quest: {OPENING_QUEST.title}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={closeOverlay}
                        aria-label="Close journal"
                        className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <p className="mb-4 text-xs leading-relaxed text-sand">{OPENING_QUEST.summary}</p>

                <div className="space-y-2 border border-cream/15 bg-midnight/65 p-3">
                    <div className="font-pixel text-[10px] text-teal">OBJECTIVES</div>
                    {OPENING_QUEST.objectives.map((obj) => {
                        const done = completedObjectives.includes(obj.id);
                        return (
                            <div
                                key={obj.id}
                                className={`flex items-start gap-2.5 border p-2.5 ${
                                    done
                                        ? 'border-grass/40 bg-forest/20 text-cream/75'
                                        : 'border-cream/15 bg-slate/60 text-cream'
                                }`}
                            >
                                {done ? (
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-grass" />
                                ) : (
                                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                                )}
                                <div className="flex-1">
                                    <div
                                        className={`text-xs font-semibold ${done ? 'line-through' : ''}`}
                                    >
                                        {obj.label}
                                    </div>
                                    {!done && (
                                        <div className="mt-0.5 text-[11px] text-sand">
                                            {obj.hint}
                                        </div>
                                    )}
                                </div>
                                <span className="font-mono text-[10px] text-amber">
                                    +{obj.xpReward} XP
                                </span>
                            </div>
                        );
                    })}
                </div>

                {!isObjectivesFocus && (
                    <div className="mt-4 border border-cream/15 bg-midnight/65 p-3">
                        <div className="mb-2 font-pixel text-[10px] text-amber">FIELD NOTES</div>
                        <ul className="space-y-1.5 text-xs text-cream/90">
                            {notes.map((line, i) => (
                                <li key={i} className="leading-relaxed">
                                    • {line}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="mt-4 flex justify-end">
                    <button
                        type="button"
                        onClick={closeOverlay}
                        className="border border-teal bg-teal/20 px-4 py-1.5 font-pixel text-[10px] text-teal transition hover:bg-teal hover:text-midnight"
                    >
                        CLOSE [Esc]
                    </button>
                </div>
            </div>
        </div>
    );
}
