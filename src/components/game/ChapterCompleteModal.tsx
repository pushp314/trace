'use client';

import { Award, CheckCircle2 } from 'lucide-react';
import { CAREERS } from '@/content/careers';
import { OPENING_QUEST } from '@/content/quests/openingQuest';
import { useGameStore } from '@/stores/gameStore';

export function ChapterCompleteModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const playerName = useGameStore((s) => s.playerName);
    const career = useGameStore((s) => s.career);
    const level = useGameStore((s) => s.level);
    const xp = useGameStore((s) => s.xp);
    const closeOverlay = useGameStore((s) => s.closeOverlay);
    const returnToMenu = useGameStore((s) => s.returnToMenu);

    if (activeOverlay !== 'chapter_complete') return null;

    const careerDef = CAREERS[career];

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Quest Complete"
            data-testid="chapter-complete-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-midnight/85 p-4 backdrop-blur-xs"
        >
            <div className="w-full max-w-lg border-2 border-amber bg-slate p-6 text-cream shadow-2xl">
                <div className="mb-4 flex items-center gap-3 border-b border-cream/20 pb-3">
                    <Award className="h-6 w-6 text-amber" />
                    <div>
                        <div className="font-pixel text-[10px] text-teal">QUEST COMPLETED</div>
                        <h2 className="font-pixel text-base text-amber">{OPENING_QUEST.title}</h2>
                    </div>
                </div>

                <p className="text-sm leading-relaxed text-cream/95">
                    {playerName}, with your Acme Labs badge secured and N’s warning fresh in mind,
                    you step out of Apartment 4B toward the Nova City streetcar—and whatever waits
                    inside the <span className="text-teal">{careerDef.department}</span>.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 border border-cream/15 bg-midnight/70 p-3 text-xs">
                    <div>
                        <span className="text-sand">Career:</span>{' '}
                        <span className="font-semibold text-cream">{careerDef.title}</span>
                    </div>
                    <div>
                        <span className="text-sand">Progress:</span>{' '}
                        <span className="font-mono font-semibold text-amber">
                            Lv. {level} ({xp} XP)
                        </span>
                    </div>
                </div>

                <div className="mt-3 space-y-1.5 border border-grass/40 bg-forest/20 p-3 text-xs">
                    {OPENING_QUEST.objectives.map((o) => (
                        <div key={o.id} className="flex items-center gap-2 text-cream">
                            <CheckCircle2 className="h-3.5 w-3.5 text-grass" />
                            <span>{o.label}</span>
                        </div>
                    ))}
                </div>

                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={closeOverlay}
                        className="border border-cream/35 bg-midnight px-4 py-2 font-pixel text-[10px] text-cream transition hover:border-teal hover:text-teal"
                    >
                        CONTINUE EXPLORING
                    </button>
                    <button
                        type="button"
                        onClick={returnToMenu}
                        className="border border-teal bg-teal px-4 py-2 font-pixel text-[10px] text-midnight transition hover:border-amber hover:bg-amber"
                    >
                        MAIN MENU
                    </button>
                </div>
            </div>
        </div>
    );
}
