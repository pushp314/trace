'use client';

import { useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { useGameStore } from '@/stores/gameStore';

export function DialogueBox() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const activeDialogue = useGameStore((s) => s.activeDialogue);
    const currentDialogueNodeId = useGameStore((s) => s.currentDialogueNodeId);
    const advanceDialogue = useGameStore((s) => s.advanceDialogue);
    const selectDialogueChoice = useGameStore((s) => s.selectDialogueChoice);

    const node =
        activeOverlay === 'dialogue' && activeDialogue && currentDialogueNodeId
            ? activeDialogue.nodes[currentDialogueNodeId]
            : null;

    useEffect(() => {
        if (!node) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'e' || e.key === 'E' || e.key === 'Enter' || e.key === ' ') {
                if (!node.choices || node.choices.length === 0) {
                    e.preventDefault();
                    e.stopPropagation();
                    advanceDialogue();
                }
            }
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [node, advanceDialogue]);

    if (!node) return null;

    const hasChoices = Boolean(node.choices && node.choices.length > 0);

    return (
        <div
            role="dialog"
            aria-label="Dialogue"
            data-testid="dialogue-box"
            className="pointer-events-auto fixed inset-x-0 bottom-4 z-40 mx-auto w-[min(760px,calc(100%-2rem))]"
        >
            <div className="border-2 border-teal bg-midnight/95 p-4 text-cream shadow-2xl">
                <div className="mb-2 flex items-baseline justify-between gap-2 border-b border-cream/15 pb-1.5">
                    <div className="flex items-baseline gap-2.5">
                        <span className="font-pixel text-xs text-amber">{node.speaker}</span>
                        {node.speakerRole && (
                            <span className="font-mono text-[11px] text-teal">
                                {node.speakerRole}
                            </span>
                        )}
                    </div>
                    {!hasChoices && (
                        <span className="font-mono text-[10px] text-sand/75">
                            [E / Enter] Continue
                        </span>
                    )}
                </div>

                <p className="text-sm leading-relaxed text-cream sm:text-[15px]">{node.text}</p>

                {hasChoices ? (
                    <div className="mt-3 flex flex-col gap-2">
                        {node.choices!.map((choice, idx) => (
                            <button
                                key={`${node.id}-choice-${idx}`}
                                type="button"
                                onClick={() => selectDialogueChoice(choice)}
                                className="flex items-center gap-2 border border-teal/50 bg-slate/90 px-3 py-2 text-left text-xs font-medium text-cream transition hover:border-amber hover:bg-teal/20 hover:text-amber"
                            >
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-teal" />
                                <span>{choice.label}</span>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="mt-3 flex justify-end">
                        <button
                            type="button"
                            onClick={advanceDialogue}
                            className="flex items-center gap-1 border border-teal bg-teal/20 px-3 py-1 font-pixel text-[10px] text-teal transition hover:bg-teal hover:text-midnight"
                        >
                            {node.nextNodeId ? 'NEXT' : 'CLOSE'}
                            <ChevronRight className="h-3 w-3" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
