'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { resolveNodeChoices } from '@/game/systems/DialogueEngine';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { useGameStore } from '@/stores/gameStore';

export function DialogueBox() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const activeDialogue = useGameStore((s) => s.activeDialogue);
    const currentDialogueNodeId = useGameStore((s) => s.currentDialogueNodeId);
    const career = useGameStore((s) => s.career);
    const completedObjectives = useGameStore((s) => s.completedObjectives);
    const collectedItems = useGameStore((s) => s.collectedItems);
    const discoveredLocations = useGameStore((s) => s.discoveredLocations);
    const storyProgress = useGameStore((s) => s.storyProgress);
    const selectedChoices = useGameStore((s) => s.selectedChoices);
    const settings = useGameStore((s) => s.settings);
    const advanceDialogue = useGameStore((s) => s.advanceDialogue);
    const selectDialogueChoice = useGameStore((s) => s.selectDialogueChoice);

    const node =
        activeOverlay === 'dialogue' && activeDialogue && currentDialogueNodeId
            ? activeDialogue.nodes[currentDialogueNodeId]
            : null;

    const [revealedCount, setRevealedCount] = useState(0);

    const fullText = node?.text ?? '';
    const isComplete = !settings.typewriterEnabled || revealedCount >= fullText.length;

    useEffect(() => {
        if (!node) {
            setRevealedCount(0);
            return;
        }
        if (!settings.typewriterEnabled) {
            setRevealedCount(node.text.length);
            return;
        }
        setRevealedCount(0);
        const intervalMs = settings.textSpeed === 'fast' ? 8 : 20;
        const id = window.setInterval(() => {
            setRevealedCount((prev) => {
                if (prev >= node.text.length) {
                    window.clearInterval(id);
                    return prev;
                }
                return prev + 1;
            });
        }, intervalMs);

        return () => window.clearInterval(id);
    }, [node, settings.typewriterEnabled, settings.textSpeed]);

    const choices = useMemo(
        () =>
            node
                ? resolveNodeChoices(node, {
                      career,
                      completedObjectives,
                      collectedItems,
                      discoveredLocations,
                      storyProgress,
                      selectedChoices,
                  })
                : [],
        [
            node,
            career,
            completedObjectives,
            collectedItems,
            discoveredLocations,
            storyProgress,
            selectedChoices,
        ],
    );

    const handleAdvanceOrFinishTyping = () => {
        if (!node) return;
        if (!isComplete) {
            setRevealedCount(node.text.length);
            return;
        }
        if (choices.length === 0) {
            advanceDialogue();
        }
    };

    const latestRef = useRef({
        node,
        isComplete,
        choices,
        advanceDialogue,
        selectDialogueChoice,
    });
    latestRef.current = {
        node,
        isComplete,
        choices,
        advanceDialogue,
        selectDialogueChoice,
    };

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const {
                node: curNode,
                isComplete: doneTyping,
                choices: curChoices,
                advanceDialogue: advance,
                selectDialogueChoice: choose,
            } = latestRef.current;
            if (!curNode) return;

            if (e.key === 'e' || e.key === 'E' || e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                if (!doneTyping) {
                    setRevealedCount(curNode.text.length);
                    return;
                }
                if (curChoices.length === 0) {
                    advance();
                }
                return;
            }

            if (doneTyping && curChoices.length > 0) {
                const num = Number(e.key);
                if (num >= 1 && num <= curChoices.length) {
                    e.preventDefault();
                    e.stopPropagation();
                    choose(curChoices[num - 1]);
                }
            }
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, []);

    if (!node) return null;

    const displayedText = isComplete ? fullText : fullText.slice(0, revealedCount);
    const hasChoices = choices.length > 0;
    const portraitUrl = node.portrait ?? '/assets/portraits/portrait-system.png';

    return (
        <div
            role="dialog"
            aria-label="Dialogue"
            data-testid="dialogue-box"
            className="pointer-events-auto fixed inset-x-0 bottom-4 z-40 mx-auto w-[min(800px,calc(100%-2rem))]"
        >
            <div
                onClick={() => {
                    if (!isComplete) setRevealedCount(fullText.length);
                }}
                className="flex flex-col gap-3 border-2 border-teal bg-midnight/95 p-4 text-cream shadow-[0_12px_40px_rgba(0,0,0,0.65)] sm:flex-row sm:items-start"
            >
                {/* Pixel Character Portrait */}
                <div className="flex shrink-0 items-center gap-3 sm:block">
                    <div className="h-16 w-16 overflow-hidden border-2 border-amber/70 bg-slate sm:h-20 sm:w-20">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={resolveAssetUrl(portraitUrl)}
                            alt={node.speaker}
                            className="pixelated h-full w-full object-cover"
                        />
                    </div>
                    <div className="sm:hidden">
                        <div className="font-pixel text-xs text-amber">{node.speaker}</div>
                        {node.speakerRole && (
                            <div className="mt-0.5 font-mono text-[11px] text-teal">
                                {node.speakerRole}
                            </div>
                        )}
                    </div>
                </div>

                {/* Text & Choices */}
                <div className="min-w-0 flex-1">
                    <div className="mb-2 hidden items-baseline justify-between gap-2 border-b border-cream/15 pb-1.5 sm:flex">
                        <div className="flex items-baseline gap-2.5">
                            <span className="font-pixel text-xs text-amber">{node.speaker}</span>
                            {node.speakerRole && (
                                <span className="font-mono text-[11px] text-teal">
                                    {node.speakerRole}
                                </span>
                            )}
                        </div>
                        <span className="font-mono text-[10px] text-sand/75">
                            {!isComplete
                                ? '[E / Click] Skip'
                                : hasChoices
                                  ? '[1-2 / Click] Choose'
                                  : '[E / Enter] Continue'}
                        </span>
                    </div>

                    <p className="min-h-[3.25rem] text-sm leading-relaxed text-cream sm:text-[15px]">
                        {displayedText}
                    </p>

                    {isComplete && hasChoices ? (
                        <div className="mt-3 flex flex-col gap-2">
                            {choices.map((choice, idx) => (
                                <button
                                    key={`${node.id}-choice-${idx}`}
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        selectDialogueChoice(choice);
                                    }}
                                    className="flex items-center gap-2 border border-teal/55 bg-slate/90 px-3 py-2 text-left text-xs font-medium text-cream transition hover:border-amber hover:bg-teal/20 hover:text-amber"
                                >
                                    <span className="font-mono text-[10px] text-amber">
                                        [{idx + 1}]
                                    </span>
                                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-teal" />
                                    <span>{choice.label}</span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="mt-3 flex justify-end">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleAdvanceOrFinishTyping();
                                }}
                                className="flex items-center gap-1 border border-teal bg-teal/20 px-3 py-1 font-pixel text-[10px] text-teal transition hover:bg-teal hover:text-midnight"
                            >
                                {!isComplete ? 'SKIP' : node.nextNodeId ? 'NEXT' : 'CLOSE'}
                                <ChevronRight className="h-3 w-3" />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
