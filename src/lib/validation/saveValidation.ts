import { z } from 'zod';
import { ITEMS } from '@/content/items/itemCatalog';
import type { GameSettings, ItemId, MapId, MissionId, SaveGameData } from '@/types/game';

export const MAX_SAVE_BYTES = 262_144; // 256 KB max serialized save payload
export const MAX_CODE_CHARS = 32_768; // 32 KB max per Python/virtual file edit
export const MAX_DISPLAY_NAME_CHARS = 32;
export const MAX_CHARACTERS_PER_USER = 3;

export const VALID_MAP_IDS = [
    'apartment',
    'nova_city',
    'acme_reception',
    'engineering_dept',
    'security_dept',
    'forensics_lab',
    'residence_chen',
    'residence_brooks',
    'residence_hale_shop',
    'residence_bennett',
    'residence_mercer',
    'novabank',
    'novamart',
] as const satisfies readonly MapId[];

export const VALID_MISSION_IDS = [
    'py_001',
    'py_002',
    'py_003',
    'sec_001',
    'sec_002',
    'sec_003',
] as const satisfies readonly MissionId[];

export const VALID_ITEM_IDS = new Set<string>(Object.keys(ITEMS) as ItemId[]);

export const careerEnum = z.enum(['python_engineer', 'cybersecurity_engineer']);
export const directionEnum = z.enum(['down', 'up', 'left', 'right']);
export const mapEnum = z.enum(VALID_MAP_IDS);
export const missionEnum = z.enum(VALID_MISSION_IDS);
export const questStateEnum = z.enum([
    'locked',
    'available',
    'active',
    'ready_to_submit',
    'completed',
    'failed',
]);
export const appearanceEnum = z.enum(['player-python', 'player-security']);

const itemIdSchema = z
    .string()
    .trim()
    .min(1)
    .max(64)
    .refine((val): val is ItemId => VALID_ITEM_IDS.has(val), {
        message: 'Unknown inventory item identifier',
    });

const safeShortStr = (maxLen = 128) => z.string().max(maxLen);

const storyFlagsSchema = z
    .object({
        wokeUp: z.boolean(),
        collectedId: z.boolean(),
        readWelcomeMessage: z.boolean(),
        readNMessage: z.boolean(),
        talkedToCaretaker: z.boolean(),
        leftApartment: z.boolean(),
        exploredNovaCity: z.boolean(),
        enteredAcmeLabs: z.boolean(),
        spokeToEvelyn: z.boolean(),
        enteredDepartment: z.boolean(),
        metMentor: z.boolean(),
        spokeToColleague: z.boolean(),
        locatedWorkstation: z.boolean(),
    })
    .catchall(z.boolean())
    .refine((obj) => Object.keys(obj).length <= 80, {
        message: 'Too many story flags',
    });

const pythonExerciseRecordSchema = z.object({
    exerciseId: safeShortStr(64),
    missionId: missionEnum,
    validationStatus: z.enum(['untested', 'failed', 'passed', 'stale']),
    validatedCodeHash: safeShortStr(128).nullable(),
    validatedSourceSnapshot: z.string().max(MAX_CODE_CHARS).nullable(),
    lastTestSummary: z
        .object({
            passedCount: z.number().int().min(0).max(50),
            totalCount: z.number().int().min(0).max(50),
            allPassed: z.boolean(),
            codeHash: safeShortStr(128),
            testedAt: safeShortStr(64),
            results: z
                .array(
                    z.object({
                        id: safeShortStr(64),
                        title: safeShortStr(160),
                        passed: z.boolean(),
                        expectedSummary: safeShortStr(512),
                        actualSummary: safeShortStr(512),
                        errorMessage: safeShortStr(512).optional(),
                    }),
                )
                .max(30),
        })
        .nullable(),
    submittedAt: safeShortStr(64).nullable(),
    unlockedHintLevel: z.number().int().min(0).max(10),
});

const softwareToolRecordSchema = z.object({
    toolId: safeShortStr(64),
    itemId: itemIdSchema,
    name: safeShortStr(120),
    description: safeShortStr(512),
    sourceMissionId: missionEnum,
    version: safeShortStr(32),
    capabilityId: safeShortStr(64),
    inputSchema: safeShortStr(512),
    outputSchema: safeShortStr(512),
    entryFunctionName: safeShortStr(80),
    sourceSnapshot: z.string().max(MAX_CODE_CHARS),
    validationStatus: z.enum(['validated', 'needs_revalidation']),
    unlockedAt: safeShortStr(64),
    lastRunSummary: safeShortStr(512).optional(),
});

