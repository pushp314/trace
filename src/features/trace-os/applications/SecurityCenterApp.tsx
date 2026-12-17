'use client';

import { useMemo, useState } from 'react';
import {
    AlertCircle,
    BookOpen,
    CheckCircle2,
    Clock,
    FileSearch,
    FlaskConical,
    GitBranch,
    HelpCircle,
    Lock,
    Network,
    NotebookPen,
    Send,
    Server,
    ShieldAlert,
    ShieldCheck,
    Sparkles,
    Wrench,
} from 'lucide-react';
import { EVIDENCE_CATALOG } from '@/content/evidence/evidenceCatalog';
import { DETECTION_EXERCISES } from '@/content/security/detectionExercises';
import {
    SEC_002_INITIAL_RBAC_RULES,
    SECURITY_INCIDENT_SPECS,
    SECURITY_SIM_EVENTS,
} from '@/content/security/incidentsCatalog';
import { SECURITY_HINTS_BY_MISSION } from '@/content/security/securityHints';
import { IncidentManager } from '@/features/security-sim/engine/IncidentManager';
import { SecuritySimulationEngine } from '@/features/security-sim/engine/SecuritySimulationEngine';
import type {
    AccessControlRegressionResult,
    DetectionEvaluationResult,
    DetectionRuleConfig,
} from '@/features/security-sim/types/securitySim';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import type { SecurityAuthEvent } from '@/features/trace-os/types/traceOs';
import { useGameStore } from '@/stores/gameStore';
import type { IncidentReportRecord } from '@/types/game';

const EVENT_TYPE_LABELS: Record<string, string> = {
    failed_login: 'Failed Login',
    successful_login: 'Successful Login',
    recognized_device: 'Recognized Device',
    session_terminated: 'Session Terminated',
    access_allowed: 'Access Allowed',
    access_denied: 'Access Denied',
    policy_override: 'Policy Override',
    config_anomaly: 'Config Anomaly',
};

const SEVERITY_BADGES: Record<SecurityAuthEvent['severity'], string> = {
    info: 'border-teal/50 bg-teal/10 text-teal',
    low: 'border-sand/50 bg-slate text-sand',
    medium: 'border-amber/70 bg-amber/15 text-amber',
    high: 'border-red-400/70 bg-red-950/35 text-red-200',
};

type SecCenterTab = 'logs' | 'timeline' | 'deduction' | 'remediation' | 'report';

