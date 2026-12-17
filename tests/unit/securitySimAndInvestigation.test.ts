import { beforeEach, describe, expect, it } from 'vitest';
import { DETECTION_EXERCISES } from '@/content/security/detectionExercises';
import {
    SEC_002_INITIAL_RBAC_RULES,
    SEC_002_REGRESSION_TESTS,
    SEC_003_INITIAL_FIREWALL_RULES,
    SEC_003_TOPOLOGY_NODES,
    SECURITY_INCIDENT_SPECS,
    SECURITY_SIM_EVENTS,
} from '@/content/security/incidentsCatalog';
import { EVIDENCE_CATALOG } from '@/content/evidence/evidenceCatalog';
import { DeductionEngine } from '@/features/security-sim/engine/DeductionEngine';
import { IncidentManager } from '@/features/security-sim/engine/IncidentManager';
import { SecuritySimulationEngine } from '@/features/security-sim/engine/SecuritySimulationEngine';
import {
    classifyEvidenceByOrigin,
    filterEvidenceByIncident,
    getMissingRequiredEvidenceIds,
} from '@/game/systems/EvidenceEngine';
import { createInitialStoryFlags, migrateSaveData } from '@/lib/save/localSave';
import { gameEvents } from '@/lib/events/gameEvents';
import { useGameStore } from '@/stores/gameStore';