const securityIncidentProgressSchema = z.object({
    incidentId: safeShortStr(64),
    missionId: missionEnum,
    state: z.enum([
        'reported',
        'assigned',
        'investigation_in_progress',
        'awaiting_evidence',
        'ready_for_review',
        'contained',
        'resolved',
    ]),
    selectedHypothesisId: safeShortStr(80).nullable(),
    supportingEvidenceIds: z.array(safeShortStr(80)).max(40),
    contradictoryEvidenceIds: z.array(safeShortStr(80)).max(40),
    deductionPassed: z.boolean(),
    deductionFeedback: safeShortStr(1000).nullable(),
    remediationPassed: z.boolean(),
    recommendedControls: z.array(safeShortStr(80)).max(20),
    timelineAnnotations: z
        .record(
            z.string().max(80),
            z.object({
                eventId: safeShortStr(80),
                note: safeShortStr(1000),
                updatedAt: safeShortStr(64),
            }),
        )
        .refine((rec) => Object.keys(rec).length <= 60, {
            message: 'Too many timeline annotations',
        }),
    report: z
        .object({
            incidentId: safeShortStr(64),
            missionId: missionEnum,
            classification: z.enum([
                'suspicious_unconfirmed',
                'confirmed_compromise',
                'policy_defect',
                'misconfiguration',
            ]),
            summary: safeShortStr(2000),
            observedFacts: safeShortStr(4000),
            attachedEvidenceIds: z.array(safeShortStr(80)).max(40),
            potentialImpact: safeShortStr(2000),
            limitations: safeShortStr(2000),
            conclusion: safeShortStr(2000),
            recommendedActions: z.array(safeShortStr(80)).max(20),
            remediationVerified: z.boolean(),
            submittedAt: safeShortStr(64),
        })
        .nullable(),
    unlockedHintLevel: z.number().int().min(0).max(10),
    submittedAt: safeShortStr(64).nullable(),
});

