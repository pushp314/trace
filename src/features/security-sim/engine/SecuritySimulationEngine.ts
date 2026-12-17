import type { SecurityAuthEvent } from '@/features/trace-os/types/traceOs';
import type {
    AccessControlRegressionResult,
    AccessControlTestCase,
    DetectionEvaluationResult,
    DetectionExerciseSpec,
    DetectionRuleConfig,
    NetworkFirewallRule,
    NetworkSimulationCheckResult,
    NetworkTopologyNode,
    RbacPolicyRule,
    SecurityEventFilterCriteria,
    TimelineEntry,
} from '../types/securitySim';

const SEVERITY_WEIGHT: Record<'info' | 'low' | 'medium' | 'high', number> = {
    info: 0,
    low: 1,
    medium: 2,
    high: 3,
};

export class SecuritySimulationEngine {
    static filterSecurityEvents(
        events: SecurityAuthEvent[],
        criteria: SecurityEventFilterCriteria,
    ): SecurityAuthEvent[] {
        const search = criteria.searchQuery?.trim().toLowerCase() ?? '';
        return events.filter((evt) => {
            if (criteria.incidentId && evt.incidentId !== criteria.incidentId) {
                return false;
            }
            if (
                criteria.category &&
                criteria.category !== 'all' &&
                (evt.category ?? 'auth') !== criteria.category
            ) {
                return false;
            }
            if (
                criteria.eventType &&
                criteria.eventType !== 'all' &&
                evt.eventType !== criteria.eventType
            ) {
                return false;
            }
            if (criteria.actor && criteria.actor !== 'all' && evt.user !== criteria.actor) {
                return false;
            }
            if (
                criteria.deviceId &&
                criteria.deviceId !== 'all' &&
                evt.device !== criteria.deviceId
            ) {
                return false;
            }
            if (
                criteria.sourceIp &&
                criteria.sourceIp !== 'all' &&
                evt.sourceIp !== criteria.sourceIp
            ) {
                return false;
            }
            if (
                criteria.severity &&
                criteria.severity !== 'all' &&
                evt.severity !== criteria.severity
            ) {
                return false;
            }
            if (criteria.fromTimestamp && evt.timestamp < criteria.fromTimestamp) {
                return false;
            }
            if (criteria.toTimestamp && evt.timestamp > criteria.toTimestamp) {
                return false;
            }
            if (search) {
                const hay =
                    `${evt.user} ${evt.eventType} ${evt.device} ${evt.sourceIp} ${evt.summary} ${evt.details ?? ''}`.toLowerCase();
                if (!hay.includes(search)) return false;
            }
            return true;
        });
    }

    static buildChronologicalTimeline(
        events: SecurityAuthEvent[],
        categoryFilter: string = 'all',
    ): TimelineEntry[] {
        const filtered =
            categoryFilter === 'all'
                ? events
                : events.filter((e) => (e.category ?? 'auth') === categoryFilter);

        const sorted = [...filtered].sort((a, b) => a.timestamp.localeCompare(b.timestamp));

        return sorted.map((event) => {
            const cat = event.category ?? 'auth';
            const sourceKind =
                cat === 'historical'
                    ? 'historical'
                    : cat === 'device'
                      ? 'asset_record'
                      : event.confidence === 'reported'
                        ? 'witness_claim'
                        : 'telemetry';
            const confidenceLabel =
                event.confidence === 'corroborated'
                    ? 'Corroborated'
                    : event.confidence === 'reported'
                      ? 'Employee Claim'
                      : 'Observed Fact';
            return {
                event,
                sourceKind,
                confidenceLabel,
            };
        });
    }

    static evaluateAccessRequest(
        rules: RbacPolicyRule[],
        request: Pick<
            AccessControlTestCase,
            'actorId' | 'actorRole' | 'resourceType' | 'resourceOwnerId' | 'action'
        >,
    ): { decision: 'ALLOW' | 'DENY'; reason: string } {
        if (!request.actorId || request.actorRole === 'anonymous') {
            return {
                decision: 'DENY',
                reason: 'Unauthenticated caller rejected at API gateway.',
            };
        }

        const matchingRule = rules.find(
            (r) => r.resourceType === request.resourceType && r.action === request.action,
        );
        if (!matchingRule) {
            return {
                decision: 'DENY',
                reason: 'Default deny: no matching RBAC rule found.',
            };
        }

        if (!matchingRule.allowedRoles.includes(request.actorRole)) {
            return {
                decision: 'DENY',
                reason: `Role "${request.actorRole}" lacks permission on ${request.resourceType}.`,
            };
        }

        if (
            request.actorRole === 'customer' &&
            matchingRule.enforceOwnership &&
            request.actorId !== request.resourceOwnerId
        ) {
            return {
                decision: 'DENY',
                reason: `Ownership check blocked horizontal access (${request.actorId} != ${request.resourceOwnerId}).`,
            };
        }

        if (request.actorRole === 'customer' && !matchingRule.enforceOwnership) {
            return {
                decision: 'ALLOW',
                reason: 'WARNING: Rule permitted role="customer" without checking resource ownership!',
            };
        }

        return {
            decision: 'ALLOW',
            reason: `Authorized under ${matchingRule.ruleId}.`,
        };
    }

    static runRbacRegressionTests(
        rules: RbacPolicyRule[],
        testCases: AccessControlTestCase[],
    ): AccessControlRegressionResult {
        const results = testCases.map((tc) => {
            const outcome = SecuritySimulationEngine.evaluateAccessRequest(rules, tc);
            const passed = outcome.decision === tc.expectedDecision;
            return {
                id: tc.id,
                title: tc.title,
                passed,
                expectedDecision: tc.expectedDecision,
                actualDecision: outcome.decision,
                reason: outcome.reason,
                failureHint: tc.failureHint,
            };
        });

        const passedCount = results.filter((r) => r.passed).length;
        return {
            passedCount,
            totalCount: results.length,
            allPassed: results.length > 0 && passedCount === results.length,
            results,
        };
    }

