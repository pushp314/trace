import { beforeEach, describe, expect, it } from 'vitest';
import { OPENING_MESSAGES } from '@/content/messages/openingMessages';
import { OPENING_QUEST } from '@/content/quests/openingQuest';
import { gameEvents } from '@/lib/events/gameEvents';
import {
    clearLocalSave,
    createInitialSave,
    isValidSaveData,
    LEGACY_SAVE_STORAGE_KEY,
    loadLocalSave,
    migrateSaveData,
    SAVE_STORAGE_KEY,
    writeLocalSave,
} from '@/lib/save/localSave';
import { useGameStore } from '@/stores/gameStore';

describe('localSave v2 migration & 12-objective quest progression', () => {
    beforeEach(() => {
        window.localStorage.clear();
        gameEvents.clearAll();
        useGameStore.setState({
            initialized: false,
            screen: 'menu',
            savedPreview: null,
            currentMap: 'apartment',
            discoveredLocations: ['apartment'],
            completedObjectives: [],
            collectedItems: [],
            readMessageIds: [],
            knownNpcIds: [],
            collectedObservations: [],
            unlockedMissions: [],
            selectedChoices: [],
            activeOverlay: 'none',
            level: 1,
            xp: 0,
            xpToNext: 100,
        });
    });

    it('serializes, validates, and restores v4 saves', () => {
        const save = createInitialSave('Jordan', 'cybersecurity_engineer');
        expect(isValidSaveData(save)).toBe(true);
        expect(writeLocalSave(save)).toBe(true);

        const loaded = loadLocalSave();
        expect(loaded?.version).toBe(8);
        expect(loaded?.livingWorld?.clock.day).toBe(1);
        expect(loaded?.economy?.currencyCode).toBe('NC');
        expect(Object.keys(loaded?.livingWorld?.agents ?? {})).toHaveLength(5);
        expect(loaded?.playerName).toBe('Jordan');
        expect(loaded?.currentMap).toBe('apartment');

        clearLocalSave();
        expect(loadLocalSave()).toBeNull();
    });

    it('migrates TRACE-001 v1 local saves cleanly without discarding progress', () => {
        const legacySave = {
            version: 1,
            playerName: 'Samira',
            career: 'python_engineer',
            rank: 'Intern',
            level: 1,
            xp: 70,
            xpToNext: 100,
            currentScene: 'ApartmentScene',
            playerPosition: { x: 200, y: 180, facing: 'down' },
            completedObjectives: ['collect_employee_id', 'inspect_messages', 'speak_to_caretaker'],
            collectedItems: ['acme_employee_id'],
            storyProgress: {
                wokeUp: true,
                collectedId: true,
                readMessages: true,
                talkedToCaretaker: true,
                leftApartment: false,
            },
            readMessageIds: ['msg_acme_onboarding', 'msg_informant_n'],
            updatedAt: '2026-12-17T00:00:00.000Z',
        };

        window.localStorage.setItem(LEGACY_SAVE_STORAGE_KEY, JSON.stringify(legacySave));
        const migrated = loadLocalSave();
        expect(migrated).not.toBeNull();
        expect(migrated?.version).toBe(8);
        expect(migrated?.currentMap).toBe('apartment');
        expect(migrated?.completedObjectives).toEqual([
            'collect_employee_id',
            'read_welcome_message',
            'read_n_message',
            'speak_to_caretaker',
        ]);
        expect(migrated?.knownNpcIds).toContain('npc_caretaker');
        expect(migrateSaveData({ version: 99 })).toBeNull();

        window.localStorage.setItem(SAVE_STORAGE_KEY, 'not-json');
        // Recovers from legacy key if primary save is corrupted, then returns null when all corrupted
        expect(loadLocalSave()?.version).toBe(8);
        window.localStorage.removeItem(LEGACY_SAVE_STORAGE_KEY);
        expect(loadLocalSave()).toBeNull();

        const v6Save = {
            ...createInitialSave('Robin', 'python_engineer'),
            version: 6,
            credits: 425,
        };
        delete (v6Save as { livingWorld?: unknown }).livingWorld;
        delete (v6Save as { economy?: unknown }).economy;
        const migratedV6 = migrateSaveData(v6Save);
        expect(migratedV6?.version).toBe(8);
        expect(migratedV6?.credits).toBe(425);
        expect(migratedV6?.economy?.accounts.acct_player_checking?.balance).toBe(425);
        expect(Object.keys(migratedV6?.livingWorld?.agents ?? {})).toHaveLength(5);
    });

    it('completes the full 12-objective opening story for Python Engineer and prevents duplicate XP', () => {
        const store = useGameStore.getState();
        store.startNewGame('Alex', 'python_engineer');

        useGameStore.getState().collectItem('acme_employee_id');
        for (const msg of OPENING_MESSAGES) {
            useGameStore.getState().markMessageRead(msg.id);
        }
        useGameStore.getState().interactWithNpc('npc_caretaker');
        // Finish caretaker dialogue branch
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().selectDialogueChoice({
            label: 'Where?',
            nextNodeId: 'ct_directions',
        });
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().advanceDialogue();

        useGameStore.getState().transitionToMap('nova_city', 'from_apartment');
        useGameStore.getState().transitionToMap('acme_reception', 'from_city');
        useGameStore.getState().interactWithNpc('npc_evelyn');
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().advanceDialogue();

        useGameStore.getState().transitionToMap('engineering_dept', 'from_reception');
        useGameStore.getState().interactWithNpc('npc_adrian');
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().advanceDialogue();

        useGameStore.getState().interactWithNpc('npc_maya');
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().selectDialogueChoice({
            label: 'Where is my assigned workstation?',
            nextNodeId: 'my_ws',
        });
        useGameStore.getState().advanceDialogue();

        useGameStore.getState().interactWithWorkstation('engineering_dept');

        const finalState = useGameStore.getState();
        expect(
            OPENING_QUEST.objectives.every((o) => finalState.completedObjectives.includes(o.id)),
        ).toBe(true);
        expect(finalState.completedObjectives).toContain('py_001_read_ticket');
        expect(finalState.unlockedMissions).toEqual(['py_001']);

        const xpBeforeDuplicate = finalState.xp;
        useGameStore.getState().completeObjective('locate_assigned_workstation');
        expect(useGameStore.getState().xp).toBe(xpBeforeDuplicate);
    });

    it('unlocks SEC-001 for Cybersecurity Engineer and restores full state after reload', () => {
        useGameStore.getState().startNewGame('Maya', 'cybersecurity_engineer');
        useGameStore.getState().collectItem('acme_employee_id');
        OPENING_MESSAGES.forEach((m) => useGameStore.getState().markMessageRead(m.id));
        useGameStore.getState().completeObjective('speak_to_caretaker');
        useGameStore.getState().transitionToMap('nova_city', 'from_apartment');
        useGameStore.getState().transitionToMap('acme_reception', 'from_city');
        useGameStore.getState().completeObjective('speak_to_evelyn');
        useGameStore.getState().transitionToMap('security_dept', 'from_reception');
        useGameStore.getState().completeObjective('meet_assigned_mentor');
        useGameStore.getState().interactWithNpc('npc_daniel');
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().selectDialogueChoice({
            label: 'Got it.',
            nextNodeId: 'dn_ws',
        });
        useGameStore.getState().advanceDialogue();
        useGameStore.getState().interactWithWorkstation('security_dept');

        expect(useGameStore.getState().unlockedMissions).toEqual(['sec_001']);

        useGameStore.setState({
            screen: 'menu',
            currentMap: 'apartment',
            completedObjectives: [],
            unlockedMissions: [],
        });
        useGameStore.getState().initFromStorage();
        expect(useGameStore.getState().continueSavedGame()).toBe(true);
        expect(useGameStore.getState().currentMap).toBe('security_dept');
        expect(useGameStore.getState().unlockedMissions).toEqual(['sec_001']);
        expect(useGameStore.getState().discoveredLocations).toEqual([
            'apartment',
            'nova_city',
            'acme_reception',
            'security_dept',
        ]);
    });
});