describe('TRACE-006 Security Simulation, Deduction, Evidence & Incident Engines', () => {
    beforeEach(() => {
        window.localStorage.clear();
        gameEvents.clearAll();
    });

    it('validates incident specs, evidence origins, filters, and missing evidence helpers', () => {
        expect(Object.keys(SECURITY_INCIDENT_SPECS)).toEqual([
            'inc_sec_001',
            'inc_sec_002',
            'inc_sec_003',
        ]);

        const sec001Events = SecuritySimulationEngine.filterSecurityEvents(SECURITY_SIM_EVENTS, {
            incidentId: 'inc_sec_001',
            deviceId: 'DEV-8841',
        });
        expect(sec001Events.length).toBeGreaterThanOrEqual(3);
        expect(sec001Events.every((e) => e.device === 'DEV-8841')).toBe(true);

        const timeline = SecuritySimulationEngine.buildChronologicalTimeline(
            SECURITY_SIM_EVENTS.filter((e) => e.incidentId === 'inc_sec_001'),
        );
        for (let i = 1; i < timeline.length; i++) {
            expect(timeline[i].event.timestamp >= timeline[i - 1].event.timestamp).toBe(true);
        }

        const collected = SECURITY_INCIDENT_SPECS.inc_sec_001.requiredEvidenceIds.map(
            (evidenceId) => ({
                evidenceId,
                discoveredAt: '2032-09-12T08:00:00.000Z',
            }),
        );
        expect(
            getMissingRequiredEvidenceIds(
                collected.slice(0, 2),
                SECURITY_INCIDENT_SPECS.inc_sec_001.requiredEvidenceIds,
            ),
        ).toEqual(['ev_sec001_post_login', 'ev_sec001_statement']);

        const byIncident = filterEvidenceByIncident(collected, EVIDENCE_CATALOG, 'inc_sec_001');
        expect(byIncident.length).toBe(4);

        const classified = classifyEvidenceByOrigin(collected, EVIDENCE_CATALOG);
        expect(classified.observed.some((e) => e.id === 'ev_sec001_auth_log')).toBe(true);
        expect(classified.reported.some((e) => e.id === 'ev_sec001_statement')).toBe(true);
    });

    it('rejects unverified witness-only or unsupported claims and validates corroborated SEC-001 deduction', () => {
        const spec = SECURITY_INCIDENT_SPECS.inc_sec_001;

        const witnessOnly = DeductionEngine.validateHypothesis(spec.hypotheses, {
            selectedHypothesisId: 'hyp_sec001_benign_inconclusive',
            collectedEvidenceIds: spec.requiredEvidenceIds,
            supportingEvidenceIds: ['ev_sec001_statement'],
            contradictoryEvidenceIds: [],
            evidenceLinksCount: 1,
        });
        expect(witnessOnly.valid).toBe(false);
        expect(witnessOnly.status).toBe('unverified_claim');

        const unsupported = DeductionEngine.validateHypothesis(spec.hypotheses, {
            selectedHypothesisId: 'hyp_sec001_external_compromise',
            collectedEvidenceIds: spec.requiredEvidenceIds,
            supportingEvidenceIds: ['ev_sec001_auth_log'],
            contradictoryEvidenceIds: [],
            evidenceLinksCount: 1,
        });
        expect(unsupported.valid).toBe(false);
        expect(unsupported.status).toBe('unsupported');

        const valid = DeductionEngine.validateHypothesis(spec.hypotheses, {
            selectedHypothesisId: 'hyp_sec001_benign_inconclusive',
            collectedEvidenceIds: spec.requiredEvidenceIds,
            supportingEvidenceIds: [
                'ev_sec001_auth_log',
                'ev_sec001_device',
                'ev_sec001_post_login',
            ],
            contradictoryEvidenceIds: ['ev_sec001_statement'],
            evidenceLinksCount: 4,
        });
        expect(valid.valid).toBe(true);
        expect(valid.status).toBe('corroborated');
    });

    it('evaluates SEC-002 RBAC ownership rules and passes all 4 regression tests after enabling enforceOwnership', () => {
        const before = SecuritySimulationEngine.runRbacRegressionTests(
            SEC_002_INITIAL_RBAC_RULES,
            SEC_002_REGRESSION_TESTS,
        );
        expect(before.allPassed).toBe(false);
        expect(before.results.find((r) => r.id === 'reg_other_invoice_denied')?.passed).toBe(false);

        const fixedRules = SEC_002_INITIAL_RBAC_RULES.map((rule) =>
            rule.ruleId === 'rule_customer_invoices' ? { ...rule, enforceOwnership: true } : rule,
        );
        const after = SecuritySimulationEngine.runRbacRegressionTests(
            fixedRules,
            SEC_002_REGRESSION_TESTS,
        );
        expect(after.allPassed).toBe(true);
        expect(after.passedCount).toBe(4);
    });

    it('evaluates Detection Engineering TP/FP/FN and Network Lab segmentation cleanly', () => {
        const ex = DETECTION_EXERCISES.det_sec_001_bruteforce;
        const noisy = SecuritySimulationEngine.evaluateDetectionRule(ex, {
            category: 'auth',
            eventType: 'failed_login',
            minSeverity: 'low',
            thresholdCount: 1,
            windowMinutes: 5,
        });
        expect(noisy.passed).toBe(false);
        expect(noisy.falsePositives).toBeGreaterThan(0);

        const tuned = SecuritySimulationEngine.evaluateDetectionRule(ex, {
            category: 'auth',
            eventType: 'failed_login',
            minSeverity: 'low',
            thresholdCount: 3,
            windowMinutes: 5,
        });
        expect(tuned.passed).toBe(true);
        expect(tuned.falsePositives).toBe(0);
        expect(tuned.falseNegatives).toBe(0);

        const segBefore = SecuritySimulationEngine.evaluateNetworkSegmentation(
            SEC_003_TOPOLOGY_NODES,
            SEC_003_INITIAL_FIREWALL_RULES,
        );
        expect(segBefore.allPassed).toBe(false);

        const segFixedRules = SEC_003_INITIAL_FIREWALL_RULES.map((rule) =>
            rule.id === 'fw_legacy_to_app' || rule.id === 'fw_legacy_to_db'
                ? { ...rule, action: 'DENY' as const }
                : rule,
        );
        const segAfter = SecuritySimulationEngine.evaluateNetworkSegmentation(
            SEC_003_TOPOLOGY_NODES,
            segFixedRules,
        );
        expect(segAfter.allPassed).toBe(true);
        expect(segAfter.checks.every((c) => c.passed)).toBe(true);
    });

    it('validates incident reports, awards SEC-001/SEC-002 rewards idempotently, unlocks tools, and migrates v5 saves to v6', () => {
        const store = useGameStore;
        store.getState().startNewGame('Reese', 'cybersecurity_engineer');

        // Progress to Security Dept with SEC-001 active
        store.setState({
            currentMap: 'security_dept',
            storyProgress: {
                ...store.getState().storyProgress,
                wokeUp: true,
                collectedId: true,
                readMessages: true,
                talkedToCaretaker: true,
                leftApartment: true,
                verifiedAtReception: true,
                metCareerMentor: true,
                locatedWorkstation: true,
                openedTraceOs: true,
            },
            questStates: {
                ...store.getState().questStates,
                quest_a_new_beginning: 'completed',
                sec_001: 'active',
            },
            unlockedMissions: ['sec_001'],
        });

        for (const evId of SECURITY_INCIDENT_SPECS.inc_sec_001.requiredEvidenceIds) {
            store.getState().collectEvidence(evId);
        }
        store.getState().saveTimelineAnnotation('inc_sec_001', 'evt_sec001_3', 'VPN IP internal');
        expect(
            store.getState().securityIncidents.inc_sec_001.timelineAnnotations.evt_sec001_3?.note,
        ).toBe('VPN IP internal');

        // Confirmed compromise classification must fail IncidentManager validation on SEC-001
        const badReportCheck = IncidentManager.validateIncidentReport(
            SECURITY_INCIDENT_SPECS.inc_sec_001,
            {
                classification: 'confirmed_compromise',
                summary: 'External compromise confirmed.',
                observedFacts: 'Logged at midnight from DEV-8841.',
                potentialImpact: 'Low.',
                limitations: 'Endpoint not inspected while sleeping.',
                conclusion: 'Compromised.',
                attachedEvidenceIds: ['ev_sec001_auth_log'],
                recommendedActions: ['ctrl_rate_limit'],
                remediationVerified: true,
            },
            true,
            true,
        );
        expect(badReportCheck.readyToSubmit).toBe(false);

        const dedRes = store
            .getState()
            .validateIncidentDeduction(
                'inc_sec_001',
                'hyp_sec001_benign_inconclusive',
                ['ev_sec001_auth_log', 'ev_sec001_device', 'ev_sec001_post_login'],
                ['ev_sec001_statement'],
            );
        expect(dedRes.valid).toBe(true);

        const xpBefore = store.getState().totalXp;
        const submit1 = store.getState().submitSecurityIncidentReport('inc_sec_001', {
            classification: 'suspicious_unconfirmed',
            summary: 'Midnight MFA login from managed laptop DEV-8841 with zero export.',
            observedFacts: 'DEV-8841 refreshed backup token over Finance VPN and timed out.',
            potentialImpact: 'No data loss; dormant MIRROR-WATCH 2029 tag observed.',
            limitations: 'Physical workstation presence unverified while sleeping.',
            conclusion: 'Suspicious off-hours activity; compromise not established.',
            attachedEvidenceIds: SECURITY_INCIDENT_SPECS.inc_sec_001.requiredEvidenceIds,
            recommendedActions: ['ctrl_rate_limit', 'ctrl_mfa_review'],
            remediationVerified: true,
        });
        expect(submit1.submitted).toBe(true);
        expect(store.getState().totalXp).toBe(xpBefore + 150);
        expect(store.getState().softwareTools.tool_timeline_builder?.name).toBe(
            'Incident Timeline Builder',
        );
        expect(store.getState().collectedItems).toContain('tool_timeline_builder');
        expect(store.getState().unlockedMissions).toContain('sec_002');
        expect(
            store
                .getState()
                .collectedEvidence.some((e) => e.evidenceId === 'ev_mirror_watch_record'),
        ).toBe(true);

        // Resubmit SEC-001 -> must NOT double-award XP!
        const submitDuplicate = store.getState().submitSecurityIncidentReport('inc_sec_001', {
            classification: 'suspicious_unconfirmed',
            summary: 'Duplicate submit check.',
            observedFacts: 'DEV-8841 facts already submitted cleanly.',
            potentialImpact: 'No additional impact.',
            limitations: 'Endpoint telemetry gap remains.',
            conclusion: 'Suspicious off-hours activity.',
            attachedEvidenceIds: ['ev_sec001_auth_log'],
            recommendedActions: ['ctrl_rate_limit'],
            remediationVerified: true,
        });
        expect(submitDuplicate.submitted).toBe(false);
        expect(store.getState().totalXp).toBe(xpBefore + 150);

        // Test v5 -> v6 migration preserving Python tools & exercises
        const v5Save = {
            version: 5,
            characterId: 'char_v5',
            employeeId: 'ACM-0412',
            playerName: 'Sam',
            career: 'python_engineer',
            rank: 'Engineering Intern',
            level: 2,
            xp: 120,
            xpToNext: 200,
            totalXp: 220,
            skillPoints: 1,
            unlockedSkills: ['py_data_types'],
            unlockedAbilities: ['ability_report_debugger'],
            credits: 300,
            reputation: {
                acmeReputation: 25,
                mentorTrust: 20,
                colleagueTrust: 10,
                npcRelationships: {},
            },
            currentMap: 'engineering_dept',
            playerPosition: { x: 440, y: 210, facing: 'down' },
            discoveredLocations: ['apartment', 'nova_city', 'acme_reception', 'engineering_dept'],
            questStates: { quest_a_new_beginning: 'completed', py_001: 'completed' },
            trackedQuestId: 'py_002',
            completedObjectives: ['py_001_open_code_studio'],
            completedMissions: ['py_001'],
            collectedItems: ['acme_employee_id', 'tool_transaction_calculator'],
            inventory: [{ itemId: 'acme_employee_id', quantity: 1 }],
            collectedEvidence: [],
            evidenceConnections: [],
            investigationNotes: [],
            rewardTransactions: ['mission:py_001'],
            storyProgress: createInitialStoryFlags(),
            readMessageIds: ['msg_acme_onboarding'],
            repliedMessageIds: [],
            knownNpcIds: ['npc_adrian'],
            collectedObservations: [],
            unlockedMissions: ['py_001', 'py_002'],
            selectedChoices: [],
            virtualFileEdits: {},
            discoveredVirtualFiles: ['/home/intern/engineering/report.py'],
            terminalHistoryByWorkstation: {},
            workstationNotes: {},
            notifications: [],
            activeWorkstationId: null,
            lastOpenAppsByWorkstation: {},
            pythonExercises: {
                py_001_report: {
                    exerciseId: 'py_001_report',
                    missionId: 'py_001',
                    validationStatus: 'passed',
                    validatedCodeHash: 'abc123',
                    validatedSourceSnapshot: 'def calculate_total(x): return x',
                    lastTestSummary: null,
                    submittedAt: '2032-09-12T10:00:00Z',
                    unlockedHintLevel: 1,
                },
            },
            softwareTools: {
                tool_transaction_calculator: {
                    toolId: 'tool_transaction_calculator',
                    itemId: 'tool_transaction_calculator',
                    name: 'Transaction Calculator',
                    description: 'Validates numeric reports.',
                    sourceMissionId: 'py_001',
                    version: '1.0.0',
                    capabilityId: 'tool_transaction_calculator',
                    inputSchema: 'str',
                    outputSchema: 'float',
                    entryFunctionName: 'calculate_revenue',
                    sourceSnapshot: 'def calculate_revenue(): return 1.0',
                    validationStatus: 'validated',
                    unlockedAt: '2032-09-12T10:00:00Z',
                },
            },
            submittedMissions: ['py_001'],
            updatedAt: '2032-09-12T10:00:00Z',
        };
        const migrated = migrateSaveData(v5Save);
        expect(migrated?.version).toBe(6);
        expect(migrated?.pythonExercises?.py_001_report?.validationStatus).toBe('passed');
        expect(migrated?.softwareTools?.tool_transaction_calculator?.toolId).toBe(
            'tool_transaction_calculator',
        );
        expect(migrated?.questStates?.sec_002).toBe('locked');
        expect(migrated?.questStates?.sec_003).toBe('locked');
        expect(migrated?.securityIncidents).toEqual({});
        expect(migrated?.rbacPolicyOverrides).toEqual({});
        expect(migrated?.firewallRuleOverrides).toEqual({});
    });
});
