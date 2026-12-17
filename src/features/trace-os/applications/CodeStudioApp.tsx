'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import type * as MonacoNs from 'monaco-editor';
import {
    AlertTriangle,
    BookOpen,
    CheckCircle2,
    ClipboardList,
    Code2,
    Cpu,
    FlaskConical,
    HelpCircle,
    Lock,
    Play,
    RotateCcw,
    Save,
    Square,
    Terminal,
    XCircle,
} from 'lucide-react';
import { KNOWLEDGE_BASE_ARTICLES } from '@/content/knowledge-base/knowledgeBaseCatalog';
import {
    PYTHON_EXERCISE_LIST,
    getPythonExerciseByFilePath,
} from '@/content/python/exercises/pythonExercises';
import { MENTOR_HINTS_BY_MISSION } from '@/content/python/hints/mentorHints';
import { VIRTUAL_FILES_CATALOG } from '@/content/virtual-files/virtualFilesCatalog';
import {
    getSharedPythonController,
    nextPythonRequestId,
} from '@/features/python-runtime/controller/PythonExecutionController';
import { hashPythonSource } from '@/features/python-runtime/protocol/messageProtocol';
import type {
    PythonControllerSnapshot,
    PythonExecutionResult,
} from '@/features/python-runtime/types/runtime';
import { VirtualFileSystem } from '@/features/trace-os/filesystem/VirtualFileSystem';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import { useGameStore } from '@/stores/gameStore';

const MonacoEditor = dynamic(() => import('@monaco-editor/react').then((m) => m.default), {
    ssr: false,
    loading: () => (
        <div className="flex h-full items-center justify-center bg-midnight font-mono text-xs text-teal">
            Initializing Code Studio editor...
        </div>
    ),
});

type BottomTabId = 'output' | 'errors' | 'tests' | 'requirements' | 'mentor';

