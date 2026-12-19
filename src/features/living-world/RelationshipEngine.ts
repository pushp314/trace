import type { CitizenAgentState, CitizenId } from '@/features/living-world/types';

export function clampRelationshipScore(value: number): number {
    return Math.max(-100, Math.min(100, Math.round(value)));
}

export function adjustAgentRelationship(
    agent: CitizenAgentState,
    targetId: string,
    delta: number,
): CitizenAgentState {
    const current = agent.relationships[targetId] ?? 0;
    const next = clampRelationshipScore(current + delta);
    return {
        ...agent,
        relationships: {
            ...agent.relationships,
            [targetId]: next,
        },
    };
}

export function describeRelationshipBand(score: number): string {
    if (score >= 60) return 'Trusted Friend';
    if (score >= 30) return 'Warm Acquaintance';
    if (score >= 10) return 'Friendly';
    if (score <= -30) return 'Distrustful';
    if (score < 0) return 'Guarded';
    return 'Neutral';
}

export function seedInitialCitizenRelationships(
    agents: Record<CitizenId, CitizenAgentState>,
): Record<CitizenId, CitizenAgentState> {
    return {
        ...agents,
        maya_chen: {
            ...agents.maya_chen,
            relationships: {
                player: 20,
                sofia_bennett: 45,
                victor_hale: 25,
                daniel_brooks: 15,
                noah_mercer: 5,
            },
        },
        daniel_brooks: {
            ...agents.daniel_brooks,
            relationships: {
                player: 15,
                maya_chen: 15,
                victor_hale: 10,
                sofia_bennett: 10,
                noah_mercer: -10,
            },
        },
        victor_hale: {
            ...agents.victor_hale,
            relationships: {
                player: 15,
                maya_chen: 25,
                sofia_bennett: 20,
                daniel_brooks: 10,
                noah_mercer: 15,
            },
        },
        sofia_bennett: {
            ...agents.sofia_bennett,
            relationships: {
                player: 15,
                maya_chen: 50,
                victor_hale: 20,
                daniel_brooks: 10,
                noah_mercer: 10,
            },
        },
        noah_mercer: {
            ...agents.noah_mercer,
            relationships: {
                player: 10,
                maya_chen: 10,
                daniel_brooks: -10,
                victor_hale: 15,
                sofia_bennett: 10,
            },
        },
    };
}
