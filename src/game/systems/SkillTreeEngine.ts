import type { CareerId, SkillDefinition } from '@/types/game';

export type SkillAvailabilityState = 'unlocked' | 'available' | 'locked';

export interface EvaluatedSkillNode {
    skill: SkillDefinition;
    status: SkillAvailabilityState;
    missingPrerequisites: string[];
    missingLevel: number | null;
    missingMissions: string[];
    missingSkillPoints: number;
    canUnlock: boolean;
}

export function evaluateSkillNode(
    skill: SkillDefinition,
    career: CareerId,
    level: number,
    skillPoints: number,
    unlockedSkills: string[],
    completedMissions: string[],
): EvaluatedSkillNode {
    const unlockedSet = new Set(unlockedSkills);
    if (unlockedSet.has(skill.id)) {
        return {
            skill,
            status: 'unlocked',
            missingPrerequisites: [],
            missingLevel: null,
            missingMissions: [],
            missingSkillPoints: 0,
            canUnlock: false,
        };
    }

    if (skill.career !== career) {
        return {
            skill,
            status: 'locked',
            missingPrerequisites: [...skill.prerequisites],
            missingLevel: skill.minLevel > level ? skill.minLevel : null,
            missingMissions: [...skill.requiredMissionIds],
            missingSkillPoints: skill.cost,
            canUnlock: false,
        };
    }

    const missingPrerequisites = skill.prerequisites.filter((id) => !unlockedSet.has(id));
    const missingLevel = level < skill.minLevel ? skill.minLevel : null;
    const missionSet = new Set(completedMissions);
    const missingMissions = skill.requiredMissionIds.filter((id) => !missionSet.has(id));
    const missingSkillPoints = skillPoints < skill.cost ? skill.cost - skillPoints : 0;

    const prereqsSatisfied =
        missingPrerequisites.length === 0 && missingLevel === null && missingMissions.length === 0;

    const canUnlock = prereqsSatisfied && missingSkillPoints === 0;

    return {
        skill,
        status: prereqsSatisfied ? 'available' : 'locked',
        missingPrerequisites,
        missingLevel,
        missingMissions,
        missingSkillPoints,
        canUnlock,
    };
}

export function validateSkillCatalog(skills: SkillDefinition[]): string[] {
    const errors: string[] = [];
    const byId = new Map<string, SkillDefinition>();
    for (const skill of skills) {
        if (byId.has(skill.id)) {
            errors.push(`Duplicate skill ID: ${skill.id}`);
        }
        byId.set(skill.id, skill);
    }

    for (const skill of skills) {
        for (const preId of skill.prerequisites) {
            const parent = byId.get(preId);
            if (!parent) {
                errors.push(`Skill "${skill.id}" references missing prerequisite "${preId}"`);
            } else if (parent.career !== skill.career) {
                errors.push(
                    `Skill "${skill.id}" cannot cross-reference career prerequisite "${preId}"`,
                );
            }
        }
    }

    const color = new Map<string, 0 | 1 | 2>();
    const dfs = (id: string, stack: string[]) => {
        color.set(id, 1);
        const skill = byId.get(id);
        if (skill) {
            for (const preId of skill.prerequisites) {
                if (!byId.has(preId)) continue;
                const state = color.get(preId) ?? 0;
                if (state === 1) {
                    errors.push(
                        `Circular skill prerequisite detected: ${[...stack, preId].join(' -> ')}`,
                    );
                } else if (state === 0) {
                    dfs(preId, [...stack, preId]);
                }
            }
        }
        color.set(id, 2);
    };

    for (const skill of skills) {
        if ((color.get(skill.id) ?? 0) === 0) {
            dfs(skill.id, [skill.id]);
        }
    }

    return errors;
}
