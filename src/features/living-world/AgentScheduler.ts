import { CITIZEN_IDS, CITIZEN_PROFILES } from '@/features/living-world/citizensCatalog';
import { processDailyFinanceForAgent } from '@/features/living-world/EconomyEngine';
import type {
    CitizenAgentState,
    CitizenId,
    EconomyLedgerState,
    ScheduleSlot,
    WorldClockState,
} from '@/features/living-world/types';
import { getClockHour, isWeekend } from '@/features/living-world/WorldClock';
import type { MapId } from '@/types/game';

export const RESIDENCE_OWNER_BY_MAP: Partial<Record<MapId, CitizenId>> = {
    residence_chen: 'maya_chen',
    residence_brooks: 'daniel_brooks',
    residence_hale_shop: 'victor_hale',
    residence_bennett: 'sofia_bennett',
    residence_mercer: 'noah_mercer',
};

export function resolveScheduledSlot(
    agent: CitizenAgentState,
    clock: WorldClockState,
): ScheduleSlot {
    const hour = getClockHour(clock);
    const weekend = isWeekend(clock) || clock.isHoliday;

    // Prefer weekend/weekday specific slot first, then general daily slots
    const specific = agent.dailySchedule.find(
        (s) =>
            hour >= s.startHour &&
            hour < s.endHour &&
            ((weekend && s.weekendOnly) || (!weekend && s.weekdayOnly)),
    );
    if (specific) return specific;

    const fallback = agent.dailySchedule.find(
        (s) => !s.weekendOnly && !s.weekdayOnly && hour >= s.startHour && hour < s.endHour,
    );
    return fallback ?? agent.dailySchedule[0];
}

export function stepCitizenDeterministicRoutine(
    agent: CitizenAgentState,
    ledger: EconomyLedgerState,
    clock: WorldClockState,
    deltaMinutes: number,
): { agent: CitizenAgentState; ledger: EconomyLedgerState } {
    const slot = resolveScheduledSlot(agent, clock);

    let energyDelta = 0;
    let stressDelta = 0;
    let socialDelta = 0;
    const scale = Math.max(0.25, deltaMinutes / 15);

    switch (slot.purpose) {
        case 'sleep':
            energyDelta = 6 * scale;
            stressDelta = -4 * scale;
            socialDelta = -1 * scale;
            break;
        case 'work':
            energyDelta = -2.5 * scale;
            stressDelta = 2 * scale;
            socialDelta = 1 * scale;
            break;
        case 'study':
            energyDelta = -2 * scale;
            stressDelta = 1.5 * scale;
            socialDelta = -1 * scale;
            break;
        case 'social':
            energyDelta = -1 * scale;
            stressDelta = -2.5 * scale;
            socialDelta = 5 * scale;
            break;
        case 'home':
            energyDelta = 1.5 * scale;
            stressDelta = -2 * scale;
            socialDelta = 1.5 * scale;
            break;
        case 'errand':
            energyDelta = -1 * scale;
            stressDelta = 0.5 * scale;
            socialDelta = 1 * scale;
            break;
    }

    const nextAgent: CitizenAgentState = {
        ...agent,
        currentLocation: slot.mapId,
        currentTile: { x: slot.tileX, y: slot.tileY },
        currentActivity: slot.activity,
        energy: Math.max(5, Math.min(100, Math.round(agent.energy + energyDelta))),
        stress: Math.max(0, Math.min(100, Math.round(agent.stress + stressDelta))),
        socialNeeds: Math.max(5, Math.min(100, Math.round(agent.socialNeeds + socialDelta))),
    };

    return processDailyFinanceForAgent(nextAgent, ledger, clock);
}

export function canPlayerEnterResidence(
    mapId: MapId,
    clock: WorldClockState,
    agents: Record<CitizenId, CitizenAgentState>,
): { allowed: boolean; reason?: string } {
    const ownerId = RESIDENCE_OWNER_BY_MAP[mapId];
    if (!ownerId) return { allowed: true };

    const owner = agents[ownerId];
    const spec = CITIZEN_PROFILES[ownerId];
    const hour = getClockHour(clock);
    const trust = owner.relationships.player ?? 0;

    // Hale Electronics is a commercial shop open 09:00..20:00 (and open later if trusted friend)
    if (mapId === 'residence_hale_shop') {
        if ((hour >= 9 && hour < 20) || trust >= 30) {
            return { allowed: true };
        }
        return {
            allowed: false,
            reason: 'Hale Electronics is closed for the night (open 09:00 AM - 08:00 PM).',
        };
    }

    // Private residences allow polite daytime visits (08:00..21:00) or close friends anytime before 23:00
    if (hour >= 8 && hour < 21) {
        return { allowed: true };
    }
    if (trust >= 35 && hour < 23) {
        return { allowed: true };
    }

    return {
        allowed: false,
        reason: `${spec.homeLabel} is a private residence. Visiting hours are 08:00 AM – 09:00 PM (or by trusted invitation).`,
    };
}

export function getAllowedTargetsForCitizen(agentId: CitizenId, clock: WorldClockState): string[] {
    const spec = CITIZEN_PROFILES[agentId];
    const targets = new Set<string>([
        'player',
        spec.homeMapId,
        spec.workMapId,
        'nova_city',
        'acme_reception',
        'novabank',
        'novamart',
        'residence_hale_shop',
        'item_espresso_coffee',
        'item_usb_logic_probe',
        'item_cs_interview_workbook',
        'item_hardware_repair_kit',
    ]);
    for (const otherId of CITIZEN_IDS) {
        if (otherId !== agentId) targets.add(otherId);
    }
    // Keep only non-workplace targets during off-hours? Always allow valid location identifiers
    if (getClockHour(clock) >= 9 && getClockHour(clock) < 20) {
        targets.add('residence_hale_shop');
    }
    return Array.from(targets);
}
