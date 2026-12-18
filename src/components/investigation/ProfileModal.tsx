'use client';

import { Award, CheckCircle2, Coins, Lock, ShieldCheck, Sparkles, User, X } from 'lucide-react';
import { CAREERS, MISSIONS } from '@/content/careers';
import { SKILLS, SOFTWARE_TOOL_ABILITIES } from '@/content/skills/skillCatalog';
import { PixelSpritePreview } from '@/components/game/PixelSpritePreview';
import { evaluateCareerRanks } from '@/game/systems/ProgressionEngine';
import { useGameStore } from '@/stores/gameStore';

const SKILLS_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

export function ProfileModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const characterId = useGameStore((s) => s.characterId);
    const employeeId = useGameStore((s) => s.employeeId);
    const playerName = useGameStore((s) => s.playerName);
    const career = useGameStore((s) => s.career);
    const rank = useGameStore((s) => s.rank);
    const level = useGameStore((s) => s.level);
    const xp = useGameStore((s) => s.xp);
    const xpToNext = useGameStore((s) => s.xpToNext);
    const totalXp = useGameStore((s) => s.totalXp);
    const skillPoints = useGameStore((s) => s.skillPoints);
    const credits = useGameStore((s) => s.credits);
    const reputation = useGameStore((s) => s.reputation);
    const unlockedSkills = useGameStore((s) => s.unlockedSkills);
    const unlockedAbilities = useGameStore((s) => s.unlockedAbilities);
    const completedMissions = useGameStore((s) => s.completedMissions);
    const questStates = useGameStore((s) => s.questStates);
    const collectedEvidence = useGameStore((s) => s.collectedEvidence);
    const closeOverlay = useGameStore((s) => s.closeOverlay);
    const setOverlay = useGameStore((s) => s.setOverlay);

    if (activeOverlay !== 'profile') return null;

    const careerDef = CAREERS[career];
    const xpPercent = Math.min(100, Math.round((xp / xpToNext) * 100));
    const ranks = evaluateCareerRanks(career, level, completedMissions, unlockedSkills);
    const completedQuestCount = Object.values(questStates).filter((s) => s === 'completed').length;

    const achievements = [
        {
            id: 'ach_orientation',
            label: 'First Day Arrival',
            unlocked: questStates.quest_a_new_beginning === 'completed',
        },
        {
            id: 'ach_evidence',
            label: 'Evidence Collector',
            unlocked: collectedEvidence.length >= 2,
        },
        {
            id: 'ach_specialist',
            label: 'Skill Initiate',
            unlocked: unlockedSkills.length >= 1,
        },
        {
            id: 'ach_reputation',
            label: 'Trusted Colleague',
            unlocked: reputation.acmeReputation >= 25,
        },
    ];

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Character Profile"
            data-testid="profile-modal"
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex max-h-[88vh] w-full max-w-4xl flex-col border-2 border-teal bg-[#1A2C37] p-5 text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                {/* Header */}
                <div className="mb-4 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div className="flex items-center gap-2.5">
                        <User className="h-5 w-5 text-amber" />
                        <div>
                            <h2 className="font-pixel text-sm text-amber">INVESTIGATOR DOSSIER</h2>
                            <p className="mt-0.5 font-mono text-[11px] text-sand">
                                Badge: {employeeId || 'ACM-0172'} • {characterId || 'trc-2032'} •{' '}
                                {careerDef.department}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={closeOverlay}
                        aria-label="Close character profile"
                        className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto pr-1 md:grid-cols-12">
                    {/* Left Character Sheet Card */}
                    <div className="space-y-3 md:col-span-5">
                        <div className="border border-teal/60 bg-midnight/80 p-4">
                            <div className="flex items-center gap-4">
                                <div className="border border-amber/60 bg-slate/90 p-2">
                                    <PixelSpritePreview spriteKey={careerDef.spriteKey} scale={2} />
                                </div>
                                <div>
                                    <div className="font-pixel text-sm text-cream">
                                        {playerName}
                                    </div>
                                    <div className="mt-1 font-mono text-xs text-teal">
                                        {careerDef.title}
                                    </div>
                                    <div className="mt-1 inline-block border border-amber/60 bg-amber/15 px-2 py-0.5 font-mono text-[10px] text-amber">
                                        {rank}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4">
                                <div className="flex items-center justify-between font-mono text-[11px] text-sand">
                                    <span>Level {level} Progress</span>
                                    <span>
                                        {xp} / {xpToNext} XP (Total: {totalXp})
                                    </span>
                                </div>
                                <div className="mt-1 h-2.5 w-full overflow-hidden border border-cream/20 bg-slate">
                                    <div
                                        className="h-full bg-teal transition-all duration-300"
                                        style={{ width: `${xpPercent}%` }}
                                    />
                                </div>
                            </div>

                            <div className="mt-4 grid grid-cols-3 gap-2 text-center font-mono">
                                <div className="border border-cream/15 bg-slate/60 p-2">
                                    <div className="text-[10px] text-sand">SKILL PTS</div>
                                    <div
                                        data-testid="profile-skill-points"
                                        className="mt-0.5 flex items-center justify-center gap-1 text-sm font-bold text-teal"
                                    >
                                        <Sparkles className="h-3.5 w-3.5" />
                                        {skillPoints}
                                    </div>
                                </div>
                                <div className="border border-cream/15 bg-slate/60 p-2">
                                    <div className="text-[10px] text-sand">CREDITS</div>
                                    <div
                                        data-testid="profile-credits"
                                        className="mt-0.5 flex items-center justify-center gap-1 text-sm font-bold text-amber"
                                    >
                                        <Coins className="h-3.5 w-3.5" />
                                        {credits}
                                    </div>
                                </div>
                                <div className="border border-cream/15 bg-slate/60 p-2">
                                    <div className="text-[10px] text-sand">QUESTS</div>
                                    <div className="mt-0.5 text-sm font-bold text-grass">
                                        {completedQuestCount}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Reputation */}
                        <div className="border border-cream/20 bg-midnight/75 p-3.5">
                            <div className="font-pixel text-[10px] text-amber">
                                REPUTATION &amp; TRUST
                            </div>
                            <div className="mt-2.5 space-y-2 font-mono text-xs">
                                <div className="flex justify-between">
                                    <span className="text-sand">Acme Labs Standing</span>
                                    <span className="text-teal">{reputation.acmeReputation}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-sand">
                                        Mentor Trust ({careerDef.mentorName})
                                    </span>
                                    <span className="text-amber">{reputation.mentorTrust}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-sand">
                                        Colleague Trust ({careerDef.colleagueName})
                                    </span>
                                    <span className="text-grass">{reputation.colleagueTrust}</span>
                                </div>
                            </div>
                        </div>

                        {/* Achievements & Unlocked Software Abilities */}
                        <div className="border border-cream/20 bg-midnight/75 p-3.5">
                            <div className="flex items-center justify-between">
                                <span className="font-pixel text-[10px] text-teal">
                                    ACHIEVEMENTS &amp; ABILITIES
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setOverlay('skills')}
                                    className="font-mono text-[10px] text-amber underline hover:text-cream"
                                >
                                    Open Skills [K]
                                </button>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {achievements.map((ach) => (
                                    <span
                                        key={ach.id}
                                        className={`flex items-center gap-1 border px-2 py-0.5 font-mono text-[10px] ${
                                            ach.unlocked
                                                ? 'border-grass/60 bg-forest/30 text-grass'
                                                : 'border-cream/15 bg-slate/50 text-cream/40'
                                        }`}
                                    >
                                        <Award className="h-3 w-3" />
                                        {ach.label}
                                    </span>
                                ))}
                            </div>
                            <div className="mt-3 border-t border-cream/10 pt-2">
                                <div className="font-mono text-[10px] text-sand">
                                    Unlocked Tool Abilities ({unlockedAbilities.length})
                                </div>
                                {unlockedAbilities.length === 0 ? (
                                    <p className="mt-1 text-[11px] text-cream/55">
                                        Unlock career skills to gain reusable engineering or SOC
                                        tools.
                                    </p>
                                ) : (
                                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                                        {unlockedAbilities.map((abId) => {
                                            const ab = SOFTWARE_TOOL_ABILITIES[abId];
                                            return (
                                                <span
                                                    key={abId}
                                                    className="border border-teal/50 bg-teal/15 px-2 py-0.5 font-mono text-[10px] text-teal"
                                                >
                                                    {ab?.name ?? abId}
                                                </span>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Career Promotion Ladder */}
                    <div className="flex flex-col border border-cream/20 bg-midnight/75 p-4 md:col-span-7">
                        <div className="flex items-center justify-between border-b border-cream/15 pb-2.5">
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-amber" />
                                <h3 className="font-pixel text-[11px] text-amber">
                                    CAREER PROMOTION LADDER
                                </h3>
                            </div>
                            <span className="font-mono text-[10px] text-sand">
                                Level + Mission + Skill Milestones
                            </span>
                        </div>

                        <div className="mt-3 space-y-2.5">
                            {ranks.map((entry) => {
                                const unlocked = entry.status === 'unlocked';
                                const eligiblePending =
                                    entry.status === 'level_eligible_missing_reqs';
                                return (
                                    <div
                                        key={entry.rank.id}
                                        className={`border p-2.5 ${
                                            unlocked
                                                ? 'border-grass/60 bg-forest/20'
                                                : eligiblePending
                                                  ? 'border-amber/60 bg-amber/10'
                                                  : 'border-cream/15 bg-slate/50 opacity-85'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                {unlocked ? (
                                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-grass" />
                                                ) : (
                                                    <Lock className="h-4 w-4 shrink-0 text-sand/60" />
                                                )}
                                                <span className="font-mono text-xs font-semibold text-cream">
                                                    {entry.rank.title}
                                                </span>
                                            </div>
                                            <span className="font-mono text-[10px] text-amber">
                                                Min Lv. {entry.rank.minLevel}
                                            </span>
                                        </div>
                                        <p className="mt-1 pl-6 text-[11px] text-sand">
                                            {entry.rank.description}
                                        </p>
                                        {!unlocked && (
                                            <div className="mt-1.5 flex flex-wrap gap-1.5 pl-6 font-mono text-[10px]">
                                                {!entry.levelMet && (
                                                    <span className="border border-cream/20 px-1.5 py-0.5 text-cream/70">
                                                        Need Lv. {entry.rank.minLevel}
                                                    </span>
                                                )}
                                                {entry.missingMissions.map((mId) => (
                                                    <span
                                                        key={mId}
                                                        className="border border-amber/40 px-1.5 py-0.5 text-amber"
                                                    >
                                                        Mission:{' '}
                                                        {MISSIONS[mId as keyof typeof MISSIONS]
                                                            ?.code ?? mId}
                                                    </span>
                                                ))}
                                                {entry.missingSkills.map((sId) => (
                                                    <span
                                                        key={sId}
                                                        className="border border-teal/40 px-1.5 py-0.5 text-teal"
                                                    >
                                                        Skill: {SKILLS_BY_ID[sId]?.name ?? sId}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="mt-4 flex justify-end border-t border-cream/15 pt-3">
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
