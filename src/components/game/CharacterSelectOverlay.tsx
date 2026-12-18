'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Shield, Terminal } from 'lucide-react';
import { CAREER_LIST } from '@/content/careers';
import { PixelSpritePreview } from '@/components/game/PixelSpritePreview';
import { useGameStore } from '@/stores/gameStore';
import type { CareerId } from '@/types/game';

export function CharacterSelectOverlay() {
    const authUser = useGameStore((s) => s.authUser);
    const cloudCharacters = useGameStore((s) => s.cloudCharacters);
    const startNewGame = useGameStore((s) => s.startNewGame);
    const createAndPlayCloudCharacter = useGameStore((s) => s.createAndPlayCloudCharacter);
    const returnToMenu = useGameStore((s) => s.returnToMenu);
    const savedPreview = useGameStore((s) => s.savedPreview);

    const [playerName, setPlayerName] = useState('Alex Mercer');
    const [selectedCareer, setSelectedCareer] = useState<CareerId>('python_engineer');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const canCreateCloud = Boolean(authUser && cloudCharacters.length < authUser.maxCharacters);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = playerName.trim();
        if (trimmed.length < 2) {
            setError('Enter an investigator name (at least 2 characters).');
            return;
        }
        setError(null);
        if (canCreateCloud) {
            setSubmitting(true);
            const res = await createAndPlayCloudCharacter(trimmed, selectedCareer);
            setSubmitting(false);
            if (!res.ok) {
                setError(res.message ?? 'Could not create cloud character.');
            }
            return;
        }
        startNewGame(trimmed, selectedCareer);
    };

    return (
        <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-midnight/85 p-4 backdrop-blur-xs">
            <form
                onSubmit={handleSubmit}
                className="w-full max-w-3xl border-2 border-teal bg-slate/95 p-6 text-cream shadow-2xl"
            >
                <div className="mb-5 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div>
                        <h1 className="font-pixel text-base text-amber sm:text-lg">
                            PERSONNEL INTAKE — ACME LABS
                        </h1>
                        <p className="mt-1 text-xs text-sand">
                            Confirm your name and choose your starting engineering division in Nova
                            City.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={returnToMenu}
                        className="flex items-center gap-1.5 border border-cream/30 bg-midnight px-3 py-1.5 font-pixel text-[10px] text-cream transition hover:border-teal hover:text-teal"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        BACK
                    </button>
                </div>

                {/* Name Input */}
                <div className="mb-5">
                    <label
                        htmlFor="player-name-input"
                        className="mb-1.5 block font-pixel text-[10px] text-teal"
                    >
                        INVESTIGATOR NAME
                    </label>
                    <input
                        id="player-name-input"
                        type="text"
                        maxLength={20}
                        value={playerName}
                        onChange={(e) => {
                            setPlayerName(e.target.value);
                            if (error) setError(null);
                        }}
                        placeholder="Enter your name..."
                        className="w-full border-2 border-cream/30 bg-midnight px-3.5 py-2.5 font-mono text-sm text-cream placeholder:text-cream/40 focus:border-teal focus:outline-none"
                    />
                    {error && <p className="mt-1.5 text-xs text-amber">{error}</p>}
                </div>

                {/* Career Selection */}
                <div className="mb-5">
                    <div className="mb-2 font-pixel text-[10px] text-teal">
                        SELECT STARTING CAREER
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {CAREER_LIST.map((career) => {
                            const isSelected = selectedCareer === career.id;
                            const Icon = career.id === 'python_engineer' ? Terminal : Shield;
                            return (
                                <button
                                    key={career.id}
                                    type="button"
                                    data-testid={`career-card-${career.id}`}
                                    aria-pressed={isSelected}
                                    onClick={() => setSelectedCareer(career.id)}
                                    className={`flex flex-col border-2 p-4 text-left transition focus:outline-none ${
                                        isSelected
                                            ? 'border-teal bg-midnight shadow-[0_0_20px_rgba(88,181,166,0.2)]'
                                            : 'border-cream/20 bg-midnight/60 hover:border-cream/50'
                                    }`}
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-cream/20 bg-slate/70">
                                            <PixelSpritePreview
                                                spriteKey={career.spriteKey}
                                                scale={2.5}
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <Icon className="h-4 w-4 shrink-0 text-teal" />
                                                <span className="font-pixel text-[11px] text-cream">
                                                    {career.title}
                                                </span>
                                            </div>
                                            <div className="mt-1 font-mono text-[11px] text-amber">
                                                Rank: {career.startingRank}
                                            </div>
                                            <div className="mt-0.5 text-[11px] text-sand">
                                                Mentor: {career.mentorName}
                                            </div>
                                        </div>
                                    </div>

                                    <p className="mt-3 text-xs leading-relaxed text-cream/90">
                                        {career.description}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="flex flex-col items-center justify-between gap-3 border-t border-cream/20 pt-4 sm:flex-row">
                    <div className="text-xs text-sand">
                        {canCreateCloud
                            ? `Creating new Cloud Character (${cloudCharacters.length + 1}/${authUser!.maxCharacters}) on your account.`
                            : authUser
                              ? `Account character limit (${authUser.maxCharacters}/${authUser.maxCharacters}) reached — starting in Guest local slot.`
                              : savedPreview
                                ? `Starting a new game will replace local save for "${savedPreview.playerName}".`
                                : 'Progress is automatically saved locally in your browser.'}
                    </div>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="flex w-full items-center justify-center gap-2 border-2 border-teal bg-teal px-6 py-2.5 font-pixel text-xs text-midnight transition hover:bg-amber hover:border-amber disabled:opacity-50 sm:w-auto"
                    >
                        {submitting ? 'CREATING...' : 'BEGIN DAY 1'}
                        <ArrowRight className="h-4 w-4" />
                    </button>
                </div>
            </form>
        </div>
    );
}
