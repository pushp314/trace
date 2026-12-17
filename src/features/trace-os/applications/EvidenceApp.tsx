'use client';

import { useState } from 'react';
import { Link2, NotebookPen, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { EVIDENCE_CATALOG } from '@/content/evidence/evidenceCatalog';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { useGameStore } from '@/stores/gameStore';

const RELIABILITY_STYLES: Record<string, { label: string; style: string }> = {
    direct_observation: {
        label: 'OBSERVED FACT / RECORD',
        style: 'border-grass/70 bg-forest/30 text-grass',
    },
    npc_statement: {
        label: 'WITNESS STATEMENT (UNVERIFIED)',
        style: 'border-amber/70 bg-amber/15 text-amber',
    },
    inference: {
        label: 'VERIFIED CONCLUSION',
        style: 'border-teal/70 bg-teal/15 text-teal',
    },
};

export function EvidenceApp() {
    const collectedEvidence = useGameStore((s) => s.collectedEvidence);
    const evidenceConnections = useGameStore((s) => s.evidenceConnections);
    const investigationNotes = useGameStore((s) => s.investigationNotes);
    const connectEvidence = useGameStore((s) => s.connectEvidence);
    const removeEvidenceConnection = useGameStore((s) => s.removeEvidenceConnection);
    const addInvestigationNote = useGameStore((s) => s.addInvestigationNote);

    const [caseFilter, setCaseFilter] = useState('ALL');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [linkAnchorId, setLinkAnchorId] = useState<string | null>(null);
    const [hypothesis, setHypothesis] = useState('');
    const [noteTitle, setNoteTitle] = useState('');
    const [noteBody, setNoteBody] = useState('');

    const items = collectedEvidence
        .map((rec) => ({ rec, def: EVIDENCE_CATALOG[rec.evidenceId] }))
        .filter((pair) => Boolean(pair.def));

    const caseNames = Array.from(new Set(items.map((i) => i.def.relatedCase)));
    const visibleItems =
        caseFilter === 'ALL' ? items : items.filter((i) => i.def.relatedCase === caseFilter);
    const selected = visibleItems.find((i) => i.def.id === selectedId) ?? visibleItems[0] ?? null;

    const handleCardClick = (evId: string) => {
        if (linkAnchorId && linkAnchorId !== evId) {
            const res = connectEvidence(linkAnchorId, evId, hypothesis);
            if (res.added) {
                setHypothesis('');
                setLinkAnchorId(null);
            }
            return;
        }
        setSelectedId(evId);
    };

    return (
        <div
            data-testid="trace-os-evidence-app"
            className="flex h-full min-h-0 flex-col bg-midnight/70 p-3 text-cream"
        >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                    {['ALL', ...caseNames].map((c) => (
                        <button
                            key={c}
                            type="button"
                            onClick={() => setCaseFilter(c)}
                            className={`border px-2 py-0.5 font-mono text-[11px] ${
                                caseFilter === c
                                    ? 'border-amber bg-amber text-midnight font-semibold'
                                    : 'border-cream/25 bg-slate text-cream'
                            }`}
                        >
                            {c === 'ALL' ? 'All Cases' : c}
                        </button>
                    ))}
                </div>
                <span className="font-mono text-[10px] text-sand">
                    Links = Player Hypotheses (not verified conclusions)
                </span>
            </div>

            <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto md:grid-cols-12">
                <div className="space-y-3 md:col-span-7">
                    <div className="grid gap-2 sm:grid-cols-2">
                        {visibleItems.map(({ def }) => {
                            const badge = RELIABILITY_STYLES[def.reliability];
                            const col = def.iconIndex % 8;
                            const row = Math.floor(def.iconIndex / 8);
                            return (
                                <button
                                    key={def.id}
                                    type="button"
                                    onClick={() => handleCardClick(def.id)}
                                    className={`border p-2.5 text-left ${
                                        linkAnchorId === def.id
                                            ? 'border-amber bg-amber/15 ring-1 ring-amber'
                                            : selected?.def.id === def.id
                                              ? 'border-teal bg-slate'
                                              : 'border-cream/20 bg-midnight/85 hover:border-teal/60'
                                    }`}
                                >
                                    <div className="flex items-start gap-2">
                                        <div
                                            aria-hidden="true"
                                            className="pixelated shrink-0 border border-cream/20 bg-slate"
                                            style={{
                                                width: '32px',
                                                height: '32px',
                                                backgroundImage: `url('${resolveAssetUrl('/assets/ui/trace-item-icons.png')}')`,
                                                backgroundPosition: `-${col * 32}px -${row * 32}px`,
                                                backgroundSize: '256px 128px',
                                            }}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="font-mono text-[9px] text-teal">
                                                {def.relatedCase}
                                            </div>
                                            <div className="text-xs font-semibold text-cream">
                                                {def.title}
                                            </div>
                                        </div>
                                    </div>
                                    <div
                                        className={`mt-1.5 inline-block border px-1.5 py-0.5 font-mono text-[9px] ${badge.style}`}
                                    >
                                        {badge.label}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    <div className="border border-cream/15 bg-midnight/90 p-2.5">
                        <div className="font-pixel text-[9px] text-amber">
                            HYPOTHESIS THREADS ({evidenceConnections.length})
                        </div>
                        <div className="mt-2 space-y-1.5">
                            {evidenceConnections.map((conn) => (
                                <div
                                    key={conn.id}
                                    className="flex items-start justify-between gap-2 border border-amber/35 bg-slate/50 p-2 text-[11px]"
                                >
                                    <div>
                                        <div className="font-mono text-amber">
                                            {EVIDENCE_CATALOG[conn.fromEvidenceId]?.title} ↔{' '}
                                            {EVIDENCE_CATALOG[conn.toEvidenceId]?.title}
                                        </div>
                                        <div className="text-cream/90">{conn.hypothesisNote}</div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeEvidenceConnection(conn.id)}
                                        className="text-sand hover:text-amber"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="space-y-3 md:col-span-5">
                    {selected && (
                        <div className="border border-teal/50 bg-midnight/90 p-3">
                            <h3 className="font-pixel text-xs text-amber">{selected.def.title}</h3>
                            <p className="mt-2 text-xs leading-relaxed text-cream/95">
                                {selected.def.description}
                            </p>
                            <div className="mt-2 font-mono text-[10px] text-sand">
                                Source: {selected.def.sourceNpcOrLocation}
                            </div>
                            {selected.def.reliability === 'npc_statement' && (
                                <div className="mt-2 flex items-start gap-1.5 border border-amber/50 bg-amber/10 p-2 text-[11px] text-amber">
                                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    <span>
                                        Unverified NPC statement—corroborate against logs or files.
                                    </span>
                                </div>
                            )}
                            <div className="mt-2.5 space-y-1.5 border-t border-cream/15 pt-2">
                                <input
                                    type="text"
                                    value={hypothesis}
                                    onChange={(e) => setHypothesis(e.target.value)}
                                    placeholder="Hypothesis note..."
                                    className="w-full border border-cream/25 bg-slate px-2 py-1 font-mono text-[11px] text-cream"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setLinkAnchorId(
                                            linkAnchorId === selected.def.id
                                                ? null
                                                : selected.def.id,
                                        )
                                    }
                                    className="flex w-full items-center justify-center gap-1 border border-teal bg-teal/20 py-1 font-mono text-[11px] text-teal hover:bg-teal hover:text-midnight"
                                >
                                    <Link2 className="h-3.5 w-3.5" />
                                    {linkAnchorId === selected.def.id
                                        ? 'Cancel Linking'
                                        : 'Connect Hypothesis'}
                                </button>
                            </div>
                        </div>
                    )}

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (
                                addInvestigationNote(
                                    caseFilter === 'ALL' ? 'Project MIRROR' : caseFilter,
                                    noteTitle,
                                    noteBody,
                                )
                            ) {
                                setNoteTitle('');
                                setNoteBody('');
                            }
                        }}
                        className="space-y-1.5 border border-cream/20 bg-midnight/90 p-3"
                    >
                        <div className="flex items-center gap-1 font-pixel text-[9px] text-teal">
                            <NotebookPen className="h-3.5 w-3.5" />
                            PERSONAL NOTES ({investigationNotes.length})
                        </div>
                        <input
                            type="text"
                            value={noteTitle}
                            onChange={(e) => setNoteTitle(e.target.value)}
                            placeholder="Note title..."
                            className="w-full border border-cream/25 bg-slate px-2 py-1 font-mono text-[11px] text-cream"
                        />
                        <textarea
                            rows={2}
                            value={noteBody}
                            onChange={(e) => setNoteBody(e.target.value)}
                            placeholder="Working deduction..."
                            className="w-full border border-cream/25 bg-slate px-2 py-1 font-mono text-[11px] text-cream"
                        />
                        <button
                            type="submit"
                            className="flex items-center gap-1 border border-amber bg-amber/20 px-2.5 py-1 font-mono text-[11px] text-amber hover:bg-amber hover:text-midnight"
                        >
                            <Plus className="h-3 w-3" /> Save Note
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
