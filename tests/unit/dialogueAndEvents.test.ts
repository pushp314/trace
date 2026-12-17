import { describe, expect, it, vi } from 'vitest';
import { WORLD_DIALOGUES } from '@/content/dialogues/worldDialogues';
import {
    evaluateDialogueCondition,
    resolveNextNodeId,
    resolveNodeChoices,
    validateDialogueCatalog,
} from '@/game/systems/DialogueEngine';
import { gameEvents } from '@/lib/events/gameEvents';
import { createInitialStoryFlags } from '@/lib/save/localSave';

describe('DialogueEngine & TypedGameEventBus', () => {
    it('validates all dialogue graphs have zero broken node or choice references', () => {
        expect(validateDialogueCatalog(WORLD_DIALOGUES)).toEqual([]);
    });

    it('evaluates career-specific conditional dialogue branches accurately', () => {
        const seq = WORLD_DIALOGUES.evelyn_checkin;
        const node = seq.nodes.ev_1;

        const pyCtx = {
            career: 'python_engineer' as const,
            completedObjectives: [],
            collectedItems: [],
            discoveredLocations: [
                'apartment' as const,
                'nova_city' as const,
                'acme_reception' as const,
            ],
            storyProgress: createInitialStoryFlags(),
            selectedChoices: [],
        };
        expect(resolveNextNodeId(seq, node, pyCtx)).toBe('ev_py');

        const secCtx = { ...pyCtx, career: 'cybersecurity_engineer' as const };
        expect(resolveNextNodeId(seq, node, secCtx)).toBe('ev_sec');
    });

    it('filters node choices by condition', () => {
        const seq = WORLD_DIALOGUES.caretaker_first_meeting;
        const choices = resolveNodeChoices(seq.nodes.ct_3, {
            career: 'python_engineer',
            completedObjectives: [],
            collectedItems: [],
            discoveredLocations: ['apartment'],
            storyProgress: createInitialStoryFlags(),
            selectedChoices: [],
        });
        expect(choices).toHaveLength(2);
        expect(
            evaluateDialogueCondition(
                { requiredFlags: ['wokeUp'] },
                {
                    career: 'python_engineer',
                    completedObjectives: [],
                    collectedItems: [],
                    discoveredLocations: ['apartment'],
                    storyProgress: { ...createInitialStoryFlags(), wokeUp: true },
                    selectedChoices: [],
                },
            ),
        ).toBe(true);
    });

    it('deduplicates identical event listeners and unsubscribes cleanly', () => {
        gameEvents.clearAll();
        const handler = vi.fn();
        const unsub1 = gameEvents.on('NPC_INTERACTED', handler);
        const unsub2 = gameEvents.on('NPC_INTERACTED', handler);
        expect(gameEvents.listenerCount('NPC_INTERACTED')).toBe(1);

        gameEvents.emit('NPC_INTERACTED', { npcId: 'npc_evelyn', mapId: 'acme_reception' });
        expect(handler).toHaveBeenCalledTimes(1);

        unsub1();
        unsub2();
        expect(gameEvents.listenerCount('NPC_INTERACTED')).toBe(0);
    });
});
