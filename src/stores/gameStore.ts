import { create } from 'zustand';
import { CAREERS } from '@/content/careers';
import { OPENING_MESSAGES } from '@/content/messages/openingMessages';
import { OPENING_QUEST } from '@/content/quests/openingQuest';
import { playSfx } from '@/lib/audio/sfx';
import {
    createInitialSave,
    DEFAULT_PLAYER_SPAWN,
    DEFAULT_SETTINGS,
    loadLocalSave,
    loadSettings,
    writeLocalSave,
    writeSettings,
} from '@/lib/save/localSave';
import type {
    ActiveOverlay,
    AppScreen,
    CareerId,
    DialogueChoice,
    DialogueSequence,
    GameSettings,
    InteractionPromptPayload,
    ItemId,
    ObjectiveId,
    PlayerPosition,
    SaveGameData,
    StoryFlags,
} from '@/types/game';

function applyXpGain(
    level: number,
    xp: number,
    xpToNext: number,
    gain: number,
): { level: number; xp: number; xpToNext: number } {
    let nextLevel = level;
    let nextXp = xp + gain;
    let nextThreshold = xpToNext;

    while (nextXp >= nextThreshold) {
        nextXp -= nextThreshold;
        nextLevel += 1;
        nextThreshold = Math.round(nextThreshold * 1.5);
    }

    return { level: nextLevel, xp: nextXp, xpToNext: nextThreshold };
}

export interface GameState {
    initialized: boolean;
    screen: AppScreen;
    savedPreview: SaveGameData | null;

    playerName: string;
    career: CareerId;
    rank: string;
    level: number;
    xp: number;
    xpToNext: number;
    currentScene: 'ApartmentScene';
    playerPosition: PlayerPosition;
    completedObjectives: ObjectiveId[];
    collectedItems: ItemId[];
    storyProgress: StoryFlags;
    readMessageIds: string[];

    activeOverlay: ActiveOverlay;
    activeDialogue: DialogueSequence | null;
    currentDialogueNodeId: string | null;
    dialogueOnCompleteCallback: (() => void) | null;
    interactionPrompt: InteractionPromptPayload | null;
    toastMessage: string | null;
    settings: GameSettings;

    initFromStorage: () => void;
    goToCharacterSelect: () => void;
    returnToMenu: () => void;
    startNewGame: (playerName: string, career: CareerId) => void;
    continueSavedGame: () => boolean;
    updatePlayerPosition: (pos: PlayerPosition, persist?: boolean) => void;
    markWokeUp: () => void;
    collectItem: (itemId: ItemId) => void;
    markMessageRead: (messageId: string) => void;
    completeObjective: (objectiveId: ObjectiveId) => void;
    startDialogue: (sequence: DialogueSequence, onComplete?: () => void) => void;
    advanceDialogue: () => void;
    selectDialogueChoice: (choice: DialogueChoice) => void;
    setOverlay: (overlay: ActiveOverlay) => void;
    toggleOverlay: (
        overlay: Exclude<ActiveOverlay, 'none' | 'dialogue' | 'chapter_complete'>,
    ) => void;
    closeOverlay: () => void;
    setInteractionPrompt: (prompt: InteractionPromptPayload | null) => void;
    showToast: (message: string) => void;
    clearToast: () => void;
    updateSettings: (partial: Partial<GameSettings>) => void;
    saveNow: () => boolean;
    completeLeaveApartment: () => void;
}

function toSavePayload(state: GameState): SaveGameData {
    return {
        version: 1,
        playerName: state.playerName,
        career: state.career,
        rank: state.rank,
        level: state.level,
        xp: state.xp,
        xpToNext: state.xpToNext,
        currentScene: state.currentScene,
        playerPosition: state.playerPosition,
        completedObjectives: state.completedObjectives,
        collectedItems: state.collectedItems,
        storyProgress: state.storyProgress,
        readMessageIds: state.readMessageIds,
        updatedAt: new Date().toISOString(),
    };
}

