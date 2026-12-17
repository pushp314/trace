import { describe, expect, it } from 'vitest';
import { EVIDENCE_CATALOG } from '@/content/evidence/evidenceCatalog';
import { ITEMS } from '@/content/items/itemCatalog';
import { QUESTS_CATALOG, QUEST_PY_001 } from '@/content/quests/questsCatalog';
import { SKILLS } from '@/content/skills/skillCatalog';
import {
    addEvidenceHypothesisConnection,
    addPersonalInvestigationNote,
    collectEvidenceRecord,
} from '@/game/systems/EvidenceEngine';
import { addItemToInventory, removeItemFromInventory } from '@/game/systems/InventoryEngine';
import {
    applyTotalXpGain,
    calculateLevelState,
    evaluateCareerRanks,
    resolveCurrentCareerRankTitle,
    xpRequiredForLevel,
} from '@/game/systems/ProgressionEngine';
import { evaluateQuestState, validateQuestCatalog } from '@/game/systems/QuestEngine';
import { grantRewardBundle, type RewardTargetState } from '@/game/systems/RewardEngine';
import { evaluateSkillNode, validateSkillCatalog } from '@/game/systems/SkillTreeEngine';
import { createInitialSave, migrateSaveData, V2_SAVE_STORAGE_KEY } from '@/lib/save/localSave';

describe('ProgressionEngine XP curve, multi-level ups & rank separation', () => {
    it('follows 100 * (L - 1) * L / 2 exact curve boundaries', () => {
        expect(xpRequiredForLevel(1)).toBe(0);
        expect(xpRequiredForLevel(2)).toBe(100);
        expect(xpRequiredForLevel(3)).toBe(300);
        expect(xpRequiredForLevel(4)).toBe(600);
        expect(xpRequiredForLevel(5)).toBe(1000);
        expect(xpRequiredForLevel(6)).toBe(1500);

        expect(calculateLevelState(99).level).toBe(1);
        expect(calculateLevelState(100).level).toBe(2);
        expect(calculateLevelState(299).level).toBe(2);
        expect(calculateLevelState(300).level).toBe(3);
    });

    it('supports multiple level increases in a single XP reward', () => {
        const res = applyTotalXpGain(0, 620);
        expect(res.previousLevel).toBe(1);
        expect(res.level).toBe(4);
        expect(res.levelsGained).toBe(3);
        expect(res.skillPointsAwarded).toBe(3);
        expect(res.xpIntoLevel).toBe(20);
        expect(res.xpForNextLevel).toBe(400);
    });

    it('keeps level eligibility separate from required mission and skill promotion prerequisites', () => {
        const atLevelSixNoReqs = evaluateCareerRanks('python_engineer', 6, [], []);
        const rank2 = atLevelSixNoReqs.find((r) => r.rank.title === 'Junior Python Developer');
        expect(rank2?.status).toBe('level_eligible_missing_reqs');
        expect(rank2?.levelMet).toBe(true);
        expect(rank2?.missionsMet).toBe(false);
        expect(rank2?.skillsMet).toBe(false);
        expect(resolveCurrentCareerRankTitle('python_engineer', 6, [], [])).toBe(
            'Engineering Intern',
        );

        expect(
            resolveCurrentCareerRankTitle(
                'python_engineer',
                6,
                ['py_001'],
                ['py_data_types', 'py_control_flow'],
            ),
        ).toBe('Junior Python Developer');
    });
});