export const saveSnapshotSchema = z
    .object({
        version: z.union([z.literal(6), z.literal(7), z.literal(8)]),
        characterId: z.string().trim().min(1).max(64),
        employeeId: z.string().trim().min(1).max(32),
        playerName: z.string().trim().min(1).max(MAX_DISPLAY_NAME_CHARS),
        career: careerEnum,
        rank: z.string().trim().min(1).max(64),
        level: z.number().int().min(1).max(200),
        xp: z.number().int().min(0).max(1_000_000),
        xpToNext: z.number().int().min(1).max(1_000_000),
        totalXp: z.number().int().min(0).max(50_000_000),
        skillPoints: z.number().int().min(0).max(500),
        unlockedSkills: z.array(safeShortStr(80)).max(120),
        unlockedAbilities: z.array(safeShortStr(80)).max(120),
        credits: z.number().int().min(0).max(10_000_000),
        reputation: z.object({
            acmeReputation: z.number().int().min(-10_000).max(100_000),
            mentorTrust: z.number().int().min(-10_000).max(100_000),
            colleagueTrust: z.number().int().min(-10_000).max(100_000),
            npcRelationships: z
                .record(z.string().max(64), z.number().int().min(-10_000).max(100_000))
                .refine((r) => Object.keys(r).length <= 60, { message: 'Too many NPCs' }),
        }),
        currentMap: mapEnum,
        playerPosition: z.object({
            x: z
                .number()
                .finite()
                .min(0)
                .max(64 * 16),
            y: z
                .number()
                .finite()
                .min(0)
                .max(40 * 16),
            facing: directionEnum,
        }),
        discoveredLocations: z.array(mapEnum).max(20),
        questStates: z
            .record(z.string().max(80), questStateEnum)
            .refine((r) => Object.keys(r).length <= 150, { message: 'Too many quest entries' }),
        trackedQuestId: safeShortStr(80),
        completedObjectives: z.array(safeShortStr(80)).max(300),
        completedMissions: z.array(safeShortStr(64)).max(100),
        collectedItems: z.array(itemIdSchema).max(200),
        inventory: z
            .array(
                z.object({
                    itemId: itemIdSchema,
                    quantity: z.number().int().min(1).max(999),
                    acquiredAt: safeShortStr(64),
                }),
            )
            .max(200),
        collectedEvidence: z
            .array(
                z.object({
                    evidenceId: safeShortStr(80),
                    discoveredAt: safeShortStr(64),
                }),
            )
            .max(200),
        evidenceConnections: z
            .array(
                z.object({
                    id: safeShortStr(80),
                    fromEvidenceId: safeShortStr(80),
                    toEvidenceId: safeShortStr(80),
                    hypothesisNote: safeShortStr(500),
                    createdAt: safeShortStr(64),
                }),
            )
            .max(200),
        investigationNotes: z
            .array(
                z.object({
                    id: safeShortStr(80),
                    caseId: safeShortStr(80),
                    title: safeShortStr(160),
                    body: safeShortStr(2000),
                    createdAt: safeShortStr(64),
                }),
            )
            .max(200),
        rewardTransactions: z
            .array(
                z.object({
                    txId: safeShortStr(120),
                    source: safeShortStr(160),
                    grantedAt: safeShortStr(64),
                    summary: safeShortStr(256),
                }),
            )
            .max(500),
        storyProgress: storyFlagsSchema,
        readMessageIds: z.array(safeShortStr(80)).max(200),
        repliedMessageIds: z.array(safeShortStr(80)).max(200),
        knownNpcIds: z.array(safeShortStr(64)).max(100),
        collectedObservations: z.array(safeShortStr(80)).max(200),
        unlockedMissions: z.array(missionEnum).max(20),
        selectedChoices: z.array(safeShortStr(120)).max(300),
        virtualFileEdits: z
            .record(z.string().max(256), z.string().max(MAX_CODE_CHARS))
            .refine((r) => Object.keys(r).length <= 80, { message: 'Too many virtual file edits' }),
        discoveredVirtualFiles: z.array(safeShortStr(256)).max(200),
        terminalHistoryByWorkstation: z
            .record(z.string().max(64), z.array(safeShortStr(256)).max(120))
            .refine((r) => Object.keys(r).length <= 15, { message: 'Too many terminal histories' }),
        workstationNotes: z
            .record(z.string().max(64), safeShortStr(4000))
            .refine((r) => Object.keys(r).length <= 20, { message: 'Too many workstation notes' }),
        notifications: z
            .array(
                z.object({
                    id: safeShortStr(80),
                    dedupeKey: safeShortStr(120),
                    category: z.enum(['message', 'assignment', 'system', 'security']),
                    title: safeShortStr(160),
                    body: safeShortStr(512),
                    createdAt: safeShortStr(64),
                    read: z.boolean(),
                    actionAppId: safeShortStr(40).optional(),
                }),
            )
            .max(100),
        activeWorkstationId: z
            .enum(['ws_apartment_pc', 'ws_engineering_b2', 'ws_security_a2'])
            .nullable(),
        lastOpenAppsByWorkstation: z
            .record(z.string().max(40), z.array(safeShortStr(40)).max(16))
            .refine((r) => Object.keys(r).length <= 10, { message: 'Too many open app records' }),
        pythonExercises: z
            .record(z.string().max(64), pythonExerciseRecordSchema)
            .refine((r) => Object.keys(r).length <= 25, {
                message: 'Too many Python exercise rows',
            }),
        softwareTools: z
            .record(z.string().max(64), softwareToolRecordSchema)
            .refine((r) => Object.keys(r).length <= 25, { message: 'Too many software tools' }),
        submittedMissions: z.array(missionEnum).max(20),
        securityIncidents: z
            .record(z.string().max(64), securityIncidentProgressSchema)
            .refine((r) => Object.keys(r).length <= 25, {
                message: 'Too many security incident rows',
            }),
        rbacPolicyOverrides: z
            .record(
                z.string().max(64),
                z.object({
                    ruleId: safeShortStr(64),
                    enforceOwnership: z.boolean(),
                    allowedRoles: z.array(safeShortStr(64)).max(20),
                }),
            )
            .refine((r) => Object.keys(r).length <= 25, { message: 'Too many RBAC overrides' }),
        firewallRuleOverrides: z
            .record(
                z.string().max(64),
                z.object({
                    ruleId: safeShortStr(64),
                    action: z.enum(['ALLOW', 'DENY']),
                }),
            )
            .refine((r) => Object.keys(r).length <= 30, { message: 'Too many firewall overrides' }),
        detectionProgress: z
            .record(
                z.string().max(64),
                z.object({
                    exerciseId: safeShortStr(64),
                    passed: z.boolean(),
                    truePositives: z.number().int().min(0).max(500),
                    falsePositives: z.number().int().min(0).max(500),
                    falseNegatives: z.number().int().min(0).max(500),
                    lastEvaluatedAt: safeShortStr(64),
                }),
            )
            .refine((r) => Object.keys(r).length <= 25, {
                message: 'Too many detection progress rows',
            }),
        livingWorld: z.record(z.string(), z.unknown()).optional(),
        economy: z.record(z.string(), z.unknown()).optional(),
        updatedAt: safeShortStr(64),
    })
    .refine((val) => new TextEncoder().encode(JSON.stringify(val)).byteLength <= MAX_SAVE_BYTES, {
        message: `Serialized save exceeds ${MAX_SAVE_BYTES} byte limit`,
    });

