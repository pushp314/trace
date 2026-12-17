import type { SecurityAuthEvent } from '@/features/trace-os/types/traceOs';
import type { MissionId, RewardBundle, SecurityIncidentState } from '@/types/game';

export interface SecurityEventFilterCriteria {
    incidentId?: string;
    fromTimestamp?: string;
    toTimestamp?: string;
    eventType?: string;
    category?: string;
    actor?: string;
    deviceId?: string;
    sourceIp?: string;
    severity?: string;
    searchQuery?: string;
}

export interface TimelineEntry {
    event: SecurityAuthEvent;
    sourceKind: 'telemetry' | 'witness_claim' | 'asset_record' | 'historical';
    confidenceLabel: 'Observed Fact' | 'Employee Claim' | 'Corroborated';
}

export interface DeductionHypothesisSpec {
    id: string;
    title: string;
    summary: string;
    isSupportedConclusion: boolean;
    classification:
        'suspicious_unconfirmed' | 'confirmed_compromise' | 'policy_defect' | 'misconfiguration';
    requiredSupportingEvidenceIds: string[];
    requiredContradictoryEvidenceIds: string[];
    mentorFeedbackWhenSelected: string;
}

export interface DeductionValidationInput {
    selectedHypothesisId: string | null;
    supportingEvidenceIds: string[];
    contradictoryEvidenceIds: string[];
    collectedEvidenceIds: string[];
    evidenceLinksCount: number;
}

export interface DeductionValidationResult {
    valid: boolean;
    status: 'corroborated' | 'incomplete' | 'unsupported' | 'unverified_claim';
    feedback: string;
    missingEvidenceIds: string[];
}

export interface SimulatedDeviceRecord {
    deviceId: string;
    hostname: string;
    ownerActor: string;
    hardwareType: string;
    subnet: string;
    trustZone: 'workstation' | 'application' | 'database' | 'monitoring' | 'dmz_legacy';
    recognizedByEmployee: boolean;
    notes: string;
}

export interface RbacPolicyRule {
    ruleId: string;
    resourceType: string;
    action: 'read' | 'write';
    allowedRoles: string[];
    enforceOwnership: boolean;
    description: string;
}

export interface AccessControlTestCase {
    id: string;
    title: string;
    description: string;
    actorId: string;
    actorRole: string;
    resourceType: string;
    resourceOwnerId: string;
    action: 'read' | 'write';
    expectedDecision: 'ALLOW' | 'DENY';
    failureHint: string;
}

export interface AccessControlRegressionResult {
    passedCount: number;
    totalCount: number;
    allPassed: boolean;
    results: Array<{
        id: string;
        title: string;
        passed: boolean;
        expectedDecision: 'ALLOW' | 'DENY';
        actualDecision: 'ALLOW' | 'DENY';
        reason: string;
        failureHint: string;
    }>;
}

export interface NetworkTopologyNode {
    id: string;
    label: string;
    ipAddress: string;
    segment: string;
    trustZone: 'workstation' | 'firewall' | 'application' | 'database' | 'monitoring' | 'legacy';
    status: 'active' | 'decommissioned_but_reachable' | 'isolated';
    x: number;
    y: number;
    openServices: string[];
    notes: string;
}

export interface NetworkFirewallRule {
    id: string;
    fromNodeId: string;
    toNodeId: string;
    portLabel: string;
    action: 'ALLOW' | 'DENY';
    purpose: string;
    isRecommendedDeny?: boolean;
}

export interface NetworkSimulationCheckResult {
    allPassed: boolean;
    summary: string;
    checks: Array<{
        id: string;
        label: string;
        passed: boolean;
        detail: string;
    }>;
}

export interface DetectionStreamEvent {
    id: string;
    timestamp: string;
    minuteOffset: number;
    category: 'auth' | 'access_control' | 'network' | 'policy';
    eventType: string;
    actor: string;
    severity: 'info' | 'low' | 'medium' | 'high';
    summary: string;
    isGroundTruthAttack: boolean;
}

export interface DetectionRuleConfig {
    category: 'all' | 'auth' | 'access_control' | 'network' | 'policy';
    eventType: string;
    minSeverity: 'info' | 'low' | 'medium' | 'high';
    thresholdCount: number;
    windowMinutes: number;
}

export interface DetectionExerciseSpec {
    id: string;
    incidentId: string;
    title: string;
    goal: string;
    hint: string;
    events: DetectionStreamEvent[];
    recommendedCategory: DetectionRuleConfig['category'];
    recommendedEventType: string;
    recommendedMinSeverity: DetectionRuleConfig['minSeverity'];
    recommendedMinThreshold: number;
    recommendedMaxThreshold: number;
    maxAllowedFalsePositives: number;
}

export interface DetectionEvaluationResult {
    passed: boolean;
    matchedEvents: DetectionStreamEvent[];
    truePositives: number;
    falsePositives: number;
    falseNegatives: number;
    feedback: string;
}

export interface FullSecurityIncidentSpec {
    id: string;
    code: string;
    title: string;
    difficulty: 'Beginner' | 'Beginner–Intermediate' | 'Intermediate';
    missionId: MissionId;
    prerequisiteMissionId?: MissionId;
    assignedBy: string;
    businessContext: string;
    initialReport: string;
    severity: 'low' | 'medium' | 'high';
    initialState: SecurityIncidentState;
    relatedNpcs: string[];
    requiredEvidenceIds: string[];
    recommendedControls: string[];
    availableControlOptions: Array<{
        id: string;
        label: string;
        proportionate: boolean;
        feedback: string;
    }>;
    hypotheses: DeductionHypothesisSpec[];
    deviceRecords: SimulatedDeviceRecord[];
    relatedFilePaths: string[];
    triageGuidance: string;
    requiresPolicyRemediation?: boolean;
    requiresNetworkSegmentation?: boolean;
    relatedKbIds: string[];
    softwareToolId: string;
    completionFeedback: string;
    storyRevealTitle: string;
    storyRevealSummary: string;
    submitObjectivesToComplete: string[];
    rewards: RewardBundle;
}
