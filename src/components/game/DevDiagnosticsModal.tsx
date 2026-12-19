'use client';

import { useEffect, useState } from 'react';
import { Activity, RefreshCw, Server, X } from 'lucide-react';
import { CITIZEN_IDS } from '@/features/living-world/citizensCatalog';
import type { LivingWorldDiagnosticsSnapshot } from '@/features/living-world/types';
import { formatWorldClock } from '@/features/living-world/WorldClock';
import { useGameStore } from '@/stores/gameStore';

export function DevDiagnosticsModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const livingWorld = useGameStore((s) => s.livingWorld);
    const closeOverlay = useGameStore((s) => s.closeOverlay);

    const [diag, setDiag] = useState<LivingWorldDiagnosticsSnapshot | null>(null);
    const [loading, setLoading] = useState(false);

    const isDev = process.env.NODE_ENV === 'development';
    const isOpen = isDev && activeOverlay === 'dev_diagnostics';

    const fetchDiag = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/living-world/diagnostics', { cache: 'no-store' });
            if (res.ok) {
                const json = (await res.json()) as { diagnostics?: LivingWorldDiagnosticsSnapshot };
                if (json.diagnostics) setDiag(json.diagnostics);
            }
        } catch {
            // Ignore dev inspector fetch failure
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            void fetchDiag();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Development Simulation Inspector"
            data-testid="dev-diagnostics-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex max-h-[88vh] w-full max-w-4xl flex-col border-2 border-amber bg-[#1A2C37] p-5 text-cream shadow-2xl">
                <div className="mb-4 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div className="flex items-center gap-2.5">
                        <Server className="h-5 w-5 text-amber" />
                        <div>
                            <h2 className="font-pixel text-xs text-amber sm:text-sm">
                                DEV SIMULATION INSPECTOR
                            </h2>
                            <p className="mt-0.5 font-mono text-xs text-teal">
                                Clock: {formatWorldClock(livingWorld.clock)} • Development Only
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => void fetchDiag()}
                            className="flex items-center gap-1 border border-teal/60 bg-[#0F1B23] px-2.5 py-1 text-xs text-teal hover:border-amber"
                        >
                            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                            Refresh
                        </button>
                        <button
                            type="button"
                            onClick={closeOverlay}
                            aria-label="Close dev inspector"
                            className="border border-cream/35 bg-[#0F1B23] p-1.5 text-cream hover:border-amber"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto md:grid-cols-2">
                    <div className="space-y-3">
                        <div className="border border-cream/20 bg-[#0F1B23] p-3 text-xs">
                            <div className="mb-2 font-bold text-amber">
                                OLLAMA QUEUE &amp; METRICS
                            </div>
                            {diag ? (
                                <div className="grid grid-cols-2 gap-1.5 font-mono">
                                    <span>Model: {diag.configuredModel}</span>
                                    <span>Reachable: {String(diag.ollamaReachable)}</span>
                                    <span>Queue Len: {diag.queueLength}</span>
                                    <span>In Flight: {String(diag.inFlight)}</span>
                                    <span>Last Duration: {diag.lastDurationMs} ms</span>
                                    <span>Requests: {diag.totalRequests}</span>
                                    <span>Failures: {diag.modelFailures}</span>
                                    <span>Fallbacks: {diag.fallbackCount}</span>
                                    <span>Rejected: {diag.rejectedProposals}</span>
                                    <span>
                                        Tokens: {diag.lastPromptTokens}/{diag.lastEvalTokens}
                                    </span>
                                </div>
                            ) : (
                                <div className="text-sand">Diagnostics telemetry unavailable.</div>
                            )}
                        </div>

                        <div className="border border-cream/20 bg-[#0F1B23] p-3 text-xs">
                            <div className="mb-2 font-bold text-teal">AUTONOMOUS CITIZENS</div>
                            <div className="space-y-2">
                                {CITIZEN_IDS.map((id) => {
                                    const a = livingWorld.agents[id];
                                    return (
                                        <div
                                            key={id}
                                            className="border border-cream/10 bg-[#14232C] p-2"
                                        >
                                            <div className="flex justify-between font-semibold text-cream">
                                                <span>{a.name}</span>
                                                <span className="font-mono text-amber">
                                                    {a.currentLocation} ({a.balance} Cr)
                                                </span>
                                            </div>
                                            <div className="mt-0.5 text-sand">
                                                {a.currentActivity}
                                            </div>
                                            <div className="mt-0.5 font-mono text-[11px] text-teal">
                                                E:{a.energy} S:{a.stress} Mem:
                                                {a.recentMemories.length} Pending:
                                                {a.pendingDecisions.length}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="border border-cream/20 bg-[#0F1B23] p-3 text-xs">
                        <div className="mb-2 flex items-center gap-1.5 font-bold text-amber">
                            <Activity className="h-3.5 w-3.5" /> WORLD EVENT HISTORY (
                            {livingWorld.events.length})
                        </div>
                        <div className="space-y-2">
                            {livingWorld.events.map((ev) => (
                                <div
                                    key={ev.id}
                                    className="border border-cream/10 bg-[#14232C] p-2"
                                >
                                    <div className="flex justify-between font-semibold text-teal">
                                        <span>{ev.title}</span>
                                        <span className="font-mono text-sand">D{ev.day}</span>
                                    </div>
                                    <p className="mt-0.5 text-cream/90">{ev.summary}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