export function validateSaveSnapshotStrict(
    input: unknown,
): { ok: true; data: SaveGameData } | { ok: false; error: string } {
    const parsed = saveSnapshotSchema.safeParse(input);
    if (!parsed.success) {
        const first = parsed.error.issues[0];
        return {
            ok: false,
            error: first
                ? `${first.path.join('.') || 'save'}: ${first.message}`
                : 'Invalid save payload',
        };
    }
    return { ok: true, data: parsed.data as SaveGameData };
}

export const createCharacterInputSchema = z.object({
    displayName: z
        .string()
        .trim()
        .min(1, 'Display name is required')
        .max(
            MAX_DISPLAY_NAME_CHARS,
            `Display name must be <= ${MAX_DISPLAY_NAME_CHARS} characters`,
        ),
    career: careerEnum,
    appearance: appearanceEnum.optional(),
});

export const updateCharacterInputSchema = z.object({
    displayName: z
        .string()
        .trim()
        .min(1, 'Display name is required')
        .max(MAX_DISPLAY_NAME_CHARS, `Display name must be <= ${MAX_DISPLAY_NAME_CHARS} characters`)
        .optional(),
    appearance: appearanceEnum.optional(),
});

export const saveUpdateInputSchema = z.object({
    slot: z.enum(['primary']).default('primary'),
    expectedRevision: z.number().int().min(0).max(1_000_000_000),
    snapshot: saveSnapshotSchema,
});

export const guestImportInputSchema = z.object({
    slot: z.enum(['primary']).default('primary'),
    overrideDisplayName: z.string().trim().min(1).max(MAX_DISPLAY_NAME_CHARS).optional(),
    rawSave: z.unknown(),
});

export const gameSettingsInputSchema: z.ZodType<GameSettings> = z.object({
    sfxEnabled: z.boolean(),
    sfxVolume: z.number().finite().min(0).max(1),
    musicVolume: z.number().finite().min(0).max(1),
    ambienceEnabled: z.boolean(),
    voiceNarrationEnabled: z.boolean().optional(),
    voiceVolume: z.number().finite().min(0).max(1).optional(),
    voiceRate: z.number().finite().min(0.7).max(1.5).optional(),
    preferredVoiceUri: z.string().max(160).optional(),
    livingWorldPreset: z.enum(['economy', 'balanced', 'immersive']).optional(),
    aiInferenceEnabled: z.boolean().optional(),
    simulationSpeed: z.union([z.literal(0.5), z.literal(1), z.literal(2)]).optional(),
    backgroundDecisionBudget: z.number().int().min(0).max(2).optional(),
    lowResourceMode: z.boolean().optional(),
    textSpeed: z.enum(['normal', 'fast']),
    typewriterEnabled: z.boolean(),
    reducedMotion: z.boolean(),
    scalingMode: z.enum(['integer', 'fit']),
    editorFontSize: z.number().int().min(10).max(22),
    terminalFontSize: z.number().int().min(10).max(20),
    interfaceScale: z.enum(['compact', 'standard', 'large']),
    theme: z.enum(['trace_midnight', 'trace_slate']),
    notificationsEnabled: z.boolean(),
    metricsEnabled: z.boolean().optional(),
});