export function SecurityCenterApp() {
    const collectedEvidence = useGameStore((s) => s.collectedEvidence);
    const workstationNotes = useGameStore((s) => s.workstationNotes);
    const securityIncidents = useGameStore((s) => s.securityIncidents);
    const rbacPolicyOverrides = useGameStore((s) => s.rbacPolicyOverrides);
    const submittedMissions = useGameStore((s) => s.submittedMissions);
    const questStates = useGameStore((s) => s.questStates);

    const collectEvidence = useGameStore((s) => s.collectEvidence);
    const saveWorkstationNote = useGameStore((s) => s.saveWorkstationNote);
    const saveTimelineAnnotation = useGameStore((s) => s.saveTimelineAnnotation);
    const validateIncidentDeduction = useGameStore((s) => s.validateIncidentDeduction);
    const updateRbacPolicyRule = useGameStore((s) => s.updateRbacPolicyRule);
    const verifySec002RegressionTests = useGameStore((s) => s.verifySec002RegressionTests);
    const recordDetectionExerciseResult = useGameStore((s) => s.recordDetectionExerciseResult);
    const unlockSecurityHint = useGameStore((s) => s.unlockSecurityHint);
    const submitSecurityIncidentReport = useGameStore((s) => s.submitSecurityIncidentReport);
    const openApp = useTraceOsStore((s) => s.openApp);

    const incidentSpecs = Object.values(SECURITY_INCIDENT_SPECS);
    const [selectedIncidentId, setSelectedIncidentId] = useState('inc_sec_001');
    const [activeTab, setActiveTab] = useState<SecCenterTab>('logs');

    // Filter state for Logs view (retaining TRACE-004 aria-labels & filters + extending with new criteria)
    const [eventFilter, setEventFilter] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [userFilter, setUserFilter] = useState('all');
    const [deviceFilter, setDeviceFilter] = useState('all');
    const [severityFilter, setSeverityFilter] = useState('all');
    const [fromTime, setFromTime] = useState('');
    const [toTime, setToTime] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
    const [selectedEventId, setSelectedEventId] = useState(SECURITY_SIM_EVENTS[0].id);

    // Analyst Notes
    const [noteDraft, setNoteDraft] = useState(
        workstationNotes.inc_sec_001 ??
            'T. Bennett device DEV-8841 matches internal Finance subnet 10.42.8.19 during scheduled backup refresh.',
    );

    // Timeline Annotations
    const [timelineCategoryFilter, setTimelineCategoryFilter] = useState('all');
    const [annotationDrafts, setAnnotationDrafts] = useState<Record<string, string>>({});

    // Deduction Board local selection
    const [selectedHypByInc, setSelectedHypByInc] = useState<Record<string, string>>({});
    const [supportSelectionByInc, setSupportSelectionByInc] = useState<Record<string, string[]>>(
        {},
    );
    const [contraSelectionByInc, setContraSelectionByInc] = useState<Record<string, string[]>>({});

    // Policy & Detection Lab states
    const [regressionResult, setRegressionResult] = useState<AccessControlRegressionResult | null>(
        null,
    );
    const [selectedDetectionId, setSelectedDetectionId] = useState('det_sec_001_bruteforce');
    const [detConfig, setDetConfig] = useState<DetectionRuleConfig>({
        category: 'auth',
        eventType: 'failed_login',
        minSeverity: 'low',
        thresholdCount: 1,
        windowMinutes: 5,
    });
    const [detResult, setDetResult] = useState<DetectionEvaluationResult | null>(null);

    // Incident Report draft states per incident
    const [reportClass, setReportClass] =
        useState<IncidentReportRecord['classification']>('suspicious_unconfirmed');
    const [reportSummary, setReportSummary] = useState('');
    const [reportFacts, setReportFacts] = useState('');
    const [reportImpact, setReportImpact] = useState('');
    const [reportLimitations, setReportLimitations] = useState('');
    const [reportConclusion, setReportConclusion] = useState('');
    const [selectedControls, setSelectedControls] = useState<string[]>([]);
    const [attachedEvIds, setAttachedEvIds] = useState<string[]>([]);
    const [submissionOutcome, setSubmissionOutcome] = useState<{
        ok: boolean;
        message: string;
        storyReveal?: string;
    } | null>(null);

    const [showMentorDrawer, setShowMentorDrawer] = useState(false);

    const activeSpec =
        SECURITY_INCIDENT_SPECS[selectedIncidentId] ?? SECURITY_INCIDENT_SPECS.inc_sec_001;

    const isIncidentUnlocked = (specId: string) => {
        const spec = SECURITY_INCIDENT_SPECS[specId];
        if (!spec?.prerequisiteMissionId) return true;
        return (
            submittedMissions.includes(spec.prerequisiteMissionId) ||
            questStates[spec.missionId] === 'active' ||
            questStates[spec.missionId] === 'completed'
        );
    };

    const incidentProgress = securityIncidents[activeSpec.id];
    const collectedIds = useMemo(
        () => new Set(collectedEvidence.map((e) => e.evidenceId)),
        [collectedEvidence],
    );

    const derivedState = IncidentManager.deriveIncidentState({
        hasOpenedIncident: true,
        collectedEvidenceCount: activeSpec.requiredEvidenceIds.filter((id) => collectedIds.has(id))
            .length,
        requiredEvidenceCount: activeSpec.requiredEvidenceIds.length,
        deductionPassed: Boolean(incidentProgress?.deductionPassed),
        remediationPassed: Boolean(incidentProgress?.remediationPassed),
        needsRemediation: Boolean(
            activeSpec.requiresPolicyRemediation || activeSpec.requiresNetworkSegmentation,
        ),
        submittedAt: incidentProgress?.submittedAt ?? null,
    });

    const incidentEvents = useMemo(
        () => SECURITY_SIM_EVENTS.filter((e) => e.incidentId === activeSpec.id),
        [activeSpec.id],
    );

    const filteredEvents = useMemo(() => {
        const matched = SecuritySimulationEngine.filterSecurityEvents(incidentEvents, {
            incidentId: activeSpec.id,
            category: categoryFilter,
            eventType: eventFilter,
            actor: userFilter,
            deviceId: deviceFilter,
            severity: severityFilter,
            fromTimestamp: fromTime || undefined,
            toTimestamp: toTime || undefined,
            searchQuery,
        });
        return [...matched].sort((a, b) =>
            sortOrder === 'asc'
                ? a.timestamp.localeCompare(b.timestamp)
                : b.timestamp.localeCompare(a.timestamp),
        );
    }, [
        incidentEvents,
        activeSpec.id,
        categoryFilter,
        eventFilter,
        userFilter,
        deviceFilter,
        severityFilter,
        fromTime,
        toTime,
        searchQuery,
        sortOrder,
    ]);

    const selectedEvent =
        filteredEvents.find((e) => e.id === selectedEventId) ?? filteredEvents[0] ?? null;

    const timelineEntries = useMemo(
        () =>
            SecuritySimulationEngine.buildChronologicalTimeline(
                incidentEvents,
                timelineCategoryFilter,
            ),
        [incidentEvents, timelineCategoryFilter],
    );

    const effectiveRbacRules = useMemo(
        () =>
            SEC_002_INITIAL_RBAC_RULES.map((r) => {
                const ov = rbacPolicyOverrides[r.ruleId];
                return ov
                    ? {
                          ...r,
                          enforceOwnership: ov.enforceOwnership,
                          allowedRoles: ov.allowedRoles,
                      }
                    : r;
            }),
        [rbacPolicyOverrides],
    );

    const actorsInCase = Array.from(new Set(incidentEvents.map((e) => e.user)));
    const devicesInCase = Array.from(new Set(incidentEvents.map((e) => e.device)));

    const handleSelectIncident = (incId: string) => {
        if (!isIncidentUnlocked(incId)) return;
        setSelectedIncidentId(incId);
        setEventFilter('all');
        setCategoryFilter('all');
        setUserFilter('all');
        setDeviceFilter('all');
        setSeverityFilter('all');
        setSearchQuery('');
        setSubmissionOutcome(null);
        setNoteDraft(workstationNotes[incId] ?? '');
        const spec = SECURITY_INCIDENT_SPECS[incId];
        if (spec?.id === 'inc_sec_002') {
            setReportClass('policy_defect');
        } else if (spec?.id === 'inc_sec_003') {
            setReportClass('misconfiguration');
        } else {
            setReportClass('suspicious_unconfirmed');
        }
    };

    const currentHypothesisId =
        selectedHypByInc[activeSpec.id] ?? incidentProgress?.selectedHypothesisId ?? '';
    const currentSupporting =
        supportSelectionByInc[activeSpec.id] ?? incidentProgress?.supportingEvidenceIds ?? [];
    const currentContradictory =
        contraSelectionByInc[activeSpec.id] ?? incidentProgress?.contradictoryEvidenceIds ?? [];

    const toggleEvidencePill = (bucket: 'supporting' | 'contradictory', evId: string) => {
        if (bucket === 'supporting') {
            const next = currentSupporting.includes(evId)
                ? currentSupporting.filter((x) => x !== evId)
                : [...currentSupporting, evId];
            setSupportSelectionByInc({
                ...supportSelectionByInc,
                [activeSpec.id]: next,
            });
        } else {
            const next = currentContradictory.includes(evId)
                ? currentContradictory.filter((x) => x !== evId)
                : [...currentContradictory, evId];
            setContraSelectionByInc({
                ...contraSelectionByInc,
                [activeSpec.id]: next,
            });
        }
    };

    const caseEvidenceItems = activeSpec.requiredEvidenceIds
        .map((id) => EVIDENCE_CATALOG[id])
        .filter(Boolean);

    const handlePinAllCaseTelemetry = () => {
        for (const evId of activeSpec.requiredEvidenceIds) {
            collectEvidence(evId);
        }
    };

    const handleValidateDeduction = () => {
        validateIncidentDeduction(
            activeSpec.id,
            currentHypothesisId || null,
            currentSupporting,
            currentContradictory,
        );
    };

    const handlePopulateReportDraft = () => {
        if (activeSpec.id === 'inc_sec_001') {
            setReportClass('suspicious_unconfirmed');
            setReportSummary(
                'Midnight MFA-verified login occurred from registered corporate laptop DEV-8841 on Finance VPN 10.42.8.19 with zero data export.',
            );
            setReportFacts(
                'Expired token at 00:12:04Z followed by DEV-8841 MFA login (00:12:31Z), scheduled backup agent refresh, passive MIRROR-WATCH 2029-04-17 tag, and clean timeout.',
            );
            setReportImpact(
                'Low immediate impact; backup agent ran normally, though dormant MIRROR-WATCH monitoring tag requires follow-up.',
            );
            setReportLimitations(
                'Physical host inspection was not performed while employee slept; account compromise cannot be proven or ruled out purely from network auth telemetry.',
            );
            setReportConclusion(
                'Suspicious off-hours activity observed; confirmed external compromise is NOT established.',
            );
            setSelectedControls(['ctrl_rate_limit', 'ctrl_mfa_review', 'ctrl_monitoring_alert']);
            setAttachedEvIds(activeSpec.requiredEvidenceIds.filter((id) => collectedIds.has(id)));
        } else if (activeSpec.id === 'inc_sec_002') {
            setReportClass('policy_defect');
            setReportSummary(
                'Customer C-1042 accessed C-1089 invoices due to missing enforceOwnership check on rule_customer_invoices.',
            );
            setReportFacts(
                'access-decisions.log shows HTTP 200 ALLOW for cross-tenant owner C-1089 while unauthenticated callers were properly denied 401.',
            );
            setReportImpact(
                'High privacy exposure of customer billing metadata across authenticated tenants.',
            );
            setReportLimitations(
                'Verified across simulated API gateway regression harness; full historical access audit outside sample log pending.',
            );
            setReportConclusion(
                'Enabled enforceOwnership=true in RBAC policy and verified 4/4 regression test cases pass.',
            );
            setSelectedControls(['ctrl_ownership_enforcement', 'ctrl_regression_ci']);
            setAttachedEvIds(activeSpec.requiredEvidenceIds.filter((id) => collectedIds.has(id)));
        } else {
            setReportClass('misconfiguration');
            setReportSummary(
                'Legacy host ARCHIVE-MIRR-02 (10.42.99.77) retained active firewall ALLOW paths into App API and Primary DB.',
            );
            setReportFacts(
                'Firewall rules permitted lateral traffic from decommissioned Building-B host despite 2029 archival notices.',
            );
            setReportImpact(
                'Potential lateral exposure across application and database trust boundaries.',
            );
            setReportLimitations(
                'Inspection restricted to fictional infrastructure topology and firewall configuration snapshot.',
            );
            setReportConclusion(
                'Applied DENY segmentation rules isolating ARCHIVE-MIRR-02 while preserving production routes.',
            );
            setSelectedControls(['ctrl_segment_legacy', 'ctrl_asset_decommission']);
            setAttachedEvIds(activeSpec.requiredEvidenceIds.filter((id) => collectedIds.has(id)));
        }
    };

    const handleSubmitReport = () => {
        const res = submitSecurityIncidentReport(activeSpec.id, {
            classification: reportClass,
            summary: reportSummary,
            observedFacts: reportFacts,
            attachedEvidenceIds: attachedEvIds,
            potentialImpact: reportImpact || 'Scoped to synthetic case assets.',
            limitations: reportLimitations,
            conclusion: reportConclusion || reportSummary,
            recommendedActions: selectedControls,
            remediationVerified:
                Boolean(incidentProgress?.remediationPassed) ||
                !activeSpec.requiresPolicyRemediation,
        });
        if (res.submitted) {
            setSubmissionOutcome({
                ok: true,
                message: `${activeSpec.completionFeedback} (${res.rewardsSummary})`,
                storyReveal: activeSpec.storyRevealSummary,
            });
        } else {
            setSubmissionOutcome({
                ok: false,
                message: res.reason ?? 'Report validation failed.',
            });
        }
    };

    const activeHints = SECURITY_HINTS_BY_MISSION[activeSpec.missionId] ?? [];
    const hintLevel = incidentProgress?.unlockedHintLevel ?? 0;

    return (
        <div
            data-testid="trace-os-security-center"
            className="flex h-full min-h-0 flex-col bg-midnight/85 text-cream"
        >
            {/* Top Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber/40 bg-amber/10 px-3 py-1.5 font-mono text-[10px] text-amber">
                <span className="flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    SIMULATED TELEMETRY ENVIRONMENT — Deterministic SOC workbench (State:{' '}
                    <strong className="uppercase text-teal">
                        {derivedState.replace(/_/g, ' ')}
                    </strong>
                    )
                </span>
                <div className="flex flex-wrap gap-1.5">
                    <button
                        type="button"
                        data-testid="sec-pin-all-evidence-btn"
                        onClick={handlePinAllCaseTelemetry}
                        className="border border-teal bg-midnight px-2 py-0.5 text-teal transition hover:border-amber hover:text-amber"
                    >
                        Collect Case Telemetry (
                        {activeSpec.requiredEvidenceIds.filter((id) => collectedIds.has(id)).length}
                        /{activeSpec.requiredEvidenceIds.length})
                    </button>
                    <button
                        type="button"
                        data-testid="sec-mentor-toggle-btn"
                        onClick={() => setShowMentorDrawer((s) => !s)}
                        className="flex items-center gap-1 border border-amber bg-midnight px-2 py-0.5 text-amber hover:bg-amber hover:text-midnight"
                    >
                        <HelpCircle className="h-3 w-3" />
                        Elena Mentor ({hintLevel}/{activeHints.length})
                    </button>
                </div>
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[235px_1fr]">
                {/* Left Rail: Incidents + Devices + Notes */}
                <div className="flex min-h-0 flex-col overflow-y-auto border-b border-cream/15 bg-midnight/95 p-3 lg:border-r lg:border-b-0">
                    <div className="mb-2 font-pixel text-[9px] text-amber">INCIDENT QUEUE</div>
                    <div className="space-y-1.5">
                        {incidentSpecs.map((spec) => {
                            const unlocked = isIncidentUnlocked(spec.id);
                            const done = submittedMissions.includes(spec.missionId);
                            const selected = spec.id === activeSpec.id;
                            return (
                                <button
                                    key={spec.id}
                                    type="button"
                                    data-testid={`sec-incident-${spec.id}`}
                                    disabled={!unlocked}
                                    onClick={() => handleSelectIncident(spec.id)}
                                    className={`w-full border p-2 text-left transition ${
                                        !unlocked
                                            ? 'cursor-not-allowed border-cream/10 bg-midnight/40 text-sand/45'
                                            : selected
                                              ? 'border-amber bg-slate text-cream'
                                              : 'border-cream/15 bg-midnight/70 text-cream/85 hover:border-teal'
                                    }`}
                                >
                                    <div className="flex items-center justify-between font-mono text-[10px]">
                                        <span className="text-teal">{spec.code}</span>
                                        {!unlocked ? (
                                            <Lock className="h-3 w-3" />
                                        ) : done ? (
                                            <span className="text-grass">RESOLVED</span>
                                        ) : (
                                            <span className="uppercase text-amber">
                                                {spec.severity}
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-0.5 text-xs font-semibold">{spec.title}</div>
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-3 border border-teal/35 bg-teal/10 p-2 text-[11px] text-sand">
                        <strong className="text-teal">Elena’s Doctrine:</strong>{' '}
                        {activeSpec.triageGuidance}
                    </div>

                    {/* Device Records Snapshot */}
                    <div className="mt-3 border border-cream/15 bg-slate/45 p-2 text-[10px]">
                        <div className="mb-1 flex items-center gap-1 font-pixel text-[8px] text-amber">
                            <Server className="h-3 w-3" />
                            ASSET / DEVICE RECORDS
                        </div>
                        {activeSpec.deviceRecords.map((dev) => (
                            <div key={dev.deviceId} className="font-mono text-sand">
                                <div className="text-cream">
                                    {dev.deviceId} ({dev.ownerActor})
                                </div>
                                <div>{dev.subnet}</div>
                                <div className="text-[9px] text-sand/80">{dev.notes}</div>
                            </div>
                        ))}
                    </div>

                    {/* Analyst Notes */}
                    <div className="mt-3 border-t border-cream/15 pt-2.5">
                        <div className="mb-1 flex items-center gap-1 font-pixel text-[8px] text-teal">
                            <NotebookPen className="h-3 w-3" />
                            ANALYST NOTES
                        </div>
                        <textarea
                            rows={3}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            className="w-full border border-cream/20 bg-slate p-1.5 font-mono text-[11px] text-cream focus:border-teal focus:outline-none"
                        />
                        <button
                            type="button"
                            onClick={() => saveWorkstationNote(activeSpec.id, noteDraft)}
                            className="mt-1 w-full border border-teal bg-teal/20 py-1 font-mono text-[10px] text-teal hover:bg-teal hover:text-midnight"
                        >
                            Save Analyst Note
                        </button>
                    </div>
                </div>

                {/* Main Multi-Tab Investigation Area */}
                <div className="flex min-h-0 flex-col">
                    {/* Investigation Sub-Tabs */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/15 bg-slate/70 px-3 py-1.5">
                        <div className="flex flex-wrap gap-1 font-mono text-[11px]">
                            {(
                                [
                                    { id: 'logs', label: 'Triage & Logs', icon: FileSearch },
                                    { id: 'timeline', label: 'Timeline', icon: Clock },
                                    { id: 'deduction', label: 'Deduction Board', icon: GitBranch },
                                    {
                                        id: 'remediation',
                                        label: 'Policy & Detection',
                                        icon: FlaskConical,
                                    },
                                    { id: 'report', label: 'Incident Report', icon: Send },
                                ] as const
                            ).map((tab) => {
                                const Icon = tab.icon;
                                const active = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        data-testid={`sec-tab-${tab.id}`}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`flex items-center gap-1 border px-2 py-1 transition ${
                                            active
                                                ? 'border-teal bg-midnight text-teal'
                                                : 'border-cream/15 bg-midnight/40 text-sand hover:border-teal/50'
                                        }`}
                                    >
                                        <Icon className="h-3 w-3" />
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center gap-1.5 font-mono text-[10px]">
                            <button
                                type="button"
                                onClick={() =>
                                    openApp('knowledge_base', {
                                        articleId:
                                            activeSpec.relatedKbIds[0] ?? 'kb_sec_classification',
                                    })
                                }
                                className="flex items-center gap-1 border border-cream/25 bg-midnight px-2 py-0.5 text-sand hover:border-teal hover:text-teal"
                            >
                                <BookOpen className="h-3 w-3" />
                                KB
                            </button>
                            <button
                                type="button"
                                onClick={() => openApp('evidence')}
                                className="border border-amber/50 bg-midnight px-2 py-0.5 text-amber hover:bg-amber hover:text-midnight"
                            >
                                Evidence Board
                            </button>
                        </div>
                    </div>

                    {/* Collapsible Elena Ward Mentor Guidance Drawer */}
                    {showMentorDrawer && (
                        <div
                            data-testid="sec-mentor-drawer"
                            className="border-b border-amber/40 bg-slate/90 px-3 py-2.5 text-xs"
                        >
                            <div className="flex items-center justify-between">
                                <span className="font-pixel text-[9px] text-amber">
                                    ELENA WARD MENTORSHIP — {activeSpec.code}
                                </span>
                                {hintLevel < activeHints.length && (
                                    <button
                                        type="button"
                                        data-testid="sec-reveal-hint-btn"
                                        onClick={() =>
                                            unlockSecurityHint(activeSpec.id, hintLevel + 1)
                                        }
                                        className="border border-amber bg-amber/20 px-2 py-0.5 font-mono text-[10px] text-amber hover:bg-amber hover:text-midnight"
                                    >
                                        Reveal Hint {hintLevel + 1}
                                    </button>
                                )}
                            </div>
                            <div className="mt-2 max-h-32 space-y-1.5 overflow-y-auto">
                                {hintLevel === 0 ? (
                                    <p className="text-sand">
                                        Click Reveal Hint to step through Elena’s analytical
                                        investigation checklist.
                                    </p>
                                ) : (
                                    activeHints.slice(0, hintLevel).map((h) => (
                                        <div
                                            key={h.level}
                                            className="border border-teal/30 bg-midnight/75 p-2"
                                        >
                                            <div className="font-mono text-[10px] font-semibold text-teal">
                                                {h.title} ({h.speaker})
                                            </div>
                                            <p className="mt-0.5 text-cream">{h.explanation}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    )}

                    {/* Tab Content Body */}
                    <div className="min-h-0 flex-1 overflow-y-auto p-3.5">
                        {/* TAB 1: TRIAGE & LOGS */}
                        {activeTab === 'logs' && (
                            <div className="flex h-full min-h-0 flex-col space-y-2.5">
                                <div className="border border-cream/15 bg-slate/45 p-2.5 text-xs">
                                    <div className="font-semibold text-cream">
                                        {activeSpec.code} — {activeSpec.title}
                                    </div>
                                    <p className="mt-1 text-sand">{activeSpec.businessContext}</p>
                                    <p className="mt-1 font-mono text-[11px] text-amber">
                                        Initial Report: {activeSpec.initialReport}
                                    </p>
                                </div>

                                {/* Filters Row */}
                                <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                                    <select
                                        aria-label="Filter event type"
                                        value={eventFilter}
                                        onChange={(e) => setEventFilter(e.target.value)}
                                        className="border border-cream/25 bg-slate px-2 py-1 text-cream"
                                    >
                                        <option value="all">All Event Types</option>
                                        {Array.from(
                                            new Set(incidentEvents.map((e) => e.eventType)),
                                        ).map((et) => (
                                            <option key={et} value={et}>
                                                {EVENT_TYPE_LABELS[et] ?? et}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        aria-label="Filter category"
                                        value={categoryFilter}
                                        onChange={(e) => setCategoryFilter(e.target.value)}
                                        className="border border-cream/25 bg-slate px-2 py-1 text-cream"
                                    >
                                        <option value="all">All Categories</option>
                                        <option value="auth">Authentication</option>
                                        <option value="device">Device</option>
                                        <option value="application">Application</option>
                                        <option value="access_control">Access Control</option>
                                        <option value="network">Network</option>
                                        <option value="historical">Historical</option>
                                    </select>
                                    <select
                                        aria-label="Filter user"
                                        value={userFilter}
                                        onChange={(e) => setUserFilter(e.target.value)}
                                        className="border border-cream/25 bg-slate px-2 py-1 text-cream"
                                    >
                                        <option value="all">All Users</option>
                                        {actorsInCase.map((actor) => (
                                            <option key={actor} value={actor}>
                                                {actor}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        aria-label="Filter device"
                                        value={deviceFilter}
                                        onChange={(e) => setDeviceFilter(e.target.value)}
                                        className="border border-cream/25 bg-slate px-2 py-1 text-cream"
                                    >
                                        <option value="all">All Devices</option>
                                        {devicesInCase.map((dev) => (
                                            <option key={dev} value={dev}>
                                                {dev}
                                            </option>
                                        ))}
                                    </select>
                                    <select
                                        aria-label="Filter severity"
                                        value={severityFilter}
                                        onChange={(e) => setSeverityFilter(e.target.value)}
                                        className="border border-cream/25 bg-slate px-2 py-1 text-cream"
                                    >
                                        <option value="all">All Severities</option>
                                        <option value="info">Info</option>
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                    </select>
                                    <input
                                        type="text"
                                        value={fromTime}
                                        onChange={(e) => setFromTime(e.target.value)}
                                        placeholder="From ISO time..."
                                        className="w-28 border border-cream/25 bg-midnight px-2 py-1 text-cream"
                                    />
                                    <input
                                        type="text"
                                        value={toTime}
                                        onChange={(e) => setToTime(e.target.value)}
                                        placeholder="To ISO time..."
                                        className="w-28 border border-cream/25 bg-midnight px-2 py-1 text-cream"
                                    />
                                    <input
                                        type="search"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search IP, summary..."
                                        className="w-36 border border-cream/25 bg-midnight px-2 py-1 text-cream"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSortOrder((s) => (s === 'asc' ? 'desc' : 'asc'))
                                        }
                                        className="border border-cream/25 bg-slate px-2 py-1 text-sand hover:border-teal hover:text-teal"
                                    >
                                        Sort:{' '}
                                        {sortOrder === 'asc' ? 'Oldest First' : 'Newest First'}
                                    </button>
                                </div>

                                {/* Event Table */}
                                <div className="min-h-[150px] flex-1 overflow-y-auto border border-cream/15 bg-midnight">
                                    <table className="w-full border-collapse text-left font-mono text-[11px]">
                                        <thead className="sticky top-0 bg-slate text-teal">
                                            <tr className="border-b border-teal/40">
                                                <th className="px-2 py-1.5">Timestamp</th>
                                                <th className="px-2 py-1.5">Actor</th>
                                                <th className="px-2 py-1.5">Event</th>
                                                <th className="px-2 py-1.5">Device / IP</th>
                                                <th className="px-2 py-1.5">Severity</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredEvents.map((evt) => (
                                                <tr
                                                    key={evt.id}
                                                    data-testid={`sec-event-${evt.id}`}
                                                    onClick={() => setSelectedEventId(evt.id)}
                                                    className={`cursor-pointer border-b border-cream/10 transition ${
                                                        selectedEvent?.id === evt.id
                                                            ? 'bg-teal/20 text-cream'
                                                            : 'text-cream/85 hover:bg-slate/50'
                                                    }`}
                                                >
                                                    <td className="px-2 py-1.5">{evt.timestamp}</td>
                                                    <td className="px-2 py-1.5">{evt.user}</td>
                                                    <td className="px-2 py-1.5">
                                                        {EVENT_TYPE_LABELS[evt.eventType] ??
                                                            evt.eventType}
                                                    </td>
                                                    <td className="px-2 py-1.5">
                                                        {evt.device} ({evt.sourceIp})
                                                    </td>
                                                    <td className="px-2 py-1.5">
                                                        <span
                                                            className={`border px-1.5 py-0.5 text-[9px] uppercase ${SEVERITY_BADGES[evt.severity]}`}
                                                        >
                                                            {evt.severity}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Selected Event Inspector */}
                                {selectedEvent && (
                                    <div className="border border-teal/40 bg-slate/55 p-2.5 text-xs">
                                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-teal">
                                            <span className="flex items-center gap-1.5">
                                                {selectedEvent.eventType === 'recognized_device' ? (
                                                    <CheckCircle2 className="h-3.5 w-3.5 text-grass" />
                                                ) : (
                                                    <AlertCircle className="h-3.5 w-3.5 text-amber" />
                                                )}
                                                {EVENT_TYPE_LABELS[selectedEvent.eventType] ??
                                                    selectedEvent.eventType}{' '}
                                                • {selectedEvent.service ?? 'telemetry'}
                                            </span>
                                            {selectedEvent.evidenceId && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        collectEvidence(selectedEvent.evidenceId!)
                                                    }
                                                    disabled={collectedIds.has(
                                                        selectedEvent.evidenceId,
                                                    )}
                                                    className="border border-teal bg-midnight px-2 py-0.5 text-[10px] text-teal disabled:border-grass disabled:text-grass"
                                                >
                                                    {collectedIds.has(selectedEvent.evidenceId)
                                                        ? 'Pinned to Evidence'
                                                        : 'Pin Event Evidence'}
                                                </button>
                                            )}
                                        </div>
                                        <p className="mt-1 text-cream">{selectedEvent.summary}</p>
                                        {selectedEvent.details && (
                                            <div className="mt-1 font-mono text-[10px] text-sand">
                                                {selectedEvent.details}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 2: INTERACTIVE INCIDENT TIMELINE */}
                        {activeTab === 'timeline' && (
                            <div data-testid="sec-timeline-panel" className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 border border-cream/15 bg-slate/45 p-2.5 text-xs">
                                    <div>
                                        <div className="font-pixel text-[9px] text-teal">
                                            CHRONOLOGICAL RECONSTRUCTION
                                        </div>
                                        <p className="mt-0.5 text-sand">
                                            Compare reported witness timelines against observed
                                            telemetry. Gaps never prove unseen malicious actions by
                                            themselves.
                                        </p>
                                    </div>
                                    <select
                                        aria-label="Timeline category filter"
                                        value={timelineCategoryFilter}
                                        onChange={(e) => setTimelineCategoryFilter(e.target.value)}
                                        className="border border-cream/25 bg-midnight px-2 py-1 font-mono text-[11px] text-cream"
                                    >
                                        <option value="all">All Categories</option>
                                        <option value="auth">Authentication</option>
                                        <option value="device">Device Records</option>
                                        <option value="application">Application</option>
                                        <option value="historical">Historical Tags</option>
                                        <option value="access_control">Access Control</option>
                                        <option value="network">Network</option>
                                    </select>
                                </div>

                                {activeSpec.id === 'inc_sec_001' && (
                                    <div className="border border-amber/40 bg-amber/10 p-2.5 text-xs text-sand">
                                        <strong className="text-amber">
                                            Witness Statement Comparison:
                                        </strong>{' '}
                                        T. Bennett reported being asleep at home during midnight
                                        (~00:12 UTC). Technical telemetry confirms DEV-8841
                                        authenticated with MFA on internal subnet 10.42.8.19 for
                                        nightly backup checks.
                                    </div>
                                )}

                                <div className="space-y-2">
                                    {timelineEntries.map((entry) => {
                                        const savedNote =
                                            incidentProgress?.timelineAnnotations?.[entry.event.id]
                                                ?.note ?? '';
                                        const draft = annotationDrafts[entry.event.id] ?? savedNote;
                                        return (
                                            <div
                                                key={entry.event.id}
                                                data-testid={`timeline-item-${entry.event.id}`}
                                                className="border border-cream/20 bg-slate/40 p-2.5 text-xs"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                                                    <span className="text-teal">
                                                        {entry.event.timestamp}{' '}
                                                        {entry.event.important ? '★ KEY EVENT' : ''}
                                                    </span>
                                                    <span className="border border-teal/40 bg-midnight px-1.5 py-0.5 text-grass">
                                                        {entry.confidenceLabel} •{' '}
                                                        {entry.event.device}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-cream">
                                                    {entry.event.summary}
                                                </p>
                                                <div className="mt-2 flex gap-2">
                                                    <input
                                                        type="text"
                                                        data-testid={`timeline-note-input-${entry.event.id}`}
                                                        value={draft}
                                                        onChange={(e) =>
                                                            setAnnotationDrafts({
                                                                ...annotationDrafts,
                                                                [entry.event.id]: e.target.value,
                                                            })
                                                        }
                                                        placeholder="Add timeline annotation..."
                                                        className="flex-1 border border-cream/20 bg-midnight px-2 py-1 font-mono text-[11px] text-cream"
                                                    />
                                                    <button
                                                        type="button"
                                                        data-testid={`timeline-note-save-${entry.event.id}`}
                                                        onClick={() =>
                                                            saveTimelineAnnotation(
                                                                activeSpec.id,
                                                                entry.event.id,
                                                                draft,
                                                            )
                                                        }
                                                        className="border border-teal bg-teal/20 px-2.5 py-1 font-mono text-[10px] text-teal hover:bg-teal hover:text-midnight"
                                                    >
                                                        Annotate
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* TAB 3: DEDUCTION BOARD */}
                        {activeTab === 'deduction' && (
                            <div data-testid="sec-deduction-panel" className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 border border-cream/15 bg-slate/45 p-2.5 text-xs">
                                    <span>
                                        Correlate supporting and contradictory evidence, choose the
                                        best-supported hypothesis, and click{' '}
                                        <strong className="text-teal">Validate Deduction</strong>.
                                        Exploring hypotheses carries no penalty.
                                    </span>
                                    <button
                                        type="button"
                                        data-testid="sec-deduction-collect-btn"
                                        onClick={handlePinAllCaseTelemetry}
                                        className="border border-teal bg-midnight px-2 py-1 font-mono text-[10px] text-teal hover:border-amber hover:text-amber"
                                    >
                                        Pin Uncollected Case Evidence
                                    </button>
                                </div>

                                {/* Evidence Selection Buckets */}
                                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <div className="border border-cream/15 bg-midnight/85 p-2.5">
                                        <div className="mb-1.5 font-pixel text-[9px] text-grass">
                                            SUPPORTING EVIDENCE
                                        </div>
                                        <div className="space-y-1.5">
                                            {caseEvidenceItems.map((ev) => {
                                                const checked = currentSupporting.includes(ev.id);
                                                const collected = collectedIds.has(ev.id);
                                                return (
                                                    <label
                                                        key={ev.id}
                                                        className="flex cursor-pointer items-start gap-2 border border-cream/10 bg-slate/35 p-1.5 text-[11px]"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            data-testid={`deduct-support-${ev.id}`}
                                                            checked={checked}
                                                            onChange={() => {
                                                                if (!collected)
                                                                    collectEvidence(ev.id);
                                                                toggleEvidencePill(
                                                                    'supporting',
                                                                    ev.id,
                                                                );
                                                            }}
                                                        />
                                                        <div>
                                                            <div className="font-semibold text-cream">
                                                                {ev.title}
                                                            </div>
                                                            <div className="font-mono text-[9px] text-sand">
                                                                {ev.informationClass ?? 'observed'}{' '}
                                                                •{' '}
                                                                {collected
                                                                    ? 'Collected'
                                                                    : 'Auto-collect on check'}
                                                            </div>
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="border border-cream/15 bg-midnight/85 p-2.5">
                                        <div className="mb-1.5 font-pixel text-[9px] text-amber">
                                            CONTRADICTORY / CLAIM EVIDENCE
                                        </div>
                                        <div className="space-y-1.5">
                                            {caseEvidenceItems.map((ev) => {
                                                const checked = currentContradictory.includes(
                                                    ev.id,
                                                );
                                                const collected = collectedIds.has(ev.id);
                                                return (
                                                    <label
                                                        key={ev.id}
                                                        className="flex cursor-pointer items-start gap-2 border border-cream/10 bg-slate/35 p-1.5 text-[11px]"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            data-testid={`deduct-contra-${ev.id}`}
                                                            checked={checked}
                                                            onChange={() => {
                                                                if (!collected)
                                                                    collectEvidence(ev.id);
                                                                toggleEvidencePill(
                                                                    'contradictory',
                                                                    ev.id,
                                                                );
                                                            }}
                                                        />
                                                        <div>
                                                            <div className="font-semibold text-cream">
                                                                {ev.title}
                                                            </div>
                                                            <div className="font-mono text-[9px] text-sand">
                                                                {ev.informationClass ?? 'observed'}
                                                            </div>
                                                        </div>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>

                                {/* Working Hypotheses */}
                                <div className="space-y-1.5">
                                    <div className="font-pixel text-[9px] text-teal">
                                        WORKING CONCLUSIONS
                                    </div>
                                    {activeSpec.hypotheses.map((hyp) => {
                                        const selected = currentHypothesisId === hyp.id;
                                        return (
                                            <label
                                                key={hyp.id}
                                                className={`flex cursor-pointer items-start gap-2 border p-2.5 text-xs ${
                                                    selected
                                                        ? 'border-teal bg-slate text-cream'
                                                        : 'border-cream/15 bg-midnight/75 text-sand'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name={`hyp_${activeSpec.id}`}
                                                    data-testid={`deduct-hyp-${hyp.id}`}
                                                    checked={selected}
                                                    onChange={() =>
                                                        setSelectedHypByInc({
                                                            ...selectedHypByInc,
                                                            [activeSpec.id]: hyp.id,
                                                        })
                                                    }
                                                />
                                                <div>
                                                    <div className="font-semibold text-cream">
                                                        {hyp.title}
                                                    </div>
                                                    <div className="mt-0.5 text-[11px]">
                                                        {hyp.summary}
                                                    </div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        data-testid="sec-validate-deduction-btn"
                                        onClick={handleValidateDeduction}
                                        className="border border-teal bg-teal px-3 py-1.5 font-pixel text-[10px] text-midnight hover:bg-amber"
                                    >
                                        VALIDATE DEDUCTION
                                    </button>
                                    {incidentProgress?.deductionPassed && (
                                        <span className="font-mono text-xs text-grass">
                                            Deduction Verified! Proceed to Policy/Report tab.
                                        </span>
                                    )}
                                </div>

                                {incidentProgress?.deductionFeedback && (
                                    <div
                                        data-testid="sec-deduction-feedback"
                                        className={`border p-2.5 text-xs ${
                                            incidentProgress.deductionPassed
                                                ? 'border-grass bg-forest/25 text-cream'
                                                : 'border-amber bg-amber/15 text-amber'
                                        }`}
                                    >
                                        {incidentProgress.deductionFeedback}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 4: POLICY & DETECTION LAB */}
                        {activeTab === 'remediation' && (
                            <div data-testid="sec-remediation-panel" className="space-y-4">
                                {/* SEC-002 RBAC Configurator & Regression Suite */}
                                <div className="border border-cream/20 bg-slate/45 p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <div className="font-pixel text-[9px] text-amber">
                                                RBAC ACCESS-CONTROL CONFIGURATOR (SEC-002)
                                            </div>
                                            <p className="mt-0.5 text-xs text-sand">
                                                Audit and correct simulated authorization policy
                                                rules, then run deterministic security regression
                                                tests.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            data-testid="sec-run-regression-btn"
                                            onClick={() =>
                                                setRegressionResult(verifySec002RegressionTests())
                                            }
                                            className="border border-teal bg-teal px-3 py-1 font-pixel text-[9px] text-midnight hover:bg-amber"
                                        >
                                            RUN REGRESSION TESTS
                                        </button>
                                    </div>

                                    <div className="mt-2.5 space-y-2">
                                        {effectiveRbacRules.map((rule) => (
                                            <div
                                                key={rule.ruleId}
                                                className="flex flex-wrap items-center justify-between gap-2 border border-cream/15 bg-midnight p-2.5 font-mono text-[11px]"
                                            >
                                                <div>
                                                    <div className="text-teal">
                                                        {rule.ruleId} ({rule.resourceType} •{' '}
                                                        {rule.action})
                                                    </div>
                                                    <div className="text-[10px] text-sand">
                                                        Roles: {rule.allowedRoles.join(', ')}
                                                    </div>
                                                </div>
                                                <label className="flex cursor-pointer items-center gap-2 border border-amber/40 bg-slate px-2.5 py-1 text-cream">
                                                    <input
                                                        type="checkbox"
                                                        data-testid={`rbac-ownership-${rule.ruleId}`}
                                                        checked={rule.enforceOwnership}
                                                        onChange={(e) =>
                                                            updateRbacPolicyRule(
                                                                rule.ruleId,
                                                                e.target.checked,
                                                                rule.allowedRoles,
                                                            )
                                                        }
                                                    />
                                                    Enforce Resource Ownership
                                                </label>
                                            </div>
                                        ))}
                                    </div>

                                    {regressionResult && (
                                        <div
                                            data-testid="sec-regression-results"
                                            className="mt-2.5 space-y-1.5"
                                        >
                                            <div
                                                className={`font-mono text-xs font-semibold ${
                                                    regressionResult.allPassed
                                                        ? 'text-grass'
                                                        : 'text-amber'
                                                }`}
                                            >
                                                Regression Suite: {regressionResult.passedCount}/
                                                {regressionResult.totalCount} Passed
                                            </div>
                                            {regressionResult.results.map((r) => (
                                                <div
                                                    key={r.id}
                                                    className={`border p-2 font-mono text-[10px] ${
                                                        r.passed
                                                            ? 'border-grass/40 bg-forest/20 text-grass'
                                                            : 'border-amber/40 bg-amber/10 text-amber'
                                                    }`}
                                                >
                                                    {r.passed ? 'PASS' : 'FAIL'} — {r.title} (
                                                    {r.actualDecision}
                                                    ): {r.reason}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* SEC-003 Quick Network Lab Link */}
                                {activeSpec.id === 'inc_sec_003' && (
                                    <div className="flex items-center justify-between border border-teal/40 bg-teal/10 p-3 text-xs">
                                        <span>
                                            Network segmentation for ARCHIVE-MIRR-02 is verified
                                            inside{' '}
                                            <strong className="text-teal">Network Lab</strong>.
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => openApp('network_lab')}
                                            className="flex items-center gap-1 border border-teal bg-teal px-2.5 py-1 font-pixel text-[9px] text-midnight"
                                        >
                                            <Network className="h-3.5 w-3.5" />
                                            OPEN NETWORK LAB
                                        </button>
                                    </div>
                                )}

                                {/* Detection Engineering Lab */}
                                <div className="border border-cream/20 bg-slate/45 p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <div className="font-pixel text-[9px] text-teal">
                                                DETECTION ENGINEERING LAB (TRUE VS. FALSE POSITIVES)
                                            </div>
                                            <p className="mt-0.5 text-xs text-sand">
                                                {DETECTION_EXERCISES[selectedDetectionId]?.goal}
                                            </p>
                                        </div>
                                        <select
                                            aria-label="Select detection exercise"
                                            value={selectedDetectionId}
                                            onChange={(e) => {
                                                const nextId = e.target.value;
                                                setSelectedDetectionId(nextId);
                                                setDetResult(null);
                                                if (nextId === 'det_sec_003_legacy_route') {
                                                    setDetConfig({
                                                        category: 'network',
                                                        eventType: 'policy_override',
                                                        minSeverity: 'high',
                                                        thresholdCount: 1,
                                                        windowMinutes: 5,
                                                    });
                                                } else {
                                                    setDetConfig({
                                                        category: 'auth',
                                                        eventType: 'failed_login',
                                                        minSeverity: 'low',
                                                        thresholdCount: 1,
                                                        windowMinutes: 5,
                                                    });
                                                }
                                            }}
                                            className="border border-cream/25 bg-midnight px-2 py-1 font-mono text-[11px] text-cream"
                                        >
                                            {Object.values(DETECTION_EXERCISES).map((ex) => (
                                                <option key={ex.id} value={ex.id}>
                                                    {ex.title}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-[11px] sm:grid-cols-5">
                                        <select
                                            aria-label="Detection category"
                                            value={detConfig.category}
                                            onChange={(e) =>
                                                setDetConfig({
                                                    ...detConfig,
                                                    category: e.target
                                                        .value as DetectionRuleConfig['category'],
                                                })
                                            }
                                            className="border border-cream/25 bg-midnight px-2 py-1 text-cream"
                                        >
                                            <option value="all">Category: All</option>
                                            <option value="auth">auth</option>
                                            <option value="network">network</option>
                                            <option value="access_control">access_control</option>
                                        </select>
                                        <select
                                            aria-label="Detection event type"
                                            value={detConfig.eventType}
                                            onChange={(e) =>
                                                setDetConfig({
                                                    ...detConfig,
                                                    eventType: e.target.value,
                                                })
                                            }
                                            className="border border-cream/25 bg-midnight px-2 py-1 text-cream"
                                        >
                                            <option value="all">Event: All</option>
                                            <option value="failed_login">failed_login</option>
                                            <option value="policy_override">policy_override</option>
                                            <option value="health_ping">health_ping</option>
                                        </select>
                                        <select
                                            aria-label="Minimum severity"
                                            value={detConfig.minSeverity}
                                            onChange={(e) =>
                                                setDetConfig({
                                                    ...detConfig,
                                                    minSeverity: e.target
                                                        .value as DetectionRuleConfig['minSeverity'],
                                                })
                                            }
                                            className="border border-cream/25 bg-midnight px-2 py-1 text-cream"
                                        >
                                            <option value="info">Min Sev: info</option>
                                            <option value="low">Min Sev: low</option>
                                            <option value="medium">Min Sev: medium</option>
                                            <option value="high">Min Sev: high</option>
                                        </select>
                                        <label className="flex items-center gap-1 border border-cream/25 bg-midnight px-2 py-1 text-cream">
                                            <span>Threshold</span>
                                            <input
                                                type="number"
                                                min={1}
                                                max={10}
                                                aria-label="Detection threshold count"
                                                value={detConfig.thresholdCount}
                                                onChange={(e) =>
                                                    setDetConfig({
                                                        ...detConfig,
                                                        thresholdCount: Number(e.target.value) || 1,
                                                    })
                                                }
                                                className="w-10 bg-slate px-1 text-center text-cream"
                                            />
                                        </label>
                                        <button
                                            type="button"
                                            data-testid="sec-eval-detection-btn"
                                            onClick={() => {
                                                const spec =
                                                    DETECTION_EXERCISES[selectedDetectionId];
                                                if (!spec) return;
                                                const ev =
                                                    SecuritySimulationEngine.evaluateDetectionRule(
                                                        spec,
                                                        detConfig,
                                                    );
                                                setDetResult(ev);
                                                recordDetectionExerciseResult(spec.id, ev);
                                            }}
                                            className="border border-amber bg-amber px-2 py-1 font-pixel text-[9px] text-midnight"
                                        >
                                            EVALUATE
                                        </button>
                                    </div>

                                    {detResult && (
                                        <div
                                            data-testid="sec-detection-result"
                                            className={`mt-2.5 border p-2.5 font-mono text-[11px] ${
                                                detResult.passed
                                                    ? 'border-grass bg-forest/25 text-grass'
                                                    : 'border-amber bg-amber/15 text-amber'
                                            }`}
                                        >
                                            <div>
                                                TP: {detResult.truePositives} • FP:{' '}
                                                {detResult.falsePositives} • FN:{' '}
                                                {detResult.falseNegatives}
                                            </div>
                                            <div className="mt-1 text-cream">
                                                {detResult.feedback}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB 5: STRUCTURED INCIDENT REPORT & SUBMIT */}
                        {activeTab === 'report' && (
                            <div data-testid="sec-report-panel" className="space-y-3 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2 border border-cream/15 bg-slate/45 p-2.5">
                                    <div>
                                        <div className="font-pixel text-[9px] text-amber">
                                            FINAL INCIDENT REPORT — {activeSpec.code}
                                        </div>
                                        <p className="mt-0.5 text-sand">
                                            Attach verified evidence, distinguish suspected events
                                            from confirmed compromises, and recommend proportionate
                                            defensive actions.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        data-testid="sec-autofill-report-btn"
                                        onClick={handlePopulateReportDraft}
                                        className="border border-teal/60 bg-midnight px-2.5 py-1 font-mono text-[10px] text-teal hover:border-amber hover:text-amber"
                                    >
                                        Populate from Investigation Notes
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                                    <div>
                                        <label className="mb-1 block font-mono text-[10px] text-teal">
                                            INCIDENT CLASSIFICATION
                                        </label>
                                        <select
                                            aria-label="Incident classification"
                                            value={reportClass}
                                            onChange={(e) =>
                                                setReportClass(
                                                    e.target
                                                        .value as IncidentReportRecord['classification'],
                                                )
                                            }
                                            className="w-full border border-cream/25 bg-midnight px-2 py-1.5 font-mono text-xs text-cream"
                                        >
                                            <option value="suspicious_unconfirmed">
                                                Suspicious Activity — Compromise Not Established
                                            </option>
                                            <option value="confirmed_compromise">
                                                Confirmed Account / System Compromise
                                            </option>
                                            <option value="policy_defect">
                                                Authorization / Policy Defect (IDOR)
                                            </option>
                                            <option value="misconfiguration">
                                                Network / Infrastructure Misconfiguration
                                            </option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="mb-1 block font-mono text-[10px] text-teal">
                                            INCIDENT SUMMARY
                                        </label>
                                        <input
                                            type="text"
                                            data-testid="sec-report-summary"
                                            value={reportSummary}
                                            onChange={(e) => setReportSummary(e.target.value)}
                                            placeholder="Concise statement of investigated event..."
                                            className="w-full border border-cream/25 bg-midnight px-2 py-1.5 font-mono text-xs text-cream"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                                    <div>
                                        <label className="mb-1 block font-mono text-[10px] text-teal">
                                            OBSERVED FACTS
                                        </label>
                                        <textarea
                                            rows={2}
                                            data-testid="sec-report-facts"
                                            value={reportFacts}
                                            onChange={(e) => setReportFacts(e.target.value)}
                                            className="w-full border border-cream/25 bg-midnight p-2 font-mono text-xs text-cream"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block font-mono text-[10px] text-amber">
                                            INVESTIGATION LIMITATIONS
                                        </label>
                                        <textarea
                                            rows={2}
                                            data-testid="sec-report-limitations"
                                            value={reportLimitations}
                                            onChange={(e) => setReportLimitations(e.target.value)}
                                            className="w-full border border-cream/25 bg-midnight p-2 font-mono text-xs text-cream"
                                        />
                                    </div>
                                </div>

                                {/* Controls & Attached Evidence */}
                                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                                    <div className="border border-cream/15 bg-midnight/85 p-2.5">
                                        <div className="mb-1 font-mono text-[10px] text-teal">
                                            RECOMMENDED DEFENSIVE ACTIONS
                                        </div>
                                        {activeSpec.availableControlOptions.map((opt) => (
                                            <label
                                                key={opt.id}
                                                className="flex cursor-pointer items-start gap-2 py-0.5 text-[11px]"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedControls.includes(opt.id)}
                                                    onChange={() =>
                                                        setSelectedControls((prev) =>
                                                            prev.includes(opt.id)
                                                                ? prev.filter((x) => x !== opt.id)
                                                                : [...prev, opt.id],
                                                        )
                                                    }
                                                />
                                                <span>{opt.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                    <div className="border border-cream/15 bg-midnight/85 p-2.5">
                                        <div className="mb-1 font-mono text-[10px] text-teal">
                                            ATTACHED EVIDENCE RECORDS
                                        </div>
                                        {caseEvidenceItems.map((ev) => (
                                            <label
                                                key={ev.id}
                                                className="flex cursor-pointer items-start gap-2 py-0.5 text-[11px]"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={attachedEvIds.includes(ev.id)}
                                                    onChange={() =>
                                                        setAttachedEvIds((prev) =>
                                                            prev.includes(ev.id)
                                                                ? prev.filter((x) => x !== ev.id)
                                                                : [...prev, ev.id],
                                                        )
                                                    }
                                                />
                                                <span>{ev.title}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                {submissionOutcome && (
                                    <div
                                        data-testid="sec-submission-feedback"
                                        className={`border p-3 ${
                                            submissionOutcome.ok
                                                ? 'border-grass bg-forest/25 text-cream'
                                                : 'border-amber bg-amber/15 text-amber'
                                        }`}
                                    >
                                        <div className="flex items-center gap-1.5 font-pixel text-[10px]">
                                            <Sparkles className="h-3.5 w-3.5" />
                                            {submissionOutcome.ok
                                                ? 'INCIDENT REPORT APPROVED'
                                                : 'REPORT CHECK'}
                                        </div>
                                        <p className="mt-1">{submissionOutcome.message}</p>
                                        {submissionOutcome.storyReveal && (
                                            <p className="mt-1.5 border-t border-cream/20 pt-1.5 font-mono text-[11px] text-amber">
                                                Story Discovery: {submissionOutcome.storyReveal}
                                            </p>
                                        )}
                                        {submissionOutcome.ok && (
                                            <div className="mt-2 flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openApp('toolbox')}
                                                    className="flex items-center gap-1 border border-teal bg-teal px-2.5 py-1 font-mono text-[11px] text-midnight"
                                                >
                                                    <Wrench className="h-3.5 w-3.5" />
                                                    Open Toolbox
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openApp('evidence')}
                                                    className="border border-amber bg-slate px-2.5 py-1 font-mono text-[11px] text-amber"
                                                >
                                                    Inspect Story Evidence
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="flex items-center justify-between border-t border-cream/15 pt-2.5">
                                    <div className="font-mono text-[10px] text-sand">
                                        Deduction:{' '}
                                        <span
                                            className={
                                                incidentProgress?.deductionPassed
                                                    ? 'text-grass'
                                                    : 'text-amber'
                                            }
                                        >
                                            {incidentProgress?.deductionPassed ? 'PASS' : 'PENDING'}
                                        </span>
                                        {(activeSpec.requiresPolicyRemediation ||
                                            activeSpec.requiresNetworkSegmentation) && (
                                            <>
                                                {' '}
                                                • Remediation:{' '}
                                                <span
                                                    className={
                                                        incidentProgress?.remediationPassed
                                                            ? 'text-grass'
                                                            : 'text-amber'
                                                    }
                                                >
                                                    {incidentProgress?.remediationPassed
                                                        ? 'VERIFIED'
                                                        : 'PENDING'}
                                                </span>
                                            </>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        data-testid="sec-submit-report-btn"
                                        onClick={handleSubmitReport}
                                        disabled={submittedMissions.includes(activeSpec.missionId)}
                                        className="flex items-center gap-1.5 border border-grass bg-grass px-3 py-1.5 font-pixel text-[10px] text-midnight hover:bg-teal disabled:cursor-default disabled:opacity-50"
                                    >
                                        <ShieldCheck className="h-3.5 w-3.5" />
                                        {submittedMissions.includes(activeSpec.missionId)
                                            ? 'REPORT SUBMITTED'
                                            : 'SUBMIT FINDINGS TO ELENA'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
