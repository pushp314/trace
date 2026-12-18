'use client';

import { useState } from 'react';
import { CheckCircle2, Lock, Sparkles, Unlock, X } from 'lucide-react';
import { CAREERS, MISSIONS } from '@/content/careers';
import { SKILLS, SOFTWARE_TOOL_ABILITIES } from '@/content/skills/skillCatalog';
import { evaluateSkillNode } from '@/game/systems/SkillTreeEngine';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { useGameStore } from '@/stores/gameStore';
import type { SkillBranchId } from '@/types/game';

const SKILLS_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

const CAREER_BRANCHES: Record<
    'python_engineer' | 'cybersecurity_engineer',
    Array<{ id: SkillBranchId; label: string }>
> = {
    python_engineer: [
        { id: 'py_fundamentals', label: 'Python Fundamentals' },
        { id: 'py_software_eng', label: 'Software Engineering' },
        { id: 'py_backend', label: 'Backend Engineering' },
        { id: 'py_data_automation', label: 'Data & Automation' },
    ],
    cybersecurity_engineer: [
        { id: 'sec_foundations', label: 'Security Foundations' },
        { id: 'sec_investigation', label: 'Security Investigation' },
        { id: 'sec_appsec', label: 'Application Security' },
        { id: 'sec_defensive', label: 'Defensive Engineering' },
    ],
};