describe('QuestEngine, SkillTreeEngine, InventoryEngine, EvidenceEngine & RewardEngine', () => {
    it('validates all production quest and skill catalogs without errors or cycles', () => {
        expect(validateQuestCatalog(QUESTS_CATALOG)).toEqual([]);
        expect(validateSkillCatalog(SKILLS)).toEqual([]);
    });

    it('detects circular prerequisites in malformed quest definitions', () => {
        const errors = validateQuestCatalog([
            {
                ...QUEST_PY_001,
                id: 'loop_a',
                prerequisites: ['loop_b'],
            },
            {
                ...QUEST_PY_001,
                id: 'loop_b',
                prerequisites: ['loop_a'],
            },
        ]);
        expect(errors.some((e) => e.includes('Circular quest prerequisite'))).toBe(true);
    });

    it('evaluates quest states and keeps career quests pending until prerequisites finish', () => {
        const locked = evaluateQuestState(QUEST_PY_001, {
            career: 'python_engineer',
            completedObjectives: [],
            completedMissions: [],
            questStates: {},
            unlockedMissions: [],
        });
        expect(locked.state).toBe('locked');

        const active = evaluateQuestState(QUEST_PY_001, {
            career: 'python_engineer',
            completedObjectives: ['meet_assigned_mentor', 'py_001_read_ticket'],
            completedMissions: [],
            questStates: { quest_a_new_beginning: 'completed', py_001: 'active' },
            unlockedMissions: ['py_001'],
        });
        expect(active.state).toBe('active');
        expect(active.completedCount).toBe(2);
    });

    it('enforces skill prerequisites, level gates, and prevents premature unlocks', () => {
        const controlFlow = SKILLS.find((s) => s.id === 'py_control_flow')!;
        const lockedEval = evaluateSkillNode(controlFlow, 'python_engineer', 2, 2, [], []);
        expect(lockedEval.status).toBe('locked');
        expect(lockedEval.canUnlock).toBe(false);
        expect(lockedEval.missingPrerequisites).toEqual(['py_data_types']);

        const availableEval = evaluateSkillNode(
            controlFlow,
            'python_engineer',
            2,
            1,
            ['py_data_types'],
            [],
        );
        expect(availableEval.status).toBe('available');
        expect(availableEval.canUnlock).toBe(true);
    });

    it('blocks deletion of story-essential items and supports adding tools', () => {
        const init = createInitialSave('Ari', 'python_engineer');
        const deleteAttempt = removeItemFromInventory(init.inventory, ITEMS, 'acme_employee_id');
        expect(deleteAttempt.removed).toBe(false);
        expect(deleteAttempt.reason).toContain('Story-essential');

        const addTool = addItemToInventory(init.inventory, ITEMS, 'tool_csv_reader', 1);
        expect(addTool.addedQuantity).toBe(1);
        expect(addTool.inventory.some((s) => s.itemId === 'tool_csv_reader')).toBe(true);

        const removeTool = removeItemFromInventory(addTool.inventory, ITEMS, 'tool_csv_reader', 1);
        expect(removeTool.removed).toBe(true);
    });

    it('prevents duplicate evidence records and supports hypothesis links & notes', () => {
        const first = collectEvidenceRecord([], EVIDENCE_CATALOG, 'ev_n_message');
        expect(first.added).toBe(true);
        const dup = collectEvidenceRecord(first.records, EVIDENCE_CATALOG, 'ev_n_message');
        expect(dup.added).toBe(false);

        const second = collectEvidenceRecord(dup.records, EVIDENCE_CATALOG, 'ev_noticeboard');
        expect(second.records.length).toBe(2);

        const link = addEvidenceHypothesisConnection(
            [],
            'ev_n_message',
            'ev_noticeboard',
            'Both reference suspended Building B systems',
        );
        expect(link.added).toBe(true);
        const dupLink = addEvidenceHypothesisConnection(
            link.connections,
            'ev_noticeboard',
            'ev_n_message',
            'Reverse duplicate',
        );
        expect(dupLink.added).toBe(false);

        const notes = addPersonalInvestigationNote([], 'Project MIRROR', 'Lead 1', 'Check Ops');
        expect(notes.added).toBe(true);
    });

    it('makes RewardEngine deterministic and strictly idempotent per txId', () => {
        const save = createInitialSave('Maya', 'python_engineer');
        const target: RewardTargetState = {
            career: save.career,
            level: save.level,
            xp: save.xp,
            xpToNext: save.xpToNext,
            totalXp: save.totalXp,
            rank: save.rank,
            skillPoints: save.skillPoints,
            credits: save.credits,
            unlockedSkills: save.unlockedSkills,
            unlockedAbilities: save.unlockedAbilities,
            completedMissions: save.completedMissions,
            unlockedMissions: save.unlockedMissions,
            questStates: save.questStates,
            inventory: save.inventory,
            collectedItems: save.collectedItems,
            collectedEvidence: save.collectedEvidence,
            reputation: save.reputation,
            storyProgress: save.storyProgress,
            rewardTransactions: save.rewardTransactions,
        };

        const first = grantRewardBundle(target, 'tx_test_reward', 'Test Reward', {
            xp: 310,
            credits: 250,
            items: [{ itemId: 'tool_csv_reader', quantity: 1 }],
            evidenceIds: ['ev_n_message'],
            reputation: { acmeReputation: 15, mentorTrust: 10 },
        });
        expect(first.applied).toBe(true);
        expect(first.newLevel).toBe(3);
        expect(first.skillPointsAwarded).toBe(2);
        expect(first.nextState.credits).toBe(300);

        const second = grantRewardBundle(first.nextState, 'tx_test_reward', 'Test Reward', {
            xp: 310,
            credits: 250,
        });
        expect(second.applied).toBe(false);
        expect(second.nextState.totalXp).toBe(310);
        expect(second.nextState.credits).toBe(300);
    });

    it('migrates TRACE-002 v2 saves cleanly into v3 with retrofitted inventory and evidence', () => {
        const v2Save = {
            version: 2,
            playerName: 'ElenaTest',
            career: 'cybersecurity_engineer',
            rank: 'Intern',
            level: 3,
            xp: 50,
            xpToNext: 225,
            currentMap: 'security_dept',
            playerPosition: { x: 200, y: 180, facing: 'down' },
            discoveredLocations: ['apartment', 'nova_city', 'acme_reception', 'security_dept'],
            completedObjectives: [
                'collect_employee_id',
                'read_welcome_message',
                'read_n_message',
                'speak_to_caretaker',
                'leave_apartment',
                'explore_nova_city',
                'find_acme_labs',
                'speak_to_evelyn',
                'enter_assigned_department',
                'meet_assigned_mentor',
                'speak_to_colleague',
                'locate_assigned_workstation',
            ],
            collectedItems: ['acme_employee_id'],
            storyProgress: {
                wokeUp: true,
                collectedId: true,
                readWelcomeMessage: true,
                readNMessage: true,
                talkedToCaretaker: true,
                leftApartment: true,
                exploredNovaCity: true,
                enteredAcmeLabs: true,
                spokeToEvelyn: true,
                enteredDepartment: true,
                metMentor: true,
                spokeToColleague: true,
                locatedWorkstation: true,
            },
            readMessageIds: ['msg_acme_onboarding', 'msg_informant_n'],
            knownNpcIds: ['npc_caretaker', 'npc_evelyn', 'npc_elena', 'npc_daniel'],
            collectedObservations: ['obs_noticeboard', 'obs_sec_board'],
            unlockedMissions: ['sec_001'],
            selectedChoices: [],
            updatedAt: '2026-12-17T00:00:00.000Z',
        };

        window.localStorage.setItem(V2_SAVE_STORAGE_KEY, JSON.stringify(v2Save));
        const migrated = migrateSaveData(v2Save);
        expect(migrated).not.toBeNull();
        expect(migrated?.version).toBe(5);
        expect(migrated?.level).toBe(3);
        expect(migrated?.skillPoints).toBe(2);
        expect(migrated?.collectedItems).toContain('starter_security_notebook');
        expect(migrated?.collectedItems).toContain('office_access_card');
        expect(migrated?.collectedEvidence.some((e) => e.evidenceId === 'ev_n_message')).toBe(true);
        expect(migrated?.collectedEvidence.some((e) => e.evidenceId === 'ev_sec_board')).toBe(true);
        expect(migrated?.questStates.quest_a_new_beginning).toBe('completed');
        expect(migrated?.questStates.sec_001).toBe('active');
    });
});
