'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Network, Server, Shield, ShieldCheck } from 'lucide-react';
import {
    SEC_003_INITIAL_FIREWALL_RULES,
    SEC_003_TOPOLOGY_NODES,
} from '@/content/security/incidentsCatalog';
import type { NetworkSimulationCheckResult } from '@/features/security-sim/types/securitySim';
import { useGameStore } from '@/stores/gameStore';

export function NetworkLabApp() {
    const firewallRuleOverrides = useGameStore((s) => s.firewallRuleOverrides);
    const updateFirewallRule = useGameStore((s) => s.updateFirewallRule);
    const verifySec003Segmentation = useGameStore((s) => s.verifySec003Segmentation);
    const collectEvidence = useGameStore((s) => s.collectEvidence);
    const collectedEvidence = useGameStore((s) => s.collectedEvidence);

    const [selectedNodeId, setSelectedNodeId] = useState<string>('node_legacy_archive');
    const [simResult, setSimResult] = useState<NetworkSimulationCheckResult | null>(null);

    const effectiveRules = useMemo(
        () =>
            SEC_003_INITIAL_FIREWALL_RULES.map((rule) => {
                const ov = firewallRuleOverrides[rule.id];
                return ov ? { ...rule, action: ov.action } : rule;
            }),
        [firewallRuleOverrides],
    );

    const selectedNode =
        SEC_003_TOPOLOGY_NODES.find((n) => n.id === selectedNodeId) ?? SEC_003_TOPOLOGY_NODES[0];

    const handleToggleRule = (ruleId: string, current: 'ALLOW' | 'DENY') => {
        updateFirewallRule(ruleId, current === 'ALLOW' ? 'DENY' : 'ALLOW');
        setSimResult(null);
    };

    const handleVerifyTopology = () => {
        collectEvidence('ev_sec003_topology');
        const res = verifySec003Segmentation();
        setSimResult(res);
    };

    const hasTopologyEvidence = collectedEvidence.some(
        (e) => e.evidenceId === 'ev_sec003_topology',
    );

    return (
        <div
            data-testid="trace-os-network-lab"
            className="flex h-full min-h-0 flex-col bg-midnight text-cream"
        >
            {/* Top Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal/35 bg-slate/75 px-3 py-1.5 font-mono text-[10px]">
                <span className="flex items-center gap-1.5 text-teal">
                    <Network className="h-3.5 w-3.5" />
                    SIMULATED INTERNAL TOPOLOGY — Offline predefined infrastructure only (zero real
                    network scans)
                </span>
                <button
                    type="button"
                    data-testid="netlab-collect-evidence-btn"
                    onClick={() => collectEvidence('ev_sec003_topology')}
                    disabled={hasTopologyEvidence}
                    className="border border-teal bg-midnight px-2 py-0.5 text-teal hover:border-amber hover:text-amber disabled:border-grass disabled:text-grass"
                >
                    {hasTopologyEvidence
                        ? 'Topology Evidence Pinned'
                        : 'Pin Legacy Exposure Evidence'}
                </button>
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1.2fr_1fr]">
                {/* Left Interactive Topology Canvas + Rule Editor */}
                <div className="flex min-h-0 flex-col overflow-y-auto border-b border-cream/15 p-3 lg:border-r lg:border-b-0">
                    <div className="mb-2 flex items-center justify-between">
                        <span className="font-pixel text-[9px] text-amber">
                            ACME LABS TRUST BOUNDARY DIAGRAM
                        </span>
                        <span className="font-mono text-[10px] text-sand">
                            Click any node to inspect IP, services &amp; status
                        </span>
                    </div>

                    <div className="relative border border-cream/20 bg-midnight/95 p-2">
                        <svg
                            viewBox="0 0 680 290"
                            className="h-56 w-full select-none font-mono"
                            aria-label="Simulated Corporate Network Topology"
                        >
                            {/* Trust zone divider */}
                            <rect
                                x="14"
                                y="180"
                                width="200"
                                height="96"
                                rx="4"
                                fill="#273B46"
                                fillOpacity="0.35"
                                stroke="#D7AC61"
                                strokeDasharray="5 4"
                            />
                            <text x="22" y="196" fill="#D7AC61" fontSize="9">
                                LEGACY DMZ (BLDG B)
                            </text>

                            {/* Edges */}
                            {effectiveRules.map((rule) => {
                                const from = SEC_003_TOPOLOGY_NODES.find(
                                    (n) => n.id === rule.fromNodeId,
                                );
                                const to = SEC_003_TOPOLOGY_NODES.find(
                                    (n) => n.id === rule.toNodeId,
                                );
                                if (!from || !to) return null;
                                const isDeny = rule.action === 'DENY';
                                const isRisk = !isDeny && rule.isRecommendedDeny;
                                return (
                                    <g key={rule.id}>
                                        <line
                                            x1={from.x + 55}
                                            y1={from.y + 20}
                                            x2={to.x + 55}
                                            y2={to.y + 20}
                                            stroke={
                                                isDeny ? '#81AD79' : isRisk ? '#D7AC61' : '#58B5A6'
                                            }
                                            strokeWidth={isRisk ? 2.5 : 1.75}
                                            strokeDasharray={isDeny ? '4 4' : undefined}
                                        />
                                    </g>
                                );
                            })}

                            {/* Nodes */}
                            {SEC_003_TOPOLOGY_NODES.map((node) => {
                                const selected = node.id === selectedNode.id;
                                const isLegacy = node.trustZone === 'legacy';
                                return (
                                    <g
                                        key={node.id}
                                        onClick={() => setSelectedNodeId(node.id)}
                                        className="cursor-pointer"
                                    >
                                        <rect
                                            x={node.x}
                                            y={node.y}
                                            width="115"
                                            height="42"
                                            rx="3"
                                            fill={selected ? '#273B46' : '#17252E'}
                                            stroke={
                                                selected
                                                    ? '#58B5A6'
                                                    : isLegacy
                                                      ? '#D7AC61'
                                                      : '#EEE7D5'
                                            }
                                            strokeWidth={selected ? 2.5 : 1}
                                        />
                                        <text
                                            x={node.x + 8}
                                            y={node.y + 16}
                                            fill="#EEE7D5"
                                            fontSize="9"
                                            fontWeight="bold"
                                        >
                                            {node.label.slice(0, 18)}
                                        </text>
                                        <text
                                            x={node.x + 8}
                                            y={node.y + 30}
                                            fill={isLegacy ? '#D7AC61' : '#58B5A6'}
                                            fontSize="8.5"
                                        >
                                            {node.ipAddress}
                                        </text>
                                    </g>
                                );
                            })}
                        </svg>
                    </div>

                    {/* Interactive Firewall Rules */}
                    <div className="mt-3">
                        <div className="mb-1.5 flex items-center justify-between">
                            <span className="font-pixel text-[9px] text-teal">
                                SIMULATED FIREWALL RULES
                            </span>
                            <button
                                type="button"
                                data-testid="netlab-verify-btn"
                                onClick={handleVerifyTopology}
                                className="flex items-center gap-1 border border-teal bg-teal px-2.5 py-1 font-pixel text-[9px] text-midnight hover:bg-amber"
                            >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                TEST POLICY SIMULATION
                            </button>
                        </div>

                        <div className="space-y-1.5 font-mono text-[11px]">
                            {effectiveRules.map((rule) => {
                                const fromLabel =
                                    SEC_003_TOPOLOGY_NODES.find((n) => n.id === rule.fromNodeId)
                                        ?.label ?? rule.fromNodeId;
                                const toLabel =
                                    SEC_003_TOPOLOGY_NODES.find((n) => n.id === rule.toNodeId)
                                        ?.label ?? rule.toNodeId;
                                return (
                                    <div
                                        key={rule.id}
                                        className="flex flex-wrap items-center justify-between gap-2 border border-cream/15 bg-slate/50 p-2"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="text-cream">
                                                {fromLabel} &rarr; {toLabel}{' '}
                                                <span className="text-sand">
                                                    ({rule.portLabel})
                                                </span>
                                            </div>
                                            <div className="text-[10px] text-sand/80">
                                                {rule.purpose}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            data-testid={`fw-toggle-${rule.id}`}
                                            onClick={() => handleToggleRule(rule.id, rule.action)}
                                            className={`border px-2.5 py-0.5 text-[10px] font-semibold ${
                                                rule.action === 'DENY'
                                                    ? 'border-grass bg-forest/30 text-grass'
                                                    : rule.isRecommendedDeny
                                                      ? 'border-amber bg-amber/20 text-amber'
                                                      : 'border-teal bg-teal/20 text-teal'
                                            }`}
                                        >
                                            {rule.action}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right Node Inspector & Simulation Results */}
                <div className="flex min-h-0 flex-col space-y-3 overflow-y-auto bg-slate/35 p-3">
                    <div className="border border-cream/15 bg-midnight/90 p-3">
                        <div className="flex items-center justify-between font-pixel text-[9px] text-amber">
                            <span className="flex items-center gap-1.5">
                                <Server className="h-3.5 w-3.5" />
                                DEVICE INSPECTOR
                            </span>
                            <span className="font-mono text-[10px] uppercase text-teal">
                                {selectedNode.trustZone}
                            </span>
                        </div>
                        <h3 className="mt-2 text-sm font-semibold text-cream">
                            {selectedNode.label}
                        </h3>
                        <div className="mt-1 space-y-1 font-mono text-[11px] text-sand">
                            <div>Address: {selectedNode.ipAddress}</div>
                            <div>Segment: {selectedNode.segment}</div>
                            <div>
                                Status:{' '}
                                <span
                                    className={
                                        selectedNode.status === 'decommissioned_but_reachable'
                                            ? 'text-amber'
                                            : 'text-grass'
                                    }
                                >
                                    {selectedNode.status}
                                </span>
                            </div>
                            <div>Services: {selectedNode.openServices.join(', ')}</div>
                        </div>
                        <p className="mt-2 border-t border-cream/15 pt-2 text-xs text-cream">
                            {selectedNode.notes}
                        </p>
                    </div>

                    {/* Simulation Verdict */}
                    <div
                        data-testid="netlab-sim-result"
                        className="border border-cream/15 bg-midnight/90 p-3 text-xs"
                    >
                        <div className="mb-2 flex items-center gap-1.5 font-pixel text-[9px] text-teal">
                            <Shield className="h-3.5 w-3.5" />
                            POLICY SIMULATION OUTCOME
                        </div>
                        {simResult ? (
                            <div className="space-y-2">
                                <div
                                    className={`border p-2 font-mono text-[11px] ${
                                        simResult.allPassed
                                            ? 'border-grass bg-forest/25 text-grass'
                                            : 'border-amber bg-amber/15 text-amber'
                                    }`}
                                >
                                    {simResult.summary}
                                </div>
                                {simResult.checks.map((chk) => (
                                    <div
                                        key={chk.id}
                                        className="flex items-start gap-2 border border-cream/10 bg-slate/45 p-2 text-[11px]"
                                    >
                                        {chk.passed ? (
                                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-grass" />
                                        ) : (
                                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                                        )}
                                        <div>
                                            <div className="font-semibold text-cream">
                                                {chk.label}
                                            </div>
                                            <div className="text-sand">{chk.detail}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="font-mono text-[11px] text-sand/80">
                                Toggle firewall rules to isolate decommissioned host ARCHIVE-MIRR-02
                                while keeping employee &amp; application paths active, then click
                                TEST POLICY SIMULATION.
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
