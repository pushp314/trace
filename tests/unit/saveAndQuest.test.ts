import { beforeEach, describe, expect, it } from 'vitest';
import { OPENING_MESSAGES } from '@/content/messages/openingMessages';
import {
    clearLocalSave,
    createInitialSave,
    isValidSaveData,
    loadLocalSave,
    SAVE_STORAGE_KEY,
    writeLocalSave,
} from '@/lib/save/localSave';
import { useGameStore } from '@/stores/gameStore';

describe('localSave & quest progression', () => {
    beforeEach(() => {
        window.localStorage.clear();
        useGameStore.setState({
            initialized: false,
            screen: 'menu',
            savedPreview: null,
            completedObjectives: [],
            collectedItems: [],
            readMessageIds: [],
            activeOverlay: 'none',
            level: 1,
            xp: 0,
            xpToNext: 100,
        });
    });

    it('serializes, validates, and restores local guest saves', () => {
        const save = createInitialSave('Jordan', 'cybersecurity_engineer');
        expect(isValidSaveData(save)).toBe(true);

        expect(writeLocalSave(save)).toBe(true);
        const loaded = loadLocalSave();
        expect(loaded?.playerName).toBe('Jordan');
        expect(loaded?.career).toBe('cybersecurity_engineer');
        expect(loaded?.currentScene).toBe('ApartmentScene');

        clearLocalSave();
        expect(loadLocalSave()).toBeNull();
    });

    it('rejects malformed save payloads safely', () => {
        window.localStorage.setItem(SAVE_STORAGE_KEY, '{"version": 99}');
        expect(loadLocalSave()).toBeNull();

        window.localStorage.setItem(SAVE_STORAGE_KEY, 'not-json');
        expect(loadLocalSave()).toBeNull();
    });

    it('completes all 4 opening quest objectives and restores after reload', () => {
        const store = useGameStore.getState();
        store.startNewGame('Samira', 'python_engineer');

        store.collectItem('acme_employee_id');
        expect(useGameStore.getState().collectedItems).toContain('acme_employee_id');
        expect(useGameStore.getState().completedObjectives).toContain('collect_employee_id');

        for (const msg of OPENING_MESSAGES) {
            useGameStore.getState().markMessageRead(msg.id);
        }
        expect(useGameStore.getState().completedObjectives).toContain('inspect_messages');

        useGameStore.getState().completeObjective('speak_to_caretaker');
        expect(useGameStore.getState().completedObjectives).toContain('speak_to_caretaker');

        useGameStore.getState().updatePlayerPosition({ x: 232, y: 248, facing: 'down' }, true);
        useGameStore.getState().completeLeaveApartment();

        const finalState = useGameStore.getState();
        expect(finalState.completedObjectives).toHaveLength(4);
        expect(finalState.level).toBe(2);
        expect(finalState.xp).toBe(50);

        // Simulate page reload into a fresh store initialization
        useGameStore.setState({
            screen: 'menu',
            playerName: '',
            completedObjectives: [],
            collectedItems: [],
            level: 1,
            xp: 0,
        });
        useGameStore.getState().initFromStorage();
        expect(useGameStore.getState().savedPreview?.playerName).toBe('Samira');
        expect(useGameStore.getState().continueSavedGame()).toBe(true);
        expect(useGameStore.getState().playerPosition).toEqual({ x: 232, y: 248, facing: 'down' });
        expect(useGameStore.getState().completedObjectives).toHaveLength(4);
    });
});
