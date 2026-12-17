'use client';

import { useState } from 'react';
import { CheckCircle2, Code2, Lock, Play, Shield, Terminal, Wrench } from 'lucide-react';
import { SOFTWARE_TOOL_DEFINITIONS } from '@/content/python/exercises/pythonExercises';
import { SECURITY_TOOL_DEFINITIONS } from '@/content/security/securityToolsCatalog';
import {
    getSharedPythonController,
    nextPythonRequestId,
} from '@/features/python-runtime/controller/PythonExecutionController';
import type { PythonExecutionResult } from '@/features/python-runtime/types/runtime';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import { useGameStore } from '@/stores/gameStore';
import type { ItemId, MissionId } from '@/types/game';

interface UnifiedToolPreview {
    kind: 'python' | 'security';
    toolId: string;
    itemId: ItemId;
    name: string;
    description: string;
    sourceMissionId: MissionId;
    version: string;
    inputSchema: string;
    outputSchema: string;
    entryFilePath?: string;
}

export function ToolboxApp({ initialToolId }: { initialToolId?: string }) {
    const career = useGameStore((s) => s.career);
    const softwareTools = useGameStore((s) => s.softwareTools);
    const inventory = useGameStore((s) => s.inventory);
    const recordToolExecution = useGameStore((s) => s.recordToolExecution);
    const openApp = useTraceOsStore((s) => s.openApp);

    const unifiedDefs: UnifiedToolPreview[] =
        career === 'cybersecurity_engineer'
            ? Object.values(SECURITY_TOOL_DEFINITIONS).map((d) => ({
                  kind: 'security' as const,
                  toolId: d.toolId,
                  itemId: d.itemId,
                  name: d.name,
                  description: d.description,
                  sourceMissionId: d.sourceMissionId,
                  version: d.version,
                  inputSchema: d.inputSchema,
                  outputSchema: d.outputSchema,
              }))
            : Object.values(SOFTWARE_TOOL_DEFINITIONS).map((d) => ({
                  kind: 'python' as const,
                  toolId: d.toolId,
                  itemId: d.itemId,
                  name: d.name,
                  description: d.description,
                  sourceMissionId: d.sourceMissionId,
                  version: d.version,
                  inputSchema: d.inputSchema,
                  outputSchema: d.outputSchema,
                  entryFilePath: d.entryFilePath,
              }));

    const firstUnlocked = unifiedDefs.find((d) => Boolean(softwareTools[d.toolId]));
    const [selectedToolId, setSelectedToolId] = useState(
        initialToolId && unifiedDefs.some((d) => d.toolId === initialToolId)
            ? initialToolId
            : (firstUnlocked?.toolId ?? unifiedDefs[0].toolId),
    );

    const selectedDef = unifiedDefs.find((d) => d.toolId === selectedToolId) ?? unifiedDefs[0];
    const unlockedRecord = softwareTools[selectedDef.toolId];
    const hasInventoryItem = inventory.some((slot) => slot.itemId === selectedDef.itemId);

    const pyToolDef =
        selectedDef.kind === 'python' ? SOFTWARE_TOOL_DEFINITIONS[selectedDef.toolId] : undefined;
    const secToolDef =
        selectedDef.kind === 'security' ? SECURITY_TOOL_DEFINITIONS[selectedDef.toolId] : undefined;

    const presetOptions = pyToolDef?.datasetPresets ?? secToolDef?.presets ?? [];

    const [selectedPresetId, setSelectedPresetId] = useState(presetOptions[0]?.id ?? '');
    const [activeTab, setActiveTab] = useState<'run' | 'source'>('run');
    const [running, setRunning] = useState(false);
    const [runResult, setRunResult] = useState<PythonExecutionResult | null>(null);
    const [secFindings, setSecFindings] = useState<string[] | null>(null);

    const handleSelectTool = (toolId: string) => {
        const nextPy = SOFTWARE_TOOL_DEFINITIONS[toolId];
        const nextSec = SECURITY_TOOL_DEFINITIONS[toolId];
        const nextPresets = nextPy?.datasetPresets ?? nextSec?.presets ?? [];
        setSelectedToolId(toolId);
        setSelectedPresetId(nextPresets[0]?.id ?? '');
        setRunResult(null);
        setSecFindings(null);
    };

    const activePyPreset =
        pyToolDef?.datasetPresets.find((p) => p.id === selectedPresetId) ??
        pyToolDef?.datasetPresets[0];

    const activeSecPreset =
        secToolDef?.presets.find((p) => p.id === selectedPresetId) ?? secToolDef?.presets[0];

    const handleRunTool = async () => {
        if (!unlockedRecord || running) return;
        if (selectedDef.kind === 'security' && activeSecPreset) {
            setSecFindings(activeSecPreset.findings);
            recordToolExecution(
                unlockedRecord.toolId,
                `${activeSecPreset.label}: ${activeSecPreset.summaryOutput}`,
            );
            return;
        }

        if (!activePyPreset) return;
        setRunning(true);
        try {
            const controller = getSharedPythonController();
            const result = await controller.execute({
                requestId: nextPythonRequestId('tool'),
                sourceCode: unlockedRecord.sourceSnapshot,
                missionId: unlockedRecord.sourceMissionId,
                entryFunctionName: unlockedRecord.entryFunctionName,
                syntheticInput: activePyPreset.syntheticInput,
                mode: 'tool',
                timeoutMs: 3500,
            });
            setRunResult(result);
            if (result.status === 'completed') {
                recordToolExecution(
                    unlockedRecord.toolId,
                    `${activePyPreset.label}: ${JSON.stringify(result.returnValue)}`,
                );
            }
        } finally {
            setRunning(false);
        }
    };

    return (
        <div
            data-testid="trace-os-toolbox"
            className="grid h-full min-h-0 grid-cols-1 bg-midnight/85 text-cream md:grid-cols-[260px_1fr]"
        >
            {/* Tool List */}
            <div className="min-h-0 overflow-y-auto border-b border-cream/15 bg-midnight p-3 md:border-r md:border-b-0">
                <div className="mb-2 flex items-center gap-1.5 font-pixel text-[9px] text-amber">
                    <Wrench className="h-3.5 w-3.5" />
                    SOFTWARE EQUIPMENT
                </div>
                <p className="mb-3 font-mono text-[10px] text-sand/80">
                    {career === 'cybersecurity_engineer'
                        ? 'Defensive forensic & audit utilities unlocked from Security Center assignments.'
                        : 'Verified Python implementations executed inside the isolated browser runtime.'}
                </p>

                <div className="space-y-2">
                    {unifiedDefs.map((def) => {
                        const record = softwareTools[def.toolId];
                        const isSelected = selectedDef.toolId === def.toolId;
                        return (
                            <button
                                key={def.toolId}
                                type="button"
                                data-testid={`toolbox-item-${def.toolId}`}
                                onClick={() => handleSelectTool(def.toolId)}
                                className={`w-full border p-2.5 text-left transition ${
                                    isSelected
                                        ? 'border-teal bg-slate text-cream'
                                        : 'border-cream/15 bg-midnight/70 text-cream/85 hover:border-teal/50'
                                }`}
                            >
                                <div className="flex items-center justify-between font-mono text-[10px]">
                                    <span className="text-amber">
                                        {def.sourceMissionId.toUpperCase()}
                                    </span>
                                    {record ? (
                                        <span className="flex items-center gap-1 text-grass">
                                            <CheckCircle2 className="h-3 w-3" />v{record.version}
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-1 text-sand/60">
                                            <Lock className="h-3 w-3" /> LOCKED
                                        </span>
                                    )}
                                </div>
                                <div className="mt-1 text-xs font-semibold">{def.name}</div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Tool Detail & Runner */}
            <div className="flex min-h-0 flex-col overflow-y-auto p-4">
                <div className="border-b border-cream/15 pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="font-pixel text-sm text-teal">{selectedDef.name}</h3>
                            <p className="mt-1 text-xs leading-relaxed text-sand">
                                {selectedDef.description}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {unlockedRecord &&
                            selectedDef.kind === 'python' &&
                            selectedDef.entryFilePath ? (
                                <button
                                    type="button"
                                    data-testid="toolbox-open-code-btn"
                                    onClick={() =>
                                        openApp('code_studio', {
                                            filePath: selectedDef.entryFilePath,
                                        })
                                    }
                                    className="flex items-center gap-1.5 border border-cream/30 bg-slate px-2.5 py-1.5 font-mono text-[11px] text-cream hover:border-teal hover:text-teal"
                                >
                                    <Code2 className="h-3.5 w-3.5" />
                                    Inspect in Code Studio
                                </button>
                            ) : null}
                            {unlockedRecord && selectedDef.kind === 'security' ? (
                                <button
                                    type="button"
                                    onClick={() => openApp('security_center')}
                                    className="flex items-center gap-1.5 border border-cream/30 bg-slate px-2.5 py-1.5 font-mono text-[11px] text-cream hover:border-amber hover:text-amber"
                                >
                                    <Shield className="h-3.5 w-3.5" />
                                    Open Security Center
                                </button>
                            ) : null}
                        </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <div className="border border-cream/15 bg-slate/50 p-2 font-mono text-[10px]">
                            <div className="text-sand/70">SOURCE MISSION</div>
                            <div className="mt-0.5 text-amber">
                                {selectedDef.sourceMissionId.toUpperCase()} • v
                                {unlockedRecord?.version ?? selectedDef.version}
                            </div>
                        </div>
                        <div className="border border-cream/15 bg-slate/50 p-2 font-mono text-[10px]">
                            <div className="text-sand/70">INPUT SCHEMA</div>
                            <div className="mt-0.5 text-cream">{selectedDef.inputSchema}</div>
                        </div>
                        <div className="border border-cream/15 bg-slate/50 p-2 font-mono text-[10px]">
                            <div className="text-sand/70">OUTPUT SCHEMA</div>
                            <div className="mt-0.5 text-cream">{selectedDef.outputSchema}</div>
                        </div>
                    </div>
                </div>

                {!unlockedRecord ? (
                    <div className="mt-4 border border-amber/40 bg-amber/10 p-4 text-xs text-sand">
                        <div className="flex items-center gap-2 font-pixel text-[10px] text-amber">
                            <Lock className="h-4 w-4" />
                            LOCKED SOFTWARE PREVIEW
                        </div>
                        <p className="mt-2 leading-relaxed">
                            Complete and submit mission{' '}
                            <span className="font-mono text-amber">
                                {selectedDef.sourceMissionId.toUpperCase()}
                            </span>{' '}
                            to unlock {selectedDef.name}.
                        </p>
                    </div>
                ) : (
                    <div className="mt-3 flex min-h-0 flex-1 flex-col space-y-3">
                        <div className="flex items-center justify-between border-b border-cream/15 pb-2">
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    data-testid="toolbox-tab-run"
                                    onClick={() => setActiveTab('run')}
                                    className={`border px-2.5 py-1 font-mono text-[11px] ${
                                        activeTab === 'run'
                                            ? 'border-teal bg-teal/20 text-teal'
                                            : 'border-cream/20 bg-slate/40 text-sand'
                                    }`}
                                >
                                    Run on Synthetic Dataset
                                </button>
                                <button
                                    type="button"
                                    data-testid="toolbox-tab-source"
                                    onClick={() => setActiveTab('source')}
                                    className={`border px-2.5 py-1 font-mono text-[11px] ${
                                        activeTab === 'source'
                                            ? 'border-teal bg-teal/20 text-teal'
                                            : 'border-cream/20 bg-slate/40 text-sand'
                                    }`}
                                >
                                    Validated Snapshot / Spec
                                </button>
                            </div>
                            <span className="font-mono text-[10px] text-grass">
                                Inventory Synced: {hasInventoryItem ? 'Yes' : 'Tool Record'} •{' '}
                                {unlockedRecord.validationStatus}
                            </span>
                        </div>

                        {activeTab === 'run' ? (
                            <div className="space-y-3">
                                <div className="border border-cream/15 bg-slate/45 p-3">
                                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                        <label
                                            htmlFor="toolbox-dataset-select"
                                            className="font-pixel text-[9px] text-amber"
                                        >
                                            APPROVED SYNTHETIC DATASET
                                        </label>
                                        <button
                                            type="button"
                                            data-testid="toolbox-run-btn"
                                            onClick={handleRunTool}
                                            disabled={running}
                                            className="flex items-center gap-1.5 border border-teal bg-teal px-3 py-1 font-pixel text-[10px] text-midnight transition hover:border-amber hover:bg-amber disabled:opacity-50"
                                        >
                                            <Play className="h-3.5 w-3.5" />
                                            {running ? 'RUNNING IN SANDBOX...' : 'RUN TOOL'}
                                        </button>
                                    </div>
                                    <select
                                        id="toolbox-dataset-select"
                                        value={activePyPreset?.id ?? activeSecPreset?.id ?? ''}
                                        onChange={(e) => setSelectedPresetId(e.target.value)}
                                        className="w-full border border-cream/20 bg-midnight px-2.5 py-1.5 font-mono text-xs text-cream"
                                    >
                                        {presetOptions.map((preset) => (
                                            <option key={preset.id} value={preset.id}>
                                                {preset.label}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="mt-1.5 font-mono text-[11px] text-sand">
                                        {activePyPreset?.description ??
                                            activeSecPreset?.description}
                                    </p>
                                </div>

                                {activePyPreset && (
                                    <div className="border border-cream/15 bg-midnight p-3">
                                        <div className="mb-1 font-mono text-[10px] text-sand/70">
                                            INPUT ARGUMENTS (SYNTHETIC)
                                        </div>
                                        <pre className="max-h-28 overflow-auto font-mono text-[11px] text-sand">
                                            {JSON.stringify(activePyPreset.syntheticInput, null, 2)}
                                        </pre>
                                    </div>
                                )}

                                <div
                                    data-testid="toolbox-result-panel"
                                    className="border border-cream/15 bg-midnight p-3"
                                >
                                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px]">
                                        <span className="flex items-center gap-1.5 text-teal">
                                            <Terminal className="h-3.5 w-3.5" />
                                            ISOLATED EXECUTION OUTPUT
                                        </span>
                                        {runResult && (
                                            <span className="text-sand">
                                                {runResult.status.toUpperCase()} •{' '}
                                                {runResult.durationMs}ms
                                            </span>
                                        )}
                                    </div>

                                    {selectedDef.kind === 'security' && secFindings ? (
                                        <ul className="list-disc space-y-1 pl-4 font-mono text-xs text-grass">
                                            {secFindings.map((line) => (
                                                <li key={line}>{line}</li>
                                            ))}
                                        </ul>
                                    ) : runResult ? (
                                        <div className="space-y-2 font-mono text-xs">
                                            {runResult.exception ? (
                                                <div className="border border-red-400/40 bg-red-950/30 p-2 text-red-200">
                                                    {runResult.exception.type}:{' '}
                                                    {runResult.exception.message}
                                                </div>
                                            ) : (
                                                <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-grass">
                                                    {JSON.stringify(runResult.returnValue, null, 2)}
                                                </pre>
                                            )}
                                            {runResult.stdout.trim() && (
                                                <pre className="border-t border-cream/10 pt-2 text-[11px] text-sand">
                                                    {runResult.stdout}
                                                </pre>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="font-mono text-[11px] text-sand/70">
                                            {unlockedRecord.lastRunSummary
                                                ? `Last run: ${unlockedRecord.lastRunSummary}`
                                                : 'Select a synthetic dataset and click RUN TOOL to execute cleanly.'}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div
                                data-testid="toolbox-source-viewer"
                                className="border border-cream/15 bg-midnight p-3"
                            >
                                <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-sand">
                                    <span>
                                        Validated Snapshot ({unlockedRecord.entryFunctionName})
                                    </span>
                                    <span>Unlocked: {unlockedRecord.unlockedAt.slice(0, 10)}</span>
                                </div>
                                <pre className="max-h-64 overflow-auto font-mono text-xs leading-relaxed text-cream">
                                    {unlockedRecord.sourceSnapshot}
                                </pre>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
