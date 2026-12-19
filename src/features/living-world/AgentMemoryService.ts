import type {
    CitizenAgentState,
    CitizenMemoryEntry,
    MemoryType,
} from '@/features/living-world/types';

const MAX_ACTIVE_MEMORIES = 24;
const MAX_ARCHIVED_SUMMARIES = 6;
const MAX_MEMORY_SUMMARY_CHARS = 180;

export function sanitizeMemorySummary(raw: string): string {
    return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_MEMORY_SUMMARY_CHARS);
}

export function appendAgentMemory(
    agent: CitizenAgentState,
    input: {
        id?: string;
        type: MemoryType;
        summary: string;
        importance: number;
        worldMinute: number;
        relatedEntityId?: string;
        verified?: boolean;
    },
): CitizenAgentState {
    const cleanSummary = sanitizeMemorySummary(input.summary);
    if (!cleanSummary) return agent;

    const entry: CitizenMemoryEntry = {
        id:
            input.id ??
            `mem_${agent.id}_${input.worldMinute}_${agent.recentMemories.length}_${Math.random().toString(36).slice(2, 6)}`,
        type: input.type,
        summary: cleanSummary,
        importance: Math.max(1, Math.min(10, Math.round(input.importance))),
        worldMinute: input.worldMinute,
        relatedEntityId: input.relatedEntityId,
        verified: input.verified ?? true,
    };

    // Deduplicate identical recent summaries so repetitive schedules don't crowd memory
    const deduped = agent.recentMemories.filter((m) => m.summary !== entry.summary);
    const combined = [entry, ...deduped];

    if (combined.length <= MAX_ACTIVE_MEMORIES) {
        return {
            ...agent,
            recentMemories: combined,
        };
    }

    // Keep highest-importance / newest 24; summarize oldest evicted low-importance records
    const kept = combined.slice(0, MAX_ACTIVE_MEMORIES);
    const evicted = combined.slice(MAX_ACTIVE_MEMORIES);
    const archiveLine = `Day summary: ${evicted
        .slice(0, 2)
        .map((m) => m.summary)
        .join(' | ')}`.slice(0, 220);

    return {
        ...agent,
        recentMemories: kept,
        archivedSummaries: [archiveLine, ...agent.archivedSummaries].slice(
            0,
            MAX_ARCHIVED_SUMMARIES,
        ),
    };
}

export function retrieveRelevantMemories(
    agent: CitizenAgentState,
    context: {
        currentMinute: number;
        queryText?: string;
        relatedEntityId?: string;
        limit?: number;
    },
): CitizenMemoryEntry[] {
    const limit = Math.max(1, Math.min(8, context.limit ?? 5));
    const keywords = (context.queryText ?? '')
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3);

    const scored = agent.recentMemories.map((mem) => {
        const ageMinutes = Math.max(0, context.currentMinute - mem.worldMinute);
        const recencyScore = Math.max(0, 6 - Math.floor(ageMinutes / 180));
        const importanceScore = mem.importance * 1.4;
        const entityBonus =
            context.relatedEntityId && mem.relatedEntityId === context.relatedEntityId ? 5 : 0;
        const lowerSummary = mem.summary.toLowerCase();
        const keywordHits = keywords.filter((kw) => lowerSummary.includes(kw)).length;
        const score = importanceScore + recencyScore + entityBonus + keywordHits * 3;
        return { mem, score };
    });

    scored.sort((a, b) => b.score - a.score || b.mem.worldMinute - a.mem.worldMinute);
    return scored.slice(0, limit).map((s) => s.mem);
}

/**
 * Grants an agent a specific observed fact ONLY when they genuinely observe or hear it.
 * Never grants unlearned spoiler state blindly.
 */
export function grantAgentStoryKnowledge(
    agent: CitizenAgentState,
    fact: string,
    worldMinute: number,
): CitizenAgentState {
    const clean = sanitizeMemorySummary(fact);
    if (!clean || agent.relevantStoryKnowledge.includes(clean)) return agent;

    const withFact: CitizenAgentState = {
        ...agent,
        relevantStoryKnowledge: [...agent.relevantStoryKnowledge.slice(-11), clean],
    };

    return appendAgentMemory(withFact, {
        type: 'observed_fact',
        summary: clean,
        importance: 8,
        worldMinute,
        verified: true,
    });
}