export function SkillTreeModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const career = useGameStore((s) => s.career);
    const level = useGameStore((s) => s.level);
    const skillPoints = useGameStore((s) => s.skillPoints);
    const unlockedSkills = useGameStore((s) => s.unlockedSkills);
    const completedMissions = useGameStore((s) => s.completedMissions);
    const unlockSkill = useGameStore((s) => s.unlockSkill);
    const closeOverlay = useGameStore((s) => s.closeOverlay);

    const branches = CAREER_BRANCHES[career];
    const careerSkills = SKILLS.filter((s) => s.career === career);
    const [selectedSkillId, setSelectedSkillId] = useState<string>(careerSkills[0]?.id ?? '');
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    if (activeOverlay !== 'skills') return null;

    const careerDef = CAREERS[career];
    const activeSkill =
        SKILLS_BY_ID[selectedSkillId] && SKILLS_BY_ID[selectedSkillId].career === career
            ? SKILLS_BY_ID[selectedSkillId]
            : careerSkills[0];

    const selectedEval = activeSkill
        ? evaluateSkillNode(
              activeSkill,
              career,
              level,
              skillPoints,
              unlockedSkills,
              completedMissions,
          )
        : null;

    const handleUnlock = () => {
        if (!activeSkill) return;
        const res = unlockSkill(activeSkill.id);
        if (!res.unlocked) {
            setErrorMsg(res.reason ?? 'Cannot unlock skill yet.');
        } else {
            setErrorMsg(null);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Career Skill Tree"
            data-testid="skills-modal"
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex max-h-[90vh] w-full max-w-5xl flex-col border-2 border-teal bg-[#1A2C37] p-5 text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                {/* Header */}
                <div className="mb-4 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div>
                        <h2 className="font-pixel text-sm text-amber">
                            SKILL TREE • {careerDef.title.toUpperCase()}
                        </h2>
                        <p className="mt-1 font-mono text-xs text-teal">
                            Level {level} • Unlocked {unlockedSkills.length}/{careerSkills.length}{' '}
                            Skills
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div
                            data-testid="skill-points-balance"
                            className="flex items-center gap-1.5 border border-amber/70 bg-midnight px-3 py-1.5 font-mono text-xs text-amber"
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Available SP: {skillPoints}</span>
                        </div>
                        <button
                            type="button"
                            onClick={closeOverlay}
                            aria-label="Close skill tree"
                            className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto pr-1 lg:grid-cols-12">
                    {/* Connected Skill Tree Branches */}
                    <div className="grid gap-3 sm:grid-cols-2 lg:col-span-8">
                        {branches.map((branch) => {
                            const nodes = careerSkills
                                .filter((s) => s.branch === branch.id)
                                .sort((a, b) => a.tier - b.tier);

                            return (
                                <div
                                    key={branch.id}
                                    className="border border-cream/20 bg-midnight/80 p-3.5"
                                >
                                    <div className="mb-3 border-b border-cream/15 pb-2 font-pixel text-[10px] text-teal">
                                        {branch.label.toUpperCase()}
                                    </div>
                                    <div className="space-y-0">
                                        {nodes.map((node, idx) => {
                                            const evalRes = evaluateSkillNode(
                                                node,
                                                career,
                                                level,
                                                skillPoints,
                                                unlockedSkills,
                                                completedMissions,
                                            );
                                            const isSelected = activeSkill?.id === node.id;
                                            const iconCol = node.iconIndex % 8;
                                            const iconRow = Math.floor(node.iconIndex / 8);

                                            return (
                                                <div key={node.id}>
                                                    {idx > 0 && (
                                                        <div
                                                            aria-hidden="true"
                                                            className="ml-5 h-3.5 w-0.5 bg-teal/50"
                                                        />
                                                    )}
                                                    <button
                                                        type="button"
                                                        data-testid={`skill-node-${node.id}`}
                                                        onClick={() => {
                                                            setSelectedSkillId(node.id);
                                                            setErrorMsg(null);
                                                        }}
                                                        className={`flex w-full items-center gap-3 border p-2 text-left transition ${
                                                            isSelected ? 'ring-2 ring-amber ' : ''
                                                        }${
                                                            evalRes.status === 'unlocked'
                                                                ? 'border-grass bg-forest/30 text-cream'
                                                                : evalRes.status === 'available'
                                                                  ? 'border-teal bg-slate/90 text-cream hover:border-amber'
                                                                  : 'border-cream/20 bg-midnight/60 text-cream/55 hover:border-cream/40'
                                                        }`}
                                                    >
                                                        <div
                                                            aria-hidden="true"
                                                            className="pixelated shrink-0 border border-cream/20 bg-midnight"
                                                            style={{
                                                                width: '32px',
                                                                height: '32px',
                                                                backgroundImage: `url('${resolveAssetUrl('/assets/ui/trace-item-icons.png')}')`,
                                                                backgroundPosition: `-${iconCol * 32}px -${iconRow * 32}px`,
                                                                backgroundSize: '256px 128px',
                                                            }}
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center justify-between gap-1">
                                                                <span className="truncate font-mono text-xs font-semibold">
                                                                    {node.name}
                                                                </span>
                                                                {evalRes.status === 'unlocked' ? (
                                                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-grass" />
                                                                ) : evalRes.status ===
                                                                  'available' ? (
                                                                    <Unlock className="h-3.5 w-3.5 shrink-0 text-amber" />
                                                                ) : (
                                                                    <Lock className="h-3.5 w-3.5 shrink-0 text-cream/40" />
                                                                )}
                                                            </div>
                                                            <div className="mt-0.5 flex items-center justify-between font-mono text-[10px]">
                                                                <span
                                                                    className={
                                                                        evalRes.status ===
                                                                        'unlocked'
                                                                            ? 'text-grass'
                                                                            : evalRes.status ===
                                                                                'available'
                                                                              ? 'text-teal'
                                                                              : 'text-sand/60'
                                                                    }
                                                                >
                                                                    {evalRes.status.toUpperCase()}
                                                                </span>
                                                                <span className="text-amber">
                                                                    {node.cost} SP • Lv.{' '}
                                                                    {node.minLevel}+
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Inspector Panel */}
                    <div className="flex flex-col justify-between border border-teal/50 bg-midnight/85 p-4 lg:col-span-4">
                        {activeSkill && selectedEval ? (
                            <div className="space-y-3">
                                <div>
                                    <div className="font-mono text-[10px] uppercase text-teal">
                                        {activeSkill.branchLabel} • Tier {activeSkill.tier}
                                    </div>
                                    <h3 className="mt-1 font-pixel text-sm text-cream">
                                        {activeSkill.name}
                                    </h3>
                                </div>

                                <p className="text-xs leading-relaxed text-sand">
                                    {activeSkill.description}
                                </p>

                                <div className="border-t border-cream/15 pt-3 font-mono text-xs">
                                    <div className="text-[10px] uppercase text-amber">
                                        Requirements
                                    </div>
                                    <ul className="mt-1.5 space-y-1 text-[11px]">
                                        <li
                                            className={
                                                selectedEval.missingLevel === null
                                                    ? 'text-grass'
                                                    : 'text-sand/70'
                                            }
                                        >
                                            • Minimum Level: {activeSkill.minLevel}
                                        </li>
                                        <li
                                            className={
                                                selectedEval.missingSkillPoints === 0
                                                    ? 'text-grass'
                                                    : 'text-amber'
                                            }
                                        >
                                            • Cost: {activeSkill.cost} Skill Point(s)
                                        </li>
                                        {activeSkill.prerequisites.map((preId) => (
                                            <li
                                                key={preId}
                                                className={
                                                    selectedEval.missingPrerequisites.includes(
                                                        preId,
                                                    )
                                                        ? 'text-sand/70'
                                                        : 'text-grass'
                                                }
                                            >
                                                • Prerequisite: {SKILLS_BY_ID[preId]?.name ?? preId}
                                            </li>
                                        ))}
                                        {activeSkill.requiredMissionIds.map((mId) => (
                                            <li
                                                key={mId}
                                                className={
                                                    selectedEval.missingMissions.includes(mId)
                                                        ? 'text-amber'
                                                        : 'text-grass'
                                                }
                                            >
                                                • Completed Mission:{' '}
                                                {MISSIONS[mId as keyof typeof MISSIONS]?.code ??
                                                    mId}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {activeSkill.unlockableAbilities.length > 0 && (
                                    <div className="border border-teal/40 bg-teal/10 p-2.5">
                                        <div className="font-mono text-[10px] uppercase text-teal">
                                            Unlocks Software Equipment
                                        </div>
                                        {activeSkill.unlockableAbilities.map((abId) => {
                                            const ab = SOFTWARE_TOOL_ABILITIES[abId];
                                            return (
                                                <div key={abId} className="mt-1 text-xs">
                                                    <div className="font-semibold text-cream">
                                                        {ab?.name ?? abId}
                                                    </div>
                                                    <p className="text-[11px] text-sand">
                                                        {ab?.description} ({ab?.plannedMilestone})
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}

                                {activeSkill.learningResources.length > 0 && (
                                    <div className="border-t border-cream/15 pt-2.5">
                                        <div className="font-mono text-[10px] uppercase text-sand/75">
                                            Learning Reference
                                        </div>
                                        <ul className="mt-1 space-y-1 text-[11px] text-cream/85">
                                            {activeSkill.learningResources.map((res) => (
                                                <li key={res}>• {res}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        ) : null}

                        <div className="mt-4 border-t border-cream/15 pt-3">
                            {errorMsg && (
                                <p className="mb-2 font-mono text-[11px] text-amber">{errorMsg}</p>
                            )}
                            {selectedEval?.status === 'unlocked' ? (
                                <div className="border border-grass bg-forest/30 px-3 py-2 text-center font-pixel text-[10px] text-grass">
                                    SKILL UNLOCKED
                                </div>
                            ) : selectedEval?.canUnlock ? (
                                <button
                                    type="button"
                                    data-testid="unlock-skill-button"
                                    onClick={handleUnlock}
                                    className="w-full border border-teal bg-teal px-4 py-2 font-pixel text-[10px] text-midnight transition hover:border-amber hover:bg-amber"
                                >
                                    UNLOCK SKILL ({activeSkill?.cost} SP)
                                </button>
                            ) : (
                                <div
                                    data-testid="skill-locked-notice"
                                    className="border border-cream/20 bg-slate/60 px-3 py-2 text-center font-mono text-[11px] text-sand/75"
                                >
                                    {selectedEval?.status === 'available'
                                        ? `Earn ${activeSkill?.cost} Skill Point(s) via XP & missions to unlock.`
                                        : 'Requirements not yet satisfied.'}
                                </div>
                            )}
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