export const useGameStore = create<GameState>((set, get) => ({
    initialized: false,
    screen: 'menu',
    savedPreview: null,

    playerName: '',
    career: 'python_engineer',
    rank: CAREERS.python_engineer.startingRank,
    level: 1,
    xp: 0,
    xpToNext: 100,
    currentScene: 'ApartmentScene',
    playerPosition: { ...DEFAULT_PLAYER_SPAWN },
    completedObjectives: [],
    collectedItems: [],
    storyProgress: {
        wokeUp: false,
        collectedId: false,
        readMessages: false,
        talkedToCaretaker: false,
        leftApartment: false,
    },
    readMessageIds: [],

    activeOverlay: 'none',
    activeDialogue: null,
    currentDialogueNodeId: null,
    dialogueOnCompleteCallback: null,
    interactionPrompt: null,
    toastMessage: null,
    settings: { ...DEFAULT_SETTINGS },

    initFromStorage: () => {
        const saved = loadLocalSave();
        const settings = loadSettings();
        set({
            initialized: true,
            savedPreview: saved,
            settings,
        });
    },

    goToCharacterSelect: () => {
        playSfx('ui_click');
        set({ screen: 'character_select' });
    },

    returnToMenu: () => {
        const state = get();
        if (state.screen === 'playing') {
            const saved = toSavePayload(state);
            writeLocalSave(saved);
            set({
                screen: 'menu',
                activeOverlay: 'none',
                activeDialogue: null,
                currentDialogueNodeId: null,
                dialogueOnCompleteCallback: null,
                interactionPrompt: null,
                savedPreview: saved,
            });
            return;
        }
        set({
            screen: 'menu',
            activeOverlay: 'none',
            savedPreview: loadLocalSave(),
        });
    },

    startNewGame: (playerName, career) => {
        const initial = createInitialSave(playerName, career);
        writeLocalSave(initial);
        playSfx('quest_step');
        set({
            screen: 'playing',
            savedPreview: initial,
            playerName: initial.playerName,
            career: initial.career,
            rank: initial.rank,
            level: initial.level,
            xp: initial.xp,
            xpToNext: initial.xpToNext,
            currentScene: initial.currentScene,
            playerPosition: { ...initial.playerPosition },
            completedObjectives: [],
            collectedItems: [],
            storyProgress: { ...initial.storyProgress },
            readMessageIds: [],
            activeOverlay: 'none',
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
            interactionPrompt: null,
            toastMessage: 'Quest Started: A New Beginning',
        });
    },

    continueSavedGame: () => {
        const saved = loadLocalSave();
        if (!saved) return false;
        playSfx('ui_click');
        set({
            screen: 'playing',
            savedPreview: saved,
            playerName: saved.playerName,
            career: saved.career,
            rank: saved.rank,
            level: saved.level,
            xp: saved.xp,
            xpToNext: saved.xpToNext,
            currentScene: saved.currentScene,
            playerPosition: { ...saved.playerPosition },
            completedObjectives: [...saved.completedObjectives],
            collectedItems: [...saved.collectedItems],
            storyProgress: { ...saved.storyProgress },
            readMessageIds: [...saved.readMessageIds],
            activeOverlay: 'none',
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
            interactionPrompt: null,
            toastMessage: `Welcome back, ${saved.playerName}`,
        });
        return true;
    },

    updatePlayerPosition: (pos, persist = false) => {
        set({ playerPosition: pos });
        if (persist) {
            const saved = toSavePayload(get());
            writeLocalSave(saved);
            set({ savedPreview: saved });
        }
    },

    markWokeUp: () => {
        const state = get();
        if (state.storyProgress.wokeUp) return;
        const nextFlags: StoryFlags = { ...state.storyProgress, wokeUp: true };
        set({ storyProgress: nextFlags });
        const saved = toSavePayload(get());
        writeLocalSave(saved);
        set({ savedPreview: saved });
    },

    collectItem: (itemId) => {
        const state = get();
        if (state.collectedItems.includes(itemId)) return;

        const nextItems = [...state.collectedItems, itemId];
        const nextFlags: StoryFlags = {
            ...state.storyProgress,
            collectedId: itemId === 'acme_employee_id' ? true : state.storyProgress.collectedId,
        };

        playSfx('pickup');
        set({
            collectedItems: nextItems,
            storyProgress: nextFlags,
            toastMessage: 'Collected: Acme Labs Employee ID',
        });

        if (itemId === 'acme_employee_id') {
            get().completeObjective('collect_employee_id');
        } else {
            const saved = toSavePayload(get());
            writeLocalSave(saved);
            set({ savedPreview: saved });
        }
    },

    markMessageRead: (messageId) => {
        const state = get();
        const nextRead = state.readMessageIds.includes(messageId)
            ? state.readMessageIds
            : [...state.readMessageIds, messageId];

        const allRead = OPENING_MESSAGES.every((msg) => nextRead.includes(msg.id));
        const nextFlags: StoryFlags = {
            ...state.storyProgress,
            readMessages: state.storyProgress.readMessages || allRead,
        };

        set({
            readMessageIds: nextRead,
            storyProgress: nextFlags,
        });

        if (allRead && !state.completedObjectives.includes('inspect_messages')) {
            get().completeObjective('inspect_messages');
        } else {
            const saved = toSavePayload(get());
            writeLocalSave(saved);
            set({ savedPreview: saved });
        }
    },

    completeObjective: (objectiveId) => {
        const state = get();
        if (state.completedObjectives.includes(objectiveId)) return;

        const objective = OPENING_QUEST.objectives.find((o) => o.id === objectiveId);
        const nextObjectives = [...state.completedObjectives, objectiveId];
        let xpGain = objective?.xpReward ?? 0;

        const nextFlags: StoryFlags = { ...state.storyProgress };
        if (objectiveId === 'collect_employee_id') nextFlags.collectedId = true;
        if (objectiveId === 'inspect_messages') nextFlags.readMessages = true;
        if (objectiveId === 'speak_to_caretaker') nextFlags.talkedToCaretaker = true;
        if (objectiveId === 'leave_apartment') nextFlags.leftApartment = true;

        const allQuestDone = OPENING_QUEST.objectives.every((o) => nextObjectives.includes(o.id));
        if (allQuestDone) {
            xpGain += OPENING_QUEST.completionXp;
        }

        const progression = applyXpGain(state.level, state.xp, state.xpToNext, xpGain);
        playSfx('quest_step');

        set({
            completedObjectives: nextObjectives,
            storyProgress: nextFlags,
            level: progression.level,
            xp: progression.xp,
            xpToNext: progression.xpToNext,
            toastMessage: allQuestDone
                ? `Quest Completed: ${OPENING_QUEST.title} (+${xpGain} XP)`
                : `Objective Complete: ${objective?.label ?? objectiveId} (+${xpGain} XP)`,
        });

        const saved = toSavePayload(get());
        writeLocalSave(saved);
        set({ savedPreview: saved });
    },

    startDialogue: (sequence, onComplete) => {
        playSfx('dialogue_blip');
        set({
            activeOverlay: 'dialogue',
            activeDialogue: sequence,
            currentDialogueNodeId: sequence.startNodeId,
            dialogueOnCompleteCallback: onComplete ?? null,
        });
    },

    advanceDialogue: () => {
        const state = get();
        if (!state.activeDialogue || !state.currentDialogueNodeId) return;
        const node = state.activeDialogue.nodes[state.currentDialogueNodeId];
        if (!node) {
            get().closeOverlay();
            return;
        }

        if (node.choices && node.choices.length > 0) {
            return;
        }

        if (node.nextNodeId && state.activeDialogue.nodes[node.nextNodeId]) {
            playSfx('dialogue_blip');
            set({ currentDialogueNodeId: node.nextNodeId });
            return;
        }

        const cb = state.dialogueOnCompleteCallback;
        set({
            activeOverlay: 'none',
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
        });
        cb?.();
    },

    selectDialogueChoice: (choice) => {
        const state = get();
        if (!state.activeDialogue) return;
        playSfx('dialogue_blip');

        if (choice.nextNodeId && state.activeDialogue.nodes[choice.nextNodeId]) {
            set({ currentDialogueNodeId: choice.nextNodeId });
            return;
        }

        const cb = state.dialogueOnCompleteCallback;
        set({
            activeOverlay: 'none',
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
        });
        cb?.();
    },

    setOverlay: (overlay) => {
        playSfx('ui_click');
        set({ activeOverlay: overlay });
    },

    toggleOverlay: (overlay) => {
        const current = get().activeOverlay;
        if (current === 'dialogue' || current === 'messages' || current === 'chapter_complete') {
            return;
        }
        playSfx('ui_click');
        set({ activeOverlay: current === overlay ? 'none' : overlay });
    },

    closeOverlay: () => {
        const state = get();
        const cb = state.activeOverlay === 'dialogue' ? state.dialogueOnCompleteCallback : null;
        playSfx('ui_click');
        set({
            activeOverlay: 'none',
            activeDialogue: null,
            currentDialogueNodeId: null,
            dialogueOnCompleteCallback: null,
        });
        cb?.();
    },

    setInteractionPrompt: (prompt) => {
        const prev = get().interactionPrompt;
        if (
            prev?.targetId === prompt?.targetId &&
            prev?.label === prompt?.label &&
            prev?.worldX === prompt?.worldX &&
            prev?.worldY === prompt?.worldY
        ) {
            return;
        }
        set({ interactionPrompt: prompt });
    },

    showToast: (message) => set({ toastMessage: message }),
    clearToast: () => set({ toastMessage: null }),

    updateSettings: (partial) => {
        const next = { ...get().settings, ...partial };
        writeSettings(next);
        set({ settings: next });
    },

    saveNow: () => {
        const saved = toSavePayload(get());
        const ok = writeLocalSave(saved);
        if (ok) {
            playSfx('ui_click');
            set({ savedPreview: saved, toastMessage: 'Progress saved locally' });
        }
        return ok;
    },

    completeLeaveApartment: () => {
        playSfx('door_open');
        get().completeObjective('leave_apartment');
        set({ activeOverlay: 'chapter_complete' });
    },
}));
