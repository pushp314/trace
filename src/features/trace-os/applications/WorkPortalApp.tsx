'use client';

import { useState } from 'react';
import {
    BookOpen,
    Briefcase,
    CheckCircle2,
    Clock,
    Code2,
    FileText,
    FlaskConical,
    Send,
    Shield,
    Sparkles,
    Wrench,
} from 'lucide-react';
import { CAREERS } from '@/content/careers';
import { PYTHON_EXERCISE_BY_MISSION } from '@/content/python/exercises/pythonExercises';
import { QUESTS_CATALOG } from '@/content/quests/questsCatalog';
import { SECURITY_INCIDENT_SPECS } from '@/content/security/incidentsCatalog';
import { hashPythonSource } from '@/features/python-runtime/protocol/messageProtocol';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import { evaluateQuestState } from '@/game/systems/QuestEngine';
import { WORKSTATIONS } from '@/game/systems/WorkstationManager';
import { useGameStore } from '@/stores/gameStore';
import type { MissionId } from '@/types/game';

export function WorkPortalApp() {
    const career = useGameStore((s) => s.career);
    const completedObjectives = useGameStore((s) => s.completedObjectives);
    const completedMissions = useGameStore((s) => s.completedMissions);
    const questStates = useGameStore((s) => s.questStates);
    const unlockedMissions = useGameStore((s) => s.unlockedMissions);
    const virtualFileEdits = useGameStore((s) => s.virtualFileEdits);
    const pythonExercises = useGameStore((s) => s.pythonExercises);
    const submittedMissions = useGameStore((s) => s.submittedMissions);
    const openVirtualFile = useGameStore((s) => s.openVirtualFile);
    const submitPythonExercise = useGameStore((s) => s.submitPythonExercise);
    const workstationId = useTraceOsStore((s) => s.workstationId) ?? 'ws_engineering_b2';
    const openApp = useTraceOsStore((s) => s.openApp);

    const ws = WORKSTATIONS[workstationId];
    const careerDef = CAREERS[career];

    const relevantQuests = QUESTS_CATALOG.filter(
        (q) =>
            (!q.careerRequirement || q.careerRequirement === career) &&
            (q.category === 'career_assignment' || q.category === 'main_story'),
    )
        .map((q) =>
            evaluateQuestState(q, {
                career,
                completedObjectives,
                completedMissions,
                questStates,
                unlockedMissions,
            }),
        )
        .filter(
            (entry) =>
                entry.state !== 'locked' ||
                entry.quest.id === 'py_001' ||
                entry.quest.id === 'sec_001',
        );

    const defaultTicket =
        relevantQuests.find(
            (e) => e.quest.category === 'career_assignment' && e.state !== 'completed',
        ) ??
        relevantQuests.find((e) => e.quest.category === 'career_assignment') ??
        relevantQuests[0];

    const [selectedQuestId, setSelectedQuestId] = useState(defaultTicket?.quest.id ?? '');
    const [submissionNotice, setSubmissionNotice] = useState<{
        ok: boolean;
        message: string;
        storyReveal?: string;
    } | null>(null);

    const selectedEntry =
        relevantQuests.find((e) => e.quest.id === selectedQuestId) ?? defaultTicket;

    const selectedMissionId = selectedEntry?.quest.id as MissionId | undefined;
    const pythonEx = selectedMissionId ? PYTHON_EXERCISE_BY_MISSION[selectedMissionId] : undefined;
    const securitySpec = Object.values(SECURITY_INCIDENT_SPECS).find(
        (s) => s.missionId === selectedMissionId,
    );

    const relatedFiles = pythonEx
        ? [...pythonEx.editableFilePaths, ...pythonEx.readOnlyFixturePaths]
        : securitySpec
          ? securitySpec.relatedFilePaths
          : [];

    const exProgress = pythonEx ? pythonExercises[pythonEx.exerciseId] : undefined;
    const currentSource = pythonEx
        ? (virtualFileEdits[pythonEx.entryFilePath] ??
          pythonEx.starterFiles[pythonEx.entryFilePath] ??
          '')
        : '';
    const currentHash = pythonEx ? hashPythonSource(currentSource) : '';
    const isAlreadySubmitted = Boolean(pythonEx && submittedMissions.includes(pythonEx.missionId));
    const isReadyToSubmit = Boolean(
        pythonEx &&
        !isAlreadySubmitted &&
        exProgress?.validationStatus === 'passed' &&
        exProgress.validatedCodeHash === currentHash,
    );

    const handleSelectTicket = (questId: string) => {
        setSelectedQuestId(questId);
        setSubmissionNotice(null);
    };

    const handleSubmitPython = () => {
        if (!pythonEx) return;
        const result = submitPythonExercise(pythonEx.missionId);
        if (result.submitted) {
            setSubmissionNotice({
                ok: true,
                message: `${pythonEx.completionFeedback} (${result.rewardsSummary})`,
                storyReveal: pythonEx.storyRevealSummary,
            });
        } else {
            setSubmissionNotice({
                ok: false,
                message: result.reason ?? 'Submission validation failed.',
            });
        }
    };

    return (
        <div
            data-testid="trace-os-work-portal"
            className="grid h-full min-h-0 grid-cols-1 bg-midnight/65 text-cream md:grid-cols-[260px_1fr]"
        >
            {/* Left Assignment Queue */}
            <div className="min-h-0 overflow-y-auto border-b border-cream/15 bg-midnight/85 p-3 md:border-r md:border-b-0">
                <div className="mb-2 flex items-center gap-1.5 font-pixel text-[9px] text-amber">
                    <Briefcase className="h-3.5 w-3.5" />
                    WORK PORTAL QUEUE
                </div>
                <div className="space-y-2">
                    {relevantQuests.map((entry) => {
                        const isSelected = selectedEntry?.quest.id === entry.quest.id;
                        return (
                            <button
                                key={entry.quest.id}
                                type="button"
                                data-testid={`portal-ticket-${entry.quest.id}`}
                                onClick={() => handleSelectTicket(entry.quest.id)}
                                className={`w-full border p-2.5 text-left transition ${
                                    isSelected
                                        ? 'border-amber bg-slate text-cream'
                                        : 'border-cream/15 bg-midnight/75 text-cream/85 hover:border-teal/60'
                                }`}
                            >
                                <div className="flex items-center justify-between font-mono text-[10px]">
                                    <span className="text-teal">
                                        {entry.quest.code ?? 'MAIN STORY'}
                                    </span>
                                    <span className="uppercase text-amber">{entry.state}</span>
                                </div>
                                <div className="mt-1 text-xs font-semibold">
                                    {entry.quest.title}
                                </div>
                                <div className="mt-1 font-mono text-[10px] text-sand">
                                    {entry.completedCount}/{entry.totalCount} objectives complete
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Ticket Detail & Actions */}
            <div className="min-h-0 overflow-y-auto p-4">
                {selectedEntry ? (
                    <div className="space-y-4">
                        <div className="border-b border-cream/15 pb-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="border border-teal/50 bg-teal/15 px-2 py-0.5 font-mono text-[10px] text-teal">
                                    {selectedEntry.quest.code ?? 'STORY'} •{' '}
                                    {selectedEntry.quest.difficulty}
                                </span>
                                <span className="font-mono text-[11px] text-amber">
                                    Mentor: {careerDef.mentorName} ({careerDef.mentorTitle})
                                </span>
                            </div>
                            <h3 className="mt-2 font-pixel text-sm text-cream">
                                {selectedEntry.quest.code ? `${selectedEntry.quest.code} — ` : ''}
                                {selectedEntry.quest.title}
                            </h3>
                            <p className="mt-2 text-xs leading-relaxed text-sand">
                                {selectedEntry.quest.summary}
                            </p>
                        </div>

                        {/* Python Automated Verification Status Card */}
                        {pythonEx && (
                            <div className="border border-teal/35 bg-slate/50 p-3 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="flex items-center gap-1.5 font-pixel text-[9px] text-teal">
                                        <FlaskConical className="h-3.5 w-3.5" />
                                        CODE STUDIO VERIFICATION
                                    </span>
                                    <span
                                        data-testid="portal-verification-status"
                                        className={`font-mono text-[11px] ${
                                            isAlreadySubmitted || isReadyToSubmit
                                                ? 'text-grass'
                                                : 'text-amber'
                                        }`}
                                    >
                                        {isAlreadySubmitted
                                            ? 'SUBMITTED'
                                            : isReadyToSubmit
                                              ? `READY TO SUBMIT (${exProgress?.lastTestSummary?.passedCount}/${exProgress?.lastTestSummary?.totalCount} TESTS PASSED)`
                                              : exProgress?.validationStatus === 'stale'
                                                ? 'STALE — RE-RUN TESTS IN CODE STUDIO'
                                                : 'PASS ALL CODE STUDIO TESTS TO UNLOCK SUBMIT'}
                                    </span>
                                </div>
                                <p className="mt-1.5 text-[11px] text-sand">
                                    Signature:{' '}
                                    <code className="text-cream">{pythonEx.functionSignature}</code>
                                </p>
                            </div>
                        )}

                        {/* Acceptance Criteria */}
                        <div className="border border-cream/15 bg-midnight/85 p-3">
                            <div className="mb-2 font-pixel text-[9px] text-amber">
                                ACCEPTANCE CRITERIA
                            </div>
                            <div className="space-y-1.5">
                                {selectedEntry.quest.objectives.map((obj) => {
                                    const done = completedObjectives.includes(obj.id);
                                    const pendingFuture = obj.supportedInMilestone === false;
                                    return (
                                        <div
                                            key={obj.id}
                                            className="flex items-start gap-2 border border-cream/10 bg-slate/45 p-2 text-xs"
                                        >
                                            {done ? (
                                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-grass" />
                                            ) : (
                                                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                                            )}
                                            <div className="flex-1">
                                                <span
                                                    className={
                                                        done
                                                            ? 'text-grass line-through'
                                                            : 'text-cream'
                                                    }
                                                >
                                                    {obj.label}
                                                </span>
                                                {pendingFuture && !done && (
                                                    <div className="mt-0.5 font-mono text-[10px] text-sand/75">
                                                        {obj.hint}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Related Files */}
                        {relatedFiles.length > 0 && (
                            <div className="border border-cream/15 bg-midnight/85 p-3">
                                <div className="mb-2 font-pixel text-[9px] text-teal">
                                    RELATED VIRTUAL FILES
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {relatedFiles.map((filePath) => (
                                        <button
                                            key={filePath}
                                            type="button"
                                            onClick={() => {
                                                openVirtualFile(filePath, workstationId);
                                                openApp('file_explorer', { filePath });
                                            }}
                                            className="flex items-center gap-1.5 border border-teal/50 bg-slate px-2.5 py-1 font-mono text-[11px] text-teal transition hover:border-amber hover:text-amber"
                                        >
                                            <FileText className="h-3.5 w-3.5" />
                                            {filePath.split('/').pop()}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Submission Feedback Banner */}
                        {submissionNotice && (
                            <div
                                data-testid="portal-submission-feedback"
                                className={`border p-3 text-xs ${
                                    submissionNotice.ok
                                        ? 'border-grass bg-grass/15 text-cream'
                                        : 'border-amber bg-amber/15 text-amber'
                                }`}
                            >
                                <div className="flex items-center gap-1.5 font-pixel text-[10px]">
                                    <Sparkles className="h-3.5 w-3.5" />
                                    {submissionNotice.ok
                                        ? 'ASSIGNMENT SUBMITTED'
                                        : 'SUBMISSION CHECK'}
                                </div>
                                <p className="mt-1.5 leading-relaxed">{submissionNotice.message}</p>
                                {submissionNotice.storyReveal && (
                                    <p className="mt-2 border-t border-cream/20 pt-2 font-mono text-[11px] text-amber">
                                        Story Update: {submissionNotice.storyReveal}
                                    </p>
                                )}
                                {submissionNotice.ok && (
                                    <div className="mt-2.5 flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => openApp('toolbox')}
                                            className="flex items-center gap-1 border border-teal bg-teal px-2.5 py-1 font-mono text-[11px] font-semibold text-midnight"
                                        >
                                            <Wrench className="h-3.5 w-3.5" />
                                            Open Toolbox
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => openApp('evidence')}
                                            className="border border-amber bg-slate px-2.5 py-1 font-mono text-[11px] text-amber"
                                        >
                                            Inspect New Evidence
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Action Footer */}
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cream/15 pt-3">
                            <div className="flex flex-wrap gap-2">
                                {ws.availableApps.includes('code_studio') && (
                                    <button
                                        type="button"
                                        data-testid="portal-open-code-studio"
                                        onClick={() =>
                                            openApp('code_studio', {
                                                filePath:
                                                    pythonEx?.entryFilePath ??
                                                    '/home/intern/engineering/report.py',
                                            })
                                        }
                                        className="flex items-center gap-1.5 border border-teal bg-teal px-3 py-1.5 font-pixel text-[10px] text-midnight transition hover:border-amber hover:bg-amber"
                                    >
                                        <Code2 className="h-3.5 w-3.5" />
                                        OPEN CODE STUDIO
                                    </button>
                                )}
                                {ws.availableApps.includes('security_center') && (
                                    <button
                                        type="button"
                                        onClick={() => openApp('security_center')}
                                        className="flex items-center gap-1.5 border border-amber bg-amber px-3 py-1.5 font-pixel text-[10px] text-midnight transition hover:border-teal hover:bg-teal"
                                    >
                                        <Shield className="h-3.5 w-3.5" />
                                        OPEN SECURITY CENTER
                                    </button>
                                )}
                                {ws.availableApps.includes('network_lab') &&
                                    selectedMissionId === 'sec_003' && (
                                        <button
                                            type="button"
                                            onClick={() => openApp('network_lab')}
                                            className="flex items-center gap-1.5 border border-teal bg-teal px-3 py-1.5 font-pixel text-[10px] text-midnight"
                                        >
                                            OPEN NETWORK LAB
                                        </button>
                                    )}
                                <button
                                    type="button"
                                    onClick={() => openApp('knowledge_base')}
                                    className="flex items-center gap-1.5 border border-cream/30 bg-slate px-3 py-1.5 font-mono text-xs text-cream transition hover:border-teal hover:text-teal"
                                >
                                    <BookOpen className="h-3.5 w-3.5" />
                                    Consult Knowledge Base
                                </button>
                            </div>

                            {pythonEx ? (
                                <button
                                    type="button"
                                    data-testid="portal-submit-btn"
                                    onClick={handleSubmitPython}
                                    disabled={!isReadyToSubmit}
                                    className={`flex items-center gap-1.5 border px-3 py-1.5 font-pixel text-[10px] transition ${
                                        isAlreadySubmitted
                                            ? 'cursor-default border-grass/50 bg-grass/15 text-grass'
                                            : isReadyToSubmit
                                              ? 'border-grass bg-grass text-midnight hover:bg-teal'
                                              : 'cursor-not-allowed border-cream/20 bg-midnight/60 text-sand/50'
                                    }`}
                                >
                                    <Send className="h-3.5 w-3.5" />
                                    {isAlreadySubmitted ? 'SUBMITTED' : 'SUBMIT ASSIGNMENT'}
                                </button>
                            ) : securitySpec ? (
                                <button
                                    type="button"
                                    onClick={() => openApp('security_center')}
                                    className="border border-teal bg-teal/20 px-3 py-1.5 font-mono text-[11px] text-teal hover:bg-teal hover:text-midnight"
                                >
                                    Investigate &amp; Submit in Security Center
                                </button>
                            ) : null}
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
