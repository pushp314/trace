import type {
    CitizenAgentState,
    CitizenId,
    LivingWorldEventRecord,
    WorldClockState,
    WorldEventKind,
} from '@/features/living-world/types';
import { getTotalWorldMinutes } from '@/features/living-world/WorldClock';

const MAX_EVENT_HISTORY = 40;

type WorldEventListener = (event: LivingWorldEventRecord) => void;

class InternalWorldEventBus {
    private listeners = new Set<WorldEventListener>();

    subscribe(listener: WorldEventListener): () => void {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    }

    emit(event: LivingWorldEventRecord): void {
        for (const listener of this.listeners) {
            listener(event);
        }
    }
}

export const worldEventBus = new InternalWorldEventBus();

export function appendWorldEvent(
    events: LivingWorldEventRecord[],
    event: Omit<LivingWorldEventRecord, 'id'>,
): { events: LivingWorldEventRecord[]; record: LivingWorldEventRecord } {
    const record: LivingWorldEventRecord = {
        ...event,
        id: `wev_${event.day}_${event.worldMinute}_${events.length}`,
    };
    const next = [record, ...events].slice(0, MAX_EVENT_HISTORY);
    worldEventBus.emit(record);
    return { events: next, record };
}

export function generateBoundedWorldEvent(
    agents: Record<CitizenId, CitizenAgentState>,
    clock: WorldClockState,
    seedCounter: number,
): Omit<LivingWorldEventRecord, 'id'> | null {
    const worldMinute = getTotalWorldMinutes(clock);
    const hour = Math.floor(clock.minuteOfDay / 60);
    const candidates: WorldEventKind[] = [
        'shop_new_customer',
        'internship_opportunity',
        'household_unexpected_expense',
        'agent_visited_friend',
        'colleague_requested_assistance',
        'fictional_observation_discovered',
        'employee_missed_work',
    ];
    const kind = candidates[Math.abs(seedCounter) % candidates.length];

    switch (kind) {
        case 'shop_new_customer':
            return {
                kind,
                agentId: 'victor_hale',
                title: 'New Customer at Hale Electronics',
                summary:
                    'A district studio ordered diagnostic serial cables from Victor Hale, boosting shop optimism.',
                worldMinute,
                day: clock.day,
            };
        case 'internship_opportunity':
            return {
                kind,
                agentId: 'sofia_bennett',
                title: 'University Internship Notice Posted',
                summary:
                    'Sofia Bennett received an interview preparation notice for the Nova Tech Winter Cohort.',
                worldMinute,
                day: clock.day,
            };
        case 'household_unexpected_expense':
            return {
                kind,
                agentId: 'daniel_brooks',
                title: 'Household Transit & Clinic Copay',
                summary:
                    'Daniel Brooks noted an unexpected monthly transit pass & clinic fee in Maple Row #4.',
                worldMinute,
                day: clock.day,
            };
        case 'agent_visited_friend':
            return {
                kind,
                agentId: 'maya_chen',
                title: 'Coffee Architecture Chat',
                summary:
                    'Maya Chen stopped near Byte & Bean to bounce API ideas with fellow district engineers.',
                worldMinute,
                day: clock.day,
            };
        case 'colleague_requested_assistance':
            return {
                kind,
                agentId: 'daniel_brooks',
                title: 'SOC Shift Coverage Request',
                summary:
                    'Security Operations asked Daniel Brooks for help triaging routine badge expiry alerts.',
                worldMinute,
                day: clock.day,
            };
        case 'fictional_observation_discovered':
            return {
                kind,
                agentId: 'noah_mercer',
                title: 'Civic Filing Anomaly Noted',
                summary:
                    'Noah Mercer flagged an archived 2029 municipal vendor waiver matching Sublevel Building B.',
                worldMinute,
                day: clock.day,
                isStorySensitive: true,
            };
        case 'employee_missed_work':
            if (hour >= 10 && agents.maya_chen.energy < 35) {
                return {
                    kind,
                    agentId: 'maya_chen',
                    title: 'Late Arrival Notice',
                    summary:
                        'Maya Chen worked late on prototype tests and arrived late to morning Engineering sync.',
                    worldMinute,
                    day: clock.day,
                };
            }
            return {
                kind: 'colleague_requested_assistance',
                agentId: 'maya_chen',
                title: 'Code Review Peer Request',
                summary: 'Maya Chen offered to pair-debug service queue retries with colleagues.',
                worldMinute,
                day: clock.day,
            };
        default:
            return null;
    }
}
