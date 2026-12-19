'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Volume2, VolumeX } from 'lucide-react';
import { resolveNodeChoices } from '@/game/systems/DialogueEngine';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { speakNarration, stopSpeechNarration } from '@/lib/audio/voice';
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
    const updateSettings = useGameStore((s) => s.updateSettings);

    const node =
        activeOverlay === 'dialogue' && activeDialogue && currentDialogueNodeId
            ? activeDialogue.nodes[currentDialogueNodeId]
            : null;

    const [revealedCount, setRevealedCount] = useState(0);

    const fullText = node?.text ?? '';
    const isComplete = !settings.typewriterEnabled || revealedCount >= fullText.length;
    const voiceEnabled = settings.voiceNarrationEnabled !== false;

    useEffect(() => {
        if (!node) {
            stopSpeechNarration();
            return;
        }
        if (voiceEnabled && settings.sfxEnabled) {
            speakNarration(`${node.speaker} says: ${node.text}`, {
                speaker: node.speaker,
                fast: settings.textSpeed === 'fast',
                volume: settings.voiceVolume ?? 0.9,
                rate: settings.voiceRate ?? 1.0,
                voiceUri: settings.preferredVoiceUri,
            });
        } else {
            stopSpeechNarration();
        }
        return () => stopSpeechNarration();
    }, [
        node,
        voiceEnabled,
        settings.sfxEnabled,
        settings.textSpeed,
        settings.voiceVolume,
        settings.voiceRate,
        settings.preferredVoiceUri,
    ]);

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
            className="pointer-events-auto fixed inset-x-0 bottom-4 z-40 mx-auto w-[min(860px,calc(100%-2rem))]"
        >
            <div
                onClick={() => {
                    if (!isComplete) setRevealedCount(fullText.length);
                }}
                className="flex flex-col gap-4 border-2 border-teal bg-[#0F1C24]/95 p-5 text-cream shadow-[0_16px_48px_rgba(0,0,0,0.75)] sm:flex-row sm:items-start"
            >
                {/* Pixel Character Portrait */}
                <div className="flex shrink-0 items-center gap-3 sm:block">
                    <div className="h-16 w-16 overflow-hidden border-2 border-amber/80 bg-[#1B2F3A] sm:h-20 sm:w-20">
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
                            <div className="mt-1 font-sans text-xs font-medium text-teal">
                                {node.speakerRole}
                            </div>
                        )}
                    </div>
                </div>

                {/* Text & Choices */}
                <div className="min-w-0 flex-1">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-cream/20 pb-2">
                        <div className="hidden items-baseline gap-2.5 sm:flex">
                            <span className="font-pixel text-xs text-amber">{node.speaker}</span>
                            {node.speakerRole && (
                                <span className="font-sans text-xs font-medium text-teal">
                                    {node.speakerRole}
                                </span>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                data-testid="dialogue-speak-btn"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    speakNarration(`${node.speaker} says: ${fullText}`, {
                                        speaker: node.speaker,
                                        fast: settings.textSpeed === 'fast',
                                        volume: settings.voiceVolume ?? 0.9,
                                        rate: settings.voiceRate ?? 1.0,
                                        voiceUri: settings.preferredVoiceUri,
                                        manual: true,
                                    });
                                }}
                                aria-label="Read dialogue aloud"
                                className="flex items-center gap-1 border border-teal/55 bg-[#192C37] px-2 py-1 text-xs font-medium text-teal transition hover:border-amber hover:text-amber"
                            >
                                <Volume2 className="h-3.5 w-3.5" />
                                <span>Read Aloud</span>
                            </button>
                            <button
                                type="button"
                                data-testid="dialogue-voice-toggle"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const next = !voiceEnabled;
                                    if (!next) stopSpeechNarration();
                                    updateSettings({ voiceNarrationEnabled: next });
                                }}
                                aria-label={
                                    voiceEnabled
                                        ? 'Disable automatic voice narration'
                                        : 'Enable automatic voice narration'
                                }
                                className={`flex items-center gap-1 border px-2 py-1 text-xs font-medium transition ${
                                    voiceEnabled
                                        ? 'border-grass/60 bg-forest/35 text-grass hover:border-amber'
                                        : 'border-cream/25 bg-[#182730] text-sand hover:border-teal'
                                }`}
                            >
                                {voiceEnabled ? (
                                    <>
                                        <Volume2 className="h-3.5 w-3.5" />
                                        <span>Voice ON</span>
                                    </>
                                ) : (
                                    <>
                                        <VolumeX className="h-3.5 w-3.5" />
                                        <span>Voice OFF</span>
                                    </>
                                )}
                            </button>
                            <span className="hidden items-center gap-1 font-sans text-xs text-sand sm:inline-flex">
                                <kbd className="border border-cream/35 bg-amber px-1.5 py-0.5 font-sans text-xs font-extrabold text-midnight">
                                    E
                                </kbd>
                                <span>
                                    {!isComplete
                                        ? 'Skip'
                                        : hasChoices
                                          ? 'Pick [1-2]'
                                          : 'or Enter to Continue'}
                                </span>
                            </span>
                        </div>
                    </div>

                    <p className="min-h-[3.5rem] font-sans text-[15px] leading-relaxed text-cream sm:text-base">
                        {displayedText}
                    </p>

                    {isComplete && hasChoices ? (
                        <div className="mt-3.5 flex flex-col gap-2">
                            {choices.map((choice, idx) => (
                                <button
                                    key={`${node.id}-choice-${idx}`}
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        selectDialogueChoice(choice);
                                    }}
                                    className="flex items-center gap-2.5 border border-teal/65 bg-[#192D38] px-3.5 py-2.5 text-left text-sm font-medium text-cream transition hover:border-amber hover:bg-teal/20 hover:text-amber"
                                >
                                    <span className="border border-amber/60 bg-amber/15 px-1.5 py-0.5 font-sans text-xs font-bold text-amber">
                                        {idx + 1}
                                    </span>
                                    <ChevronRight className="h-4 w-4 shrink-0 text-teal" />
                                    <span>{choice.label}</span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="mt-3.5 flex justify-end">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleAdvanceOrFinishTyping();
                                }}
                                className="flex items-center gap-1.5 border border-teal bg-teal px-4 py-1.5 font-sans text-xs font-bold tracking-wide text-midnight transition hover:border-amber hover:bg-amber"
                            >
                                <span>
                                    {!isComplete
                                        ? 'SKIP'
                                        : node.nextNodeId
                                          ? 'NEXT [E]'
                                          : 'CLOSE [E]'}
                                </span>
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