    static evaluateDetectionRule(
        exercise: DetectionExerciseSpec,
        config: DetectionRuleConfig,
    ): DetectionEvaluationResult {
        const candidates = exercise.events.filter((ev) => {
            if (config.category !== 'all' && ev.category !== config.category) {
                return false;
            }
            if (config.eventType !== 'all' && ev.eventType !== config.eventType) {
                return false;
            }
            if (SEVERITY_WEIGHT[ev.severity] < SEVERITY_WEIGHT[config.minSeverity]) {
                return false;
            }
            return true;
        });

        // Check sliding window cluster count cleanly using deterministic minute offsets.
        const matchedIds = new Set<string>();
        for (const ev of candidates) {
            const inWindow = candidates.filter(
                (other) =>
                    other.actor === ev.actor &&
                    other.minuteOffset >= ev.minuteOffset &&
                    other.minuteOffset <= ev.minuteOffset + Math.max(1, config.windowMinutes),
            );
            if (inWindow.length >= Math.max(1, config.thresholdCount)) {
                inWindow.forEach((m) => matchedIds.add(m.id));
            }
        }

        const matchedEvents = exercise.events.filter((e) => matchedIds.has(e.id));
        const totalAttacks = exercise.events.filter((e) => e.isGroundTruthAttack).length;
        const truePositives = matchedEvents.filter((e) => e.isGroundTruthAttack).length;
        const falsePositives = matchedEvents.filter((e) => !e.isGroundTruthAttack).length;
        const falseNegatives = Math.max(0, totalAttacks - truePositives);

        const passed =
            truePositives === totalAttacks &&
            falseNegatives === 0 &&
            falsePositives <= exercise.maxAllowedFalsePositives;

        let feedback = '';
        if (passed) {
            feedback = `Rule verified cleanly: ${truePositives}/${totalAttacks} true positives detected with ${falsePositives} false positives—avoiding SOC alert fatigue.`;
        } else if (falseNegatives > 0) {
            feedback = `Missed ${falseNegatives} target anomaly events (False Negatives). Lower threshold or broaden category/severity/time window slightly.`;
        } else {
            feedback = `Caught the attack but triggered ${falsePositives} false positive alerts on normal traffic (Threshold too low). Tighten threshold or filter to reduce alert fatigue.`;
        }

        return {
            passed,
            matchedEvents,
            truePositives,
            falsePositives,
            falseNegatives,
            feedback,
        };
    }

    static evaluateNetworkSegmentation(
        nodes: NetworkTopologyNode[],
        rules: NetworkFirewallRule[],
    ): NetworkSimulationCheckResult {
        const legacyNode = nodes.find((n) => n.id === 'node_legacy_archive');
        const ruleLegacyToApp = rules.find(
            (r) => r.fromNodeId === 'node_legacy_archive' && r.toNodeId === 'node_app_api',
        );
        const ruleLegacyToDb = rules.find(
            (r) => r.fromNodeId === 'node_legacy_archive' && r.toNodeId === 'node_primary_db',
        );
        const ruleAppToDb = rules.find(
            (r) => r.fromNodeId === 'node_app_api' && r.toNodeId === 'node_primary_db',
        );
        const ruleWorkstationToApp = rules.find(
            (r) => r.fromNodeId === 'node_workstations' && r.toNodeId === 'node_app_api',
        );

        const checks = [
            {
                id: 'chk_block_legacy_db',
                label: 'Isolate ARCHIVE-MIRR-02 from Primary Database',
                passed: ruleLegacyToDb?.action === 'DENY',
                detail:
                    ruleLegacyToDb?.action === 'DENY'
                        ? 'Blocked direct legacy access into primary financial/identity DB.'
                        : `Legacy host ${legacyNode?.ipAddress ?? '10.42.99.77'} can still reach Primary Database!`,
            },
            {
                id: 'chk_block_legacy_api',
                label: 'Isolate ARCHIVE-MIRR-02 from Application API',
                passed: ruleLegacyToApp?.action === 'DENY',
                detail:
                    ruleLegacyToApp?.action === 'DENY'
                        ? 'Blocked legacy host laterally reaching App API.'
                        : 'Legacy host retains unnecessary ALLOW route to App API.',
            },
            {
                id: 'chk_keep_app_db',
                label: 'Preserve operational App Server -> Database route',
                passed: ruleAppToDb?.action === 'ALLOW',
                detail:
                    ruleAppToDb?.action === 'ALLOW'
                        ? 'Production App API remains connected to Primary Database.'
                        : 'Do not break normal production App Server -> Database traffic!',
            },
            {
                id: 'chk_keep_ws_app',
                label: 'Preserve Employee Workstations -> App API route',
                passed: ruleWorkstationToApp?.action === 'ALLOW',
                detail:
                    ruleWorkstationToApp?.action === 'ALLOW'
                        ? 'Employee portals remain operational.'
                        : 'Employees lost access to internal Application API.',
            },
        ];

        const allPassed = checks.every((c) => c.passed);
        return {
            allPassed,
            summary: allPassed
                ? 'Segmentation policy verified: ARCHIVE-MIRR-02 isolated behind trust boundary while production services stay online.'
                : 'Segmentation incomplete or over-restrictive. Review legacy deny rules vs production allow rules.',
            checks,
        };
    }
}