export function CodeStudioApp({ initialFilePath }: { initialFilePath?: string }) {
    const storyProgress = useGameStore((s) => s.storyProgress);
    const virtualFileEdits = useGameStore((s) => s.virtualFileEdits);
    const settings = useGameStore((s) => s.settings);
    const pythonExercises = useGameStore((s) => s.pythonExercises);
    const submittedMissions = useGameStore((s) => s.submittedMissions);
    const saveVirtualFileEdit = useGameStore((s) => s.saveVirtualFileEdit);
    const resetVirtualFileEdit = useGameStore((s) => s.resetVirtualFileEdit);
    const recordPythonRunResult = useGameStore((s) => s.recordPythonRunResult);
    const setExerciseTestResult = useGameStore((s) => s.setExerciseTestResult);
    const invalidateExerciseValidation = useGameStore((s) => s.invalidateExerciseValidation);
    const unlockMentorHint = useGameStore((s) => s.unlockMentorHint);

    const workstationId = useTraceOsStore((s) => s.workstationId) ?? 'ws_engineering_b2';
    const openApp = useTraceOsStore((s) => s.openApp);

    const fsCtx = useMemo(
        () => ({
            workstationId,
            storyProgress,
            fileEdits: virtualFileEdits,
        }),
        [workstationId, storyProgress, virtualFileEdits],
    );

    const workspaceFiles = useMemo(
        () =>
            VIRTUAL_FILES_CATALOG.filter((n) => {
                if (n.kind !== 'file') return false;
                if (!n.workstations.includes(workstationId)) return false;
                if (n.requiredFlags && n.requiredFlags.some((flag) => !storyProgress[flag])) {
                    return false;
                }
                return (
                    n.extension === 'py' ||
                    n.extension === 'csv' ||
                    n.extension === 'json' ||
                    n.extension === 'md'
                );
            }),
        [workstationId, storyProgress],
    );

    const defaultPath =
        initialFilePath && VirtualFileSystem.getNode(initialFilePath, fsCtx)
            ? initialFilePath
            : '/home/intern/engineering/report.py';

    const [activePath, setActivePath] = useState(defaultPath);
    const activeNode = VirtualFileSystem.getNode(activePath, fsCtx);
    const savedContent = activeNode?.content ?? '';

    const [draftContent, setDraftContent] = useState(savedContent);
    const [bottomTab, setBottomTab] = useState<BottomTabId>('output');
    const [confirmResetOpen, setConfirmResetOpen] = useState(false);
    const [monacoConfigured, setMonacoConfigured] = useState(false);
    const [runtimeSnapshot, setRuntimeSnapshot] = useState<PythonControllerSnapshot>(() =>
        getSharedPythonController().getSnapshot(),
    );
    const [lastExecResult, setLastExecResult] = useState<PythonExecutionResult | null>(null);

    const editorRef = useRef<MonacoNs.editor.IStandaloneCodeEditor | null>(null);
    const monacoRef = useRef<typeof MonacoNs | null>(null);
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const activeExercise = useMemo(() => {
        const direct = getPythonExerciseByFilePath(activePath);
        if (direct) return direct;
        if (activeNode?.questId) {
            const byMission = PYTHON_EXERCISE_LIST.find(
                (ex) => ex.missionId === activeNode.questId,
            );
            if (byMission) return byMission;
        }
        return PYTHON_EXERCISE_LIST[0];
    }, [activePath, activeNode]);

    const exerciseProgress = pythonExercises[activeExercise.exerciseId];
    const mentorHints = MENTOR_HINTS_BY_MISSION[activeExercise.missionId] ?? [];
    const unlockedHintLevel = exerciseProgress?.unlockedHintLevel ?? 0;

    useEffect(() => {
        const controller = getSharedPythonController();
        return controller.subscribe((snap) => {
            setRuntimeSnapshot(snap);
        });
    }, []);

    useEffect(() => {
        let mounted = true;
        Promise.all([import('@monaco-editor/react'), import('monaco-editor')])
            .then(([{ loader }, monaco]) => {
                if (
                    typeof window !== 'undefined' &&
                    !(window as unknown as { MonacoEnvironment?: unknown }).MonacoEnvironment
                ) {
                    (
                        window as unknown as {
                            MonacoEnvironment: { getWorker: () => Worker };
                        }
                    ).MonacoEnvironment = {
                        getWorker: () =>
                            new Worker(
                                URL.createObjectURL(
                                    new Blob(['self.onmessage = function() {};'], {
                                        type: 'text/javascript',
                                    }),
                                ),
                            ),
                    };
                }
                loader.config({ monaco });
                monacoRef.current = monaco;
                if (mounted) setMonacoConfigured(true);
            })
            .catch(() => {
                if (mounted) setMonacoConfigured(true);
            });
        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (initialFilePath) {
            const node = VirtualFileSystem.getNode(initialFilePath, fsCtx);
            if (node?.kind === 'file') {
                setActivePath(node.path);
                setDraftContent(node.content ?? '');
                setConfirmResetOpen(false);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialFilePath]);

    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    // Sync Monaco error markers whenever execution result changes.
    useEffect(() => {
        const editor = editorRef.current;
        const monaco = monacoRef.current;
        const model = editor?.getModel();
        if (!editor || !monaco || !model) return;

        const exc = lastExecResult?.exception;
        if (exc && exc.line && activeNode?.extension === 'py') {
            const lineNum = Math.max(1, Math.min(model.getLineCount(), exc.line));
            const maxCol = model.getLineMaxColumn(lineNum);
            monaco.editor.setModelMarkers(model, 'trace-pyodide', [
                {
                    startLineNumber: lineNum,
                    startColumn: exc.column ?? 1,
                    endLineNumber: lineNum,
                    endColumn: maxCol,
                    message: `${exc.type}: ${exc.message}`,
                    severity: monaco.MarkerSeverity.Error,
                },
            ]);
            editor.revealLineInCenter(lineNum);
        } else {
            monaco.editor.setModelMarkers(model, 'trace-pyodide', []);
        }
    }, [lastExecResult, activeNode?.extension]);

    const clearDebounce = () => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = null;
        }
    };

    const handleEditorChange = (val: string | undefined) => {
        if (!activeNode || activeNode.readOnly) return;
        const nextCode = val ?? '';
        setDraftContent(nextCode);
        setConfirmResetOpen(false);
        invalidateExerciseValidation(activeNode.path, nextCode);

        clearDebounce();
        const targetPath = activeNode.path;
        debounceTimerRef.current = setTimeout(() => {
            saveVirtualFileEdit(targetPath, nextCode, workstationId, true);
        }, 1200);
    };

    const handleSwitchTab = (path: string) => {
        clearDebounce();
        const node = VirtualFileSystem.getNode(path, fsCtx);
        if (!node) return;
        setActivePath(path);
        setDraftContent(node.content ?? '');
        setConfirmResetOpen(false);
    };

    const isDirty = activeNode ? !activeNode.readOnly && draftContent !== savedContent : false;

    const handleSave = useCallback(() => {
        clearDebounce();
        if (!activeNode || activeNode.readOnly) return;
        saveVirtualFileEdit(activeNode.path, draftContent, workstationId, false);
    }, [activeNode, draftContent, saveVirtualFileEdit, workstationId]);

    const handleConfirmReset = () => {
        clearDebounce();
        if (!activeNode || activeNode.readOnly) return;
        resetVirtualFileEdit(activeNode.path);
        const orig = VIRTUAL_FILES_CATALOG.find((f) => f.path === activeNode.path)?.content ?? '';
        setDraftContent(orig);
        setConfirmResetOpen(false);
        setLastExecResult(null);
    };

    const buildVirtualWorkspacePayload = useCallback((): Record<string, string> => {
        const allowed: Record<string, string> = {};
        for (const file of workspaceFiles) {
            if (file.extension === 'csv' || file.extension === 'json' || file.extension === 'md') {
                const relativeName = file.path.replace('/home/intern/', '');
                const resolved = VirtualFileSystem.getNode(file.path, fsCtx);
                if (resolved?.content !== undefined) {
                    allowed[relativeName] = resolved.content;
                }
            }
        }
        return allowed;
    }, [workspaceFiles, fsCtx]);

    const getExecutableCodeForExercise = useCallback((): {
        code: string;
        filePath: string;
    } => {
        if (activeNode && activeNode.extension === 'py') {
            return { code: draftContent, filePath: activeNode.path };
        }
        const entryNode = VirtualFileSystem.getNode(activeExercise.entryFilePath, fsCtx);
        return {
            code:
                entryNode?.content ??
                activeExercise.starterFiles[activeExercise.entryFilePath] ??
                '',
            filePath: activeExercise.entryFilePath,
        };
    }, [activeNode, draftContent, activeExercise, fsCtx]);

    const isRunning = runtimeSnapshot.state === 'running' || runtimeSnapshot.state === 'loading';

    const handleRunProgram = useCallback(async () => {
        clearDebounce();
        if (isRunning) return;
        if (activeNode && !activeNode.readOnly) {
            saveVirtualFileEdit(activeNode.path, draftContent, workstationId, true);
        }
        const { code } = getExecutableCodeForExercise();
        const controller = getSharedPythonController();
        const result = await controller.execute({
            requestId: nextPythonRequestId('run'),
            sourceCode: code,
            missionId: activeExercise.missionId,
            mode: 'run',
            allowedVirtualFiles: buildVirtualWorkspacePayload(),
        });
        setLastExecResult(result);
        recordPythonRunResult(activeExercise.exerciseId, Boolean(result.exception));
        if (result.exception) {
            setBottomTab('errors');
        } else {
            setBottomTab('output');
        }
    }, [
        activeExercise,
        activeNode,
        buildVirtualWorkspacePayload,
        draftContent,
        getExecutableCodeForExercise,
        isRunning,
        recordPythonRunResult,
        saveVirtualFileEdit,
        workstationId,
    ]);

    const handleRunTests = useCallback(async () => {
        clearDebounce();
        if (isRunning) return;
        if (activeNode && !activeNode.readOnly) {
            saveVirtualFileEdit(activeNode.path, draftContent, workstationId, true);
        }
        const { code } = getExecutableCodeForExercise();
        const controller = getSharedPythonController();
        const result = await controller.execute({
            requestId: nextPythonRequestId('test'),
            sourceCode: code,
            missionId: activeExercise.missionId,
            mode: 'test',
            testCases: activeExercise.testCases,
            allowedVirtualFiles: buildVirtualWorkspacePayload(),
        });
        setLastExecResult(result);

        const passedCount = result.testResults.filter((r) => r.passed).length;
        setExerciseTestResult(activeExercise.exerciseId, code, {
            passedCount,
            totalCount: activeExercise.testCases.length,
            allPassed: result.allTestsPassed,
            codeHash: result.codeHash,
            testedAt: new Date().toISOString(),
            results: result.testResults.map((r) => ({
                id: r.id,
                title: r.title,
                passed: r.passed,
                expectedSummary: r.expectedSummary,
                actualSummary: r.actualSummary,
                errorMessage: r.errorMessage,
            })),
        });

        if (result.exception) {
            setBottomTab('errors');
        } else {
            setBottomTab('tests');
        }
    }, [
        activeExercise,
        activeNode,
        buildVirtualWorkspacePayload,
        draftContent,
        getExecutableCodeForExercise,
        isRunning,
        saveVirtualFileEdit,
        setExerciseTestResult,
        workstationId,
    ]);

    const handleStop = () => {
        getSharedPythonController().cancelExecution();
    };

    const monacoLang =
        activeNode?.extension === 'py'
            ? 'python'
            : activeNode?.extension === 'md'
              ? 'markdown'
              : activeNode?.extension === 'json'
                ? 'json'
                : 'plaintext';

    const currentCodeHash = hashPythonSource(
        activeNode?.path === activeExercise.entryFilePath
            ? draftContent
            : (VirtualFileSystem.getNode(activeExercise.entryFilePath, fsCtx)?.content ?? ''),
    );

    const isStaleValidation =
        exerciseProgress?.validationStatus === 'stale' ||
        (exerciseProgress?.validationStatus === 'passed' &&
            exerciseProgress.validatedCodeHash !== currentCodeHash);

    const isSubmitted = submittedMissions.includes(activeExercise.missionId);

    const runtimeLabel = (() => {
        switch (runtimeSnapshot.state) {
            case 'uninitialized':
                return 'Python Idle (Lazy Load)';
            case 'loading':
                return `Loading Pyodide ${runtimeSnapshot.loadingProgress}%`;
            case 'ready':
                return 'Pyodide Ready';
            case 'running':
                return 'Executing in Sandbox...';
            case 'completed':
                return 'Run Completed';
            case 'failed':
                return 'Exception / Failed';
            case 'timed_out':
                return 'Timed Out (Reset)';
            case 'cancelled':
                return 'Stopped by User';
        }
    })();

    const displayedTestResults =
        lastExecResult?.mode === 'test' && lastExecResult.testResults.length > 0
            ? lastExecResult.testResults
            : (exerciseProgress?.lastTestSummary?.results ?? []);

    const kbLinks = useMemo(() => {
        const ids = lastExecResult?.exception?.recommendedKbIds?.length
            ? lastExecResult.exception.recommendedKbIds
            : activeExercise.relatedKbIds;
        return KNOWLEDGE_BASE_ARTICLES.filter((a) => ids.includes(a.id));
    }, [lastExecResult, activeExercise]);

    return (
        <div
            data-testid="trace-os-code-studio"
            className="flex h-full min-h-0 flex-col bg-midnight text-cream"
            onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 's') {
                    e.preventDefault();
                    handleSave();
                } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'Enter') {
                    e.preventDefault();
                    handleRunTests();
                } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleRunProgram();
                }
            }}
        >
            {/* Top Bar: Tabs + Execution Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/15 bg-slate/85 px-3 py-1.5">
                <div className="flex flex-wrap items-center gap-1">
                    {workspaceFiles.map((file) => {
                        const selected = file.path === activePath;
                        return (
                            <button
                                key={file.path}
                                type="button"
                                data-testid={`code-tab-${file.name}`}
                                onClick={() => handleSwitchTab(file.path)}
                                className={`flex items-center gap-1.5 border px-2 py-1 font-mono text-[11px] transition ${
                                    selected
                                        ? 'border-teal bg-midnight text-teal'
                                        : 'border-cream/15 bg-midnight/50 text-sand hover:border-teal/50'
                                }`}
                            >
                                <Code2 className="h-3 w-3" />
                                <span>{file.name}</span>
                                {file.readOnly && <Lock className="h-2.5 w-2.5 text-sand/60" />}
                                {selected && isDirty && (
                                    <span
                                        data-testid="code-unsaved-dot"
                                        className="h-2 w-2 rounded-full bg-amber"
                                        title="Unsaved edits"
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {/* Runtime status pill */}
                    <span
                        data-testid="python-runtime-status"
                        className={`flex items-center gap-1 border px-2 py-1 font-mono text-[10px] ${
                            runtimeSnapshot.state === 'running' ||
                            runtimeSnapshot.state === 'loading'
                                ? 'border-amber bg-amber/15 text-amber'
                                : runtimeSnapshot.state === 'failed' ||
                                    runtimeSnapshot.state === 'timed_out'
                                  ? 'border-red-400/50 bg-red-950/40 text-red-200'
                                  : 'border-teal/40 bg-midnight text-teal'
                        }`}
                    >
                        <Cpu className="h-3 w-3" />
                        {runtimeLabel}
                    </span>

                    <button
                        type="button"
                        data-testid="code-run-btn"
                        onClick={handleRunProgram}
                        disabled={isRunning}
                        title="Execute current script (Ctrl/Cmd + Enter)"
                        className="flex items-center gap-1 border border-teal bg-teal px-2.5 py-1 font-mono text-[11px] font-semibold text-midnight transition hover:border-cream hover:bg-cream disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Play className="h-3.5 w-3.5" />
                        Run
                    </button>

                    <button
                        type="button"
                        data-testid="code-run-tests-btn"
                        onClick={handleRunTests}
                        disabled={isRunning}
                        title="Validate behavioural mission test suite (Ctrl/Cmd + Shift + Enter)"
                        className="flex items-center gap-1 border border-amber bg-amber/20 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber transition hover:bg-amber hover:text-midnight disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <FlaskConical className="h-3.5 w-3.5" />
                        Run Tests
                    </button>

                    <button
                        type="button"
                        data-testid="code-stop-btn"
                        onClick={handleStop}
                        disabled={!isRunning}
                        title="Terminate running Python worker cleanly"
                        className="flex items-center gap-1 border border-red-400/50 bg-red-950/40 px-2 py-1 font-mono text-[11px] text-red-200 transition hover:bg-red-500 hover:text-midnight disabled:cursor-not-allowed disabled:opacity-35"
                    >
                        <Square className="h-3 w-3" />
                        Stop
                    </button>

                    {activeNode && !activeNode.readOnly && (
                        <>
                            <button
                                type="button"
                                data-testid="code-save-btn"
                                onClick={handleSave}
                                disabled={!isDirty}
                                className="flex items-center gap-1 border border-teal/50 bg-midnight px-2 py-1 font-mono text-[11px] text-teal transition hover:bg-teal hover:text-midnight disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <Save className="h-3.5 w-3.5" />
                                Save
                            </button>
                            <button
                                type="button"
                                data-testid="code-reset-btn"
                                onClick={() => setConfirmResetOpen((o) => !o)}
                                className="flex items-center gap-1 border border-cream/25 bg-midnight px-2 py-1 font-mono text-[11px] text-sand hover:border-amber hover:text-amber"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Reset
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Confirmation Banner for Code Reset */}
            {confirmResetOpen && (
                <div
                    data-testid="code-reset-confirm-bar"
                    className="flex flex-wrap items-center justify-between gap-2 border-b border-amber/40 bg-amber/15 px-3 py-1.5 font-mono text-[11px] text-cream"
                >
                    <span>
                        Restore starter code for{' '}
                        <strong className="text-amber">{activeNode?.name}</strong>? Your current
                        edits in this file will be replaced.
                    </span>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            data-testid="code-reset-confirm-btn"
                            onClick={handleConfirmReset}
                            className="border border-amber bg-amber px-2 py-0.5 font-semibold text-midnight"
                        >
                            Confirm Reset
                        </button>
                        <button
                            type="button"
                            onClick={() => setConfirmResetOpen(false)}
                            className="border border-cream/30 bg-midnight px-2 py-0.5 text-sand"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            {/* Main Editor + Compact Context Rail */}
            <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_255px]">
                <div className="flex min-h-0 flex-col border-b border-cream/15 lg:border-r lg:border-b-0">
                    {/* Monaco Editor */}
                    <div className="min-h-[175px] flex-1 bg-midnight">
                        {monacoConfigured ? (
                            <MonacoEditor
                                height="100%"
                                language={monacoLang}
                                theme="vs-dark"
                                value={draftContent}
                                onMount={(editor) => {
                                    editorRef.current = editor;
                                    const monaco = monacoRef.current;
                                    if (monaco) {
                                        editor.addCommand(
                                            monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyA,
                                            () => {
                                                const model = editor.getModel();
                                                if (model) {
                                                    editor.setSelection(model.getFullModelRange());
                                                }
                                            },
                                        );
                                    }
                                }}
                                onChange={handleEditorChange}
                                options={{
                                    readOnly: Boolean(activeNode?.readOnly),
                                    fontSize: settings.editorFontSize,
                                    minimap: { enabled: false },
                                    lineNumbers: 'on',
                                    scrollBeyondLastLine: false,
                                    automaticLayout: true,
                                    wordWrap: 'on',
                                    tabSize: 4,
                                }}
                            />
                        ) : (
                            <div className="flex h-full items-center justify-center font-mono text-xs text-teal">
                                Loading Monaco Editor...
                            </div>
                        )}
                    </div>

                    {/* Bottom Console / Diagnostics / Tests / Requirements / Mentor */}
                    <div className="flex h-48 shrink-0 flex-col border-t border-cream/15 bg-midnight/95">
                        <div className="flex flex-wrap items-center justify-between border-b border-cream/10 bg-slate/55 px-2 py-1">
                            <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                                <button
                                    type="button"
                                    data-testid="bottom-tab-output"
                                    onClick={() => setBottomTab('output')}
                                    className={`flex items-center gap-1 px-2 py-0.5 ${
                                        bottomTab === 'output'
                                            ? 'border-b-2 border-teal text-teal'
                                            : 'text-sand'
                                    }`}
                                >
                                    <Terminal className="h-3 w-3" />
                                    Output
                                </button>
                                <button
                                    type="button"
                                    data-testid="bottom-tab-errors"
                                    onClick={() => setBottomTab('errors')}
                                    className={`flex items-center gap-1 px-2 py-0.5 ${
                                        bottomTab === 'errors'
                                            ? 'border-b-2 border-red-300 text-red-200'
                                            : lastExecResult?.exception
                                              ? 'text-red-300'
                                              : 'text-sand'
                                    }`}
                                >
                                    <AlertTriangle className="h-3 w-3" />
                                    Errors{lastExecResult?.exception ? ' (1)' : ''}
                                </button>
                                <button
                                    type="button"
                                    data-testid="bottom-tab-tests"
                                    onClick={() => setBottomTab('tests')}
                                    className={`flex items-center gap-1 px-2 py-0.5 ${
                                        bottomTab === 'tests'
                                            ? 'border-b-2 border-amber text-amber'
                                            : 'text-sand'
                                    }`}
                                >
                                    <FlaskConical className="h-3 w-3" />
                                    Tests
                                    {exerciseProgress?.lastTestSummary
                                        ? ` (${exerciseProgress.lastTestSummary.passedCount}/${exerciseProgress.lastTestSummary.totalCount})`
                                        : ''}
                                </button>
                                <button
                                    type="button"
                                    data-testid="bottom-tab-requirements"
                                    onClick={() => setBottomTab('requirements')}
                                    className={`flex items-center gap-1 px-2 py-0.5 ${
                                        bottomTab === 'requirements'
                                            ? 'border-b-2 border-teal text-teal'
                                            : 'text-sand'
                                    }`}
                                >
                                    <ClipboardList className="h-3 w-3" />
                                    Requirements
                                </button>
                                <button
                                    type="button"
                                    data-testid="bottom-tab-mentor"
                                    onClick={() => setBottomTab('mentor')}
                                    className={`flex items-center gap-1 px-2 py-0.5 ${
                                        bottomTab === 'mentor'
                                            ? 'border-b-2 border-amber text-amber'
                                            : 'text-sand'
                                    }`}
                                >
                                    <HelpCircle className="h-3 w-3" />
                                    Mentor Guidance
                                </button>
                            </div>

                            {isStaleValidation && (
                                <span
                                    data-testid="stale-validation-badge"
                                    className="font-mono text-[10px] text-amber"
                                >
                                    Edited after pass — re-run Tests
                                </span>
                            )}
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-2.5 font-mono text-[11px] leading-relaxed">
                            {/* OUTPUT PANEL */}
                            {bottomTab === 'output' && (
                                <div data-testid="code-output-panel" className="space-y-1.5">
                                    {runtimeSnapshot.state === 'loading' && (
                                        <div className="border border-teal/40 bg-teal/10 p-2 text-teal">
                                            {runtimeSnapshot.loadingStage} (
                                            {runtimeSnapshot.loadingProgress}%)
                                        </div>
                                    )}
                                    {lastExecResult ? (
                                        <>
                                            <div className="flex items-center justify-between text-[10px] text-sand/80">
                                                <span>
                                                    Mode: {lastExecResult.mode.toUpperCase()} •
                                                    Status:{' '}
                                                    <strong className="text-cream">
                                                        {lastExecResult.status.toUpperCase()}
                                                    </strong>{' '}
                                                    ({lastExecResult.durationMs}ms)
                                                </span>
                                                {lastExecResult.outputTruncated && (
                                                    <span className="text-amber">
                                                        OUTPUT TRUNCATED (32 KB CAP)
                                                    </span>
                                                )}
                                            </div>
                                            {lastExecResult.stdout ? (
                                                <pre className="whitespace-pre-wrap text-grass">
                                                    {lastExecResult.stdout}
                                                </pre>
                                            ) : !lastExecResult.exception ? (
                                                <div className="text-sand/75">
                                                    (Program finished with no stdout output.)
                                                </div>
                                            ) : null}
                                            {lastExecResult.stderr && (
                                                <pre className="whitespace-pre-wrap text-red-300">
                                                    {lastExecResult.stderr}
                                                </pre>
                                            )}
                                            {lastExecResult.mode === 'run' &&
                                                !lastExecResult.exception && (
                                                    <div className="border-t border-cream/10 pt-1.5 text-[10px] text-sand/85">
                                                        Note: Running without errors shows your
                                                        script output, not assignment completion.
                                                        Click{' '}
                                                        <span className="text-amber">
                                                            Run Tests
                                                        </span>{' '}
                                                        to verify all behavioural edge cases.
                                                    </div>
                                                )}
                                        </>
                                    ) : (
                                        <div className="text-sand/80">
                                            Ready to execute genuine Python inside an isolated
                                            browser WebAssembly sandbox. Click{' '}
                                            <span className="text-teal">Run</span> to execute{' '}
                                            {activeNode?.name ?? 'script'}, or{' '}
                                            <span className="text-amber">Run Tests</span> to
                                            validate {activeExercise.code}.
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* ERRORS & DEBUGGING PANEL */}
                            {bottomTab === 'errors' && (
                                <div data-testid="code-error-panel" className="space-y-2">
                                    {lastExecResult?.exception ? (
                                        <>
                                            <div className="border border-red-400/40 bg-red-950/30 p-2">
                                                <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-red-200">
                                                    <span>
                                                        {lastExecResult.exception.friendlyTitle}
                                                    </span>
                                                    {lastExecResult.exception.line && (
                                                        <span className="border border-red-400/50 px-1.5 py-0.5 text-[10px]">
                                                            Line {lastExecResult.exception.line}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-1 font-sans text-xs text-cream">
                                                    {lastExecResult.exception.friendlyExplanation}
                                                </p>
                                            </div>
                                            <pre className="overflow-x-auto border border-cream/15 bg-midnight p-2 text-[10px] text-red-300">
                                                {lastExecResult.exception.traceback}
                                            </pre>
                                            <div className="flex flex-wrap items-center gap-2">
                                                {kbLinks.slice(0, 2).map((article) => (
                                                    <button
                                                        key={article.id}
                                                        type="button"
                                                        onClick={() =>
                                                            openApp('knowledge_base', {
                                                                articleId: article.id,
                                                            })
                                                        }
                                                        className="border border-teal/50 bg-slate px-2 py-0.5 text-[10px] text-teal hover:border-amber hover:text-amber"
                                                    >
                                                        Read KB: {article.topic}
                                                    </button>
                                                ))}
                                                <button
                                                    type="button"
                                                    onClick={() => setBottomTab('mentor')}
                                                    className="border border-amber/50 bg-slate px-2 py-0.5 text-[10px] text-amber hover:bg-amber hover:text-midnight"
                                                >
                                                    Ask Adrian for Guidance
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-sand/75">
                                            No exceptions reported on the latest execution.
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* BEHAVIOURAL TEST RESULTS PANEL */}
                            {bottomTab === 'tests' && (
                                <div data-testid="code-tests-panel" className="space-y-2">
                                    {displayedTestResults.length > 0 ? (
                                        <>
                                            <div className="flex flex-wrap items-center justify-between gap-2 border border-cream/15 bg-slate/45 px-2.5 py-1.5">
                                                <span
                                                    className={
                                                        !isStaleValidation &&
                                                        displayedTestResults.every((r) => r.passed)
                                                            ? 'font-semibold text-grass'
                                                            : 'font-semibold text-amber'
                                                    }
                                                >
                                                    {isStaleValidation
                                                        ? 'STALE RESULT — Re-run Tests after your recent edit'
                                                        : displayedTestResults.every(
                                                                (r) => r.passed,
                                                            )
                                                          ? `ALL BEHAVIOURAL TESTS PASSED (${displayedTestResults.length}/${displayedTestResults.length})`
                                                          : `${displayedTestResults.filter((r) => r.passed).length}/${displayedTestResults.length} Tests Passed`}
                                                </span>
                                                {!isStaleValidation &&
                                                    exerciseProgress?.validationStatus ===
                                                        'passed' &&
                                                    !isSubmitted && (
                                                        <button
                                                            type="button"
                                                            data-testid="goto-work-portal-submit"
                                                            onClick={() => openApp('work_portal')}
                                                            className="border border-teal bg-teal px-2 py-0.5 text-[10px] font-semibold text-midnight hover:bg-amber"
                                                        >
                                                            Ready: Submit in Work Portal
                                                        </button>
                                                    )}
                                            </div>

                                            <div className="space-y-1.5">
                                                {displayedTestResults.map((tc) => (
                                                    <div
                                                        key={tc.id}
                                                        className={`border p-2 ${
                                                            tc.passed
                                                                ? 'border-grass/35 bg-grass/10'
                                                                : 'border-red-400/40 bg-red-950/25'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <span className="flex items-center gap-1.5 font-semibold text-cream">
                                                                {tc.passed ? (
                                                                    <CheckCircle2 className="h-3.5 w-3.5 text-grass" />
                                                                ) : (
                                                                    <XCircle className="h-3.5 w-3.5 text-red-300" />
                                                                )}
                                                                {tc.title}
                                                            </span>
                                                            <span
                                                                className={
                                                                    tc.passed
                                                                        ? 'text-grass'
                                                                        : 'text-red-300'
                                                                }
                                                            >
                                                                {tc.passed ? 'PASS' : 'FAIL'}
                                                            </span>
                                                        </div>
                                                        {!tc.passed && (
                                                            <div className="mt-1 space-y-0.5 text-[10px] text-sand">
                                                                <div>
                                                                    Expected:{' '}
                                                                    <span className="text-cream">
                                                                        {tc.expectedSummary}
                                                                    </span>
                                                                </div>
                                                                <div>
                                                                    Actual:{' '}
                                                                    <span className="text-red-200">
                                                                        {tc.actualSummary}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-sand/80">
                                            Click <span className="text-amber">Run Tests</span> to
                                            validate{' '}
                                            <code>{activeExercise.expectedFunctionName}()</code>{' '}
                                            against all deterministic cases for{' '}
                                            {activeExercise.code}.
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* MISSION REQUIREMENTS PANEL */}
                            {bottomTab === 'requirements' && (
                                <div
                                    data-testid="code-requirements-panel"
                                    className="space-y-2 font-sans text-xs"
                                >
                                    <div className="font-mono text-[11px] text-teal">
                                        {activeExercise.functionSignature}
                                    </div>
                                    <ul className="list-disc space-y-1 pl-4 text-cream">
                                        {activeExercise.acceptanceRules.map((rule) => (
                                            <li key={rule}>{rule}</li>
                                        ))}
                                    </ul>
                                    <div className="border-t border-cream/10 pt-1.5 text-[11px] text-sand">
                                        Engineering Note: {activeExercise.engineeringNote}
                                    </div>
                                </div>
                            )}

                            {/* PROGRESSIVE MENTOR GUIDANCE PANEL */}
                            {bottomTab === 'mentor' && (
                                <div
                                    data-testid="code-mentor-panel"
                                    className="space-y-2 font-sans text-xs"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-pixel text-[9px] text-amber">
                                            PROGRESSIVE GUIDANCE ({unlockedHintLevel}/
                                            {mentorHints.length} REVEALED)
                                        </span>
                                        {unlockedHintLevel < mentorHints.length && (
                                            <button
                                                type="button"
                                                data-testid="mentor-reveal-hint-btn"
                                                onClick={() =>
                                                    unlockMentorHint(
                                                        activeExercise.exerciseId,
                                                        unlockedHintLevel + 1,
                                                    )
                                                }
                                                className="border border-amber bg-amber/20 px-2 py-0.5 font-mono text-[10px] text-amber hover:bg-amber hover:text-midnight"
                                            >
                                                Reveal Hint Level {unlockedHintLevel + 1}
                                            </button>
                                        )}
                                    </div>

                                    {unlockedHintLevel === 0 ? (
                                        <div className="border border-cream/15 bg-slate/40 p-2 text-sand">
                                            Need help from Adrian Cole or Maya Chen? Reveal hints
                                            step by step—starting from concept and root cause up to
                                            a reference solution.
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {mentorHints.slice(0, unlockedHintLevel).map((hint) => (
                                                <div
                                                    key={hint.level}
                                                    className="border border-teal/35 bg-slate/45 p-2"
                                                >
                                                    <div className="font-mono text-[10px] font-semibold text-teal">
                                                        {hint.title} • {hint.speaker}
                                                    </div>
                                                    <p className="mt-1 text-xs text-cream">
                                                        {hint.explanation}
                                                    </p>
                                                    {hint.codeSnippet && (
                                                        <pre className="mt-1.5 overflow-x-auto border border-cream/10 bg-midnight p-1.5 font-mono text-[10px] text-amber">
                                                            {hint.codeSnippet}
                                                        </pre>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Context Sidebar */}
                <aside className="flex min-h-0 flex-col justify-between overflow-y-auto bg-slate/45 p-3 text-xs">
                    <div className="space-y-3">
                        <div>
                            <div className="font-pixel text-[9px] text-amber">
                                {activeExercise.code} • {activeExercise.difficulty}
                            </div>
                            <div className="mt-1 font-semibold text-cream">
                                {activeExercise.title}
                            </div>
                            <p className="mt-1 leading-relaxed text-sand">
                                {activeExercise.workplaceProblem}
                            </p>
                        </div>

                        <div className="border border-cream/15 bg-midnight/85 p-2.5">
                            <div className="font-mono text-[10px] text-teal">VALIDATION STATUS</div>
                            <div className="mt-1 font-mono text-[11px]">
                                {isSubmitted ? (
                                    <span className="text-grass">SUBMITTED & VERIFIED</span>
                                ) : isStaleValidation ? (
                                    <span className="text-amber">STALE — RE-RUN TESTS</span>
                                ) : exerciseProgress?.validationStatus === 'passed' ? (
                                    <span className="text-grass">
                                        TESTS PASSED (
                                        {exerciseProgress.lastTestSummary?.passedCount}/
                                        {exerciseProgress.lastTestSummary?.totalCount})
                                    </span>
                                ) : exerciseProgress?.validationStatus === 'failed' ? (
                                    <span className="text-red-300">TESTS FAILED</span>
                                ) : (
                                    <span className="text-sand">NOT YET VALIDATED</span>
                                )}
                            </div>
                        </div>

                        <div className="border border-cream/15 bg-midnight/85 p-2.5">
                            <div className="font-mono text-[10px] text-sand/75">
                                LEARNING OBJECTIVES
                            </div>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-cream">
                                {activeExercise.learningObjectives.map((obj) => (
                                    <li key={obj}>{obj}</li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    <div className="mt-3 space-y-2 border-t border-cream/15 pt-2.5">
                        <button
                            type="button"
                            onClick={() => openApp('work_portal')}
                            className="flex w-full items-center justify-center gap-1.5 border border-amber bg-amber/15 px-2.5 py-1.5 font-mono text-[11px] text-amber hover:bg-amber hover:text-midnight"
                        >
                            <ClipboardList className="h-3.5 w-3.5" />
                            Open Work Portal
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                openApp('knowledge_base', {
                                    articleId:
                                        activeExercise.relatedKbIds[0] ?? 'kb_py_type_conversion',
                                })
                            }
                            className="flex w-full items-center justify-center gap-1.5 border border-teal/50 bg-slate px-2.5 py-1.5 font-mono text-[11px] text-teal hover:border-amber hover:text-amber"
                        >
                            <BookOpen className="h-3.5 w-3.5" />
                            Knowledge Base
                        </button>
                    </div>
                </aside>
            </div>
        </div>
    );
}
