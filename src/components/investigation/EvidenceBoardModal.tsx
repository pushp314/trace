'use client';

import { useState } from 'react';
import { FileSearch, Link2, NotebookPen, Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import { EVIDENCE_CATALOG } from '@/content/evidence/evidenceCatalog';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { useGameStore } from '@/stores/gameStore';

const RELIABILITY_BADGES: Record<string, { label: string; style: string }> = {
    direct_observation: {
        label: 'DIRECT OBSERVATION',
        style: 'border-grass/70 bg-forest/30 text-grass',
    },
    npc_statement: {
        label: 'NPC STATEMENT (UNVERIFIED)',
        style: 'border-amber/70 bg-amber/15 text-amber',
    },
    inference: {
        label: 'INFERENCE',
        style: 'border-teal/70 bg-teal/15 text-teal',
    },
};

export function EvidenceBoardModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const collectedEvidence = useGameStore((s) => s.collectedEvidence);
    const evidenceConnections = useGameStore((s) => s.evidenceConnections);
    const investigationNotes = useGameStore((s) => s.investigationNotes);
    const connectEvidence = useGameStore((s) => s.connectEvidence);
    const removeEvidenceConnection = useGameStore((s) => s.removeEvidenceConnection);
    const addInvestigationNote = useGameStore((s) => s.addInvestigationNote);
    const closeOverlay = useGameStore((s) => s.closeOverlay);

    const [caseFilter, setCaseFilter] = useState<string>('ALL');
    const [selectedEvidenceId, setSelectedEvidenceId] = useState<string | null>(null);
    const [linkAnchorId, setLinkAnchorId] = useState<string | null>(null);
    const [hypothesisText, setHypothesisText] = useState('');
    const [linkError, setLinkError] = useState<string | null>(null);
    const [noteTitle, setNoteTitle] = useState('');
    const [noteBody, setNoteBody] = useState('');

    if (activeOverlay !== 'evidence') return null;

    const records = collectedEvidence
        .map((rec) => {
            const def = EVIDENCE_CATALOG[rec.evidenceId];
            return def ? { def, rec } : null;
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);

    const caseNames = Array.from(new Set(records.map((r) => r.def.relatedCase)));
    const visibleRecords =
        caseFilter === 'ALL' ? records : records.filter((r) => r.def.relatedCase === caseFilter);

    const selectedEntry =
        visibleRecords.find((r) => r.def.id === selectedEvidenceId) ?? visibleRecords[0] ?? null;

    const handleCardClick = (evId: string) => {
        setLinkError(null);
        if (linkAnchorId && linkAnchorId !== evId) {
            const res = connectEvidence(linkAnchorId, evId, hypothesisText);
            if (!res.added) {
                setLinkError(res.reason ?? 'Could not connect evidence.');
            } else {
                setHypothesisText('');
                setLinkAnchorId(null);
            }
            return;
        }
        setSelectedEvidenceId(evId);
    };

    const handleSaveNote = (e: React.FormEvent) => {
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
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Investigation Evidence Board"
            data-testid="evidence-board-modal"
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex max-h-[90vh] w-full max-w-5xl flex-col border-2 border-amber bg-[#1A2C37] p-5 text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                {/* Header */}
                <div className="mb-3 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div className="flex items-center gap-2.5">
                        <FileSearch className="h-5 w-5 text-amber" />
                        <div>
                            <h2 className="font-pixel text-sm text-amber">
                                INVESTIGATION EVIDENCE BOARD
                            </h2>
                            <p className="mt-0.5 font-mono text-[11px] text-teal">
                                Records Collected: {records.length} • Hypothesis Links:{' '}
                                {evidenceConnections.length}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={closeOverlay}
                        aria-label="Close evidence board"
                        className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Case Filter Bar */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                        {['ALL', ...caseNames].map((cName) => (
                            <button
                                key={cName}
                                type="button"
                                onClick={() => setCaseFilter(cName)}
                                className={`border px-2.5 py-1 font-mono text-[11px] transition ${
                                    caseFilter === cName
                                        ? 'border-amber bg-amber text-midnight font-semibold'
                                        : 'border-cream/25 bg-midnight/75 text-cream hover:border-amber/60'
                                }`}
                            >
                                {cName === 'ALL' ? 'All Cases' : cName}
                            </button>
                        ))}
                    </div>
                    <span className="font-mono text-[10px] text-sand">
                        Player connections represent hypotheses—not confirmed truths.
                    </span>
                </div>

                <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto pr-1 lg:grid-cols-12">
                    {/* Corkboard Grid + Linked Hypotheses */}
                    <div className="space-y-4 lg:col-span-7">
                        {visibleRecords.length === 0 ? (
                            <div className="border border-cream/15 bg-midnight/75 p-6 text-center text-xs text-sand">
                                No evidence items collected for this filter yet. Inspect encrypted
                                messages, workplace documents, and Nova City witnesses to pin leads
                                here.
                            </div>
                        ) : (
                            <div className="grid gap-2.5 sm:grid-cols-2">
                                {visibleRecords.map(({ def }) => {
                                    const badge = RELIABILITY_BADGES[def.reliability];
                                    const isSelected = selectedEntry?.def.id === def.id;
                                    const isAnchor = linkAnchorId === def.id;
                                    const col = def.iconIndex % 8;
                                    const row = Math.floor(def.iconIndex / 8);

                                    return (
                                        <button
                                            key={def.id}
                                            type="button"
                                            data-testid={`evidence-card-${def.id}`}
                                            onClick={() => handleCardClick(def.id)}
                                            className={`border p-3 text-left transition ${
                                                isAnchor
                                                    ? 'border-amber bg-amber/15 ring-2 ring-amber'
                                                    : isSelected
                                                      ? 'border-teal bg-midnight/95 ring-1 ring-teal'
                                                      : 'border-cream/20 bg-midnight/80 hover:border-teal/60'
                                            }`}
                                        >
                                            <div className="flex items-start gap-2.5">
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
                                                    <div className="flex items-center justify-between gap-1 font-mono text-[9px] text-teal">
                                                        <span>{def.relatedCase}</span>
                                                        <span className="uppercase text-sand/75">
                                                            {def.category.replace('_', ' ')}
                                                        </span>
                                                    </div>
                                                    <div className="mt-0.5 text-xs font-semibold text-cream">
                                                        {def.title}
                                                    </div>
                                                </div>
                                            </div>
                                            <div
                                                className={`mt-2 inline-block border px-1.5 py-0.5 font-mono text-[9px] ${badge.style}`}
                                            >
                                                {badge.label}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Hypothesis Threads */}
                        <div className="border border-cream/20 bg-midnight/80 p-3.5">
                            <div className="flex items-center justify-between">
                                <span className="font-pixel text-[10px] text-amber">
                                    HYPOTHESIS THREADS ({evidenceConnections.length})
                                </span>
                                {linkAnchorId && (
                                    <button
                                        type="button"
                                        onClick={() => setLinkAnchorId(null)}
                                        className="font-mono text-[10px] text-amber underline"
                                    >
                                        Cancel Linking
                                    </button>
                                )}
                            </div>
                            {linkAnchorId && (
                                <p className="mt-1 font-mono text-[11px] text-teal">
                                    Linking from{' '}
                                    <strong>{EVIDENCE_CATALOG[linkAnchorId]?.title}</strong> — click
                                    any second evidence card above to connect.
                                </p>
                            )}
                            {linkError && (
                                <p className="mt-1 font-mono text-[11px] text-amber">{linkError}</p>
                            )}
                            {evidenceConnections.length === 0 ? (
                                <p className="mt-2 text-xs text-sand/75">
                                    Select an evidence card and click &ldquo;Connect
                                    Hypothesis&rdquo; to draw tentative lines between records.
                                </p>
                            ) : (
                                <div className="mt-2 space-y-2">
                                    {evidenceConnections.map((conn) => (
                                        <div
                                            key={conn.id}
                                            className="flex items-start justify-between gap-2 border border-amber/40 bg-slate/60 p-2 text-xs"
                                        >
                                            <div>
                                                <div className="font-mono text-[11px] text-amber">
                                                    {EVIDENCE_CATALOG[conn.fromEvidenceId]?.title ??
                                                        conn.fromEvidenceId}{' '}
                                                    <span className="text-cream/60">↔</span>{' '}
                                                    {EVIDENCE_CATALOG[conn.toEvidenceId]?.title ??
                                                        conn.toEvidenceId}
                                                </div>
                                                <p className="mt-0.5 text-[11px] text-cream/90">
                                                    Hypothesis: {conn.hypothesisNote}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                aria-label="Remove hypothesis link"
                                                onClick={() => removeEvidenceConnection(conn.id)}
                                                className="text-sand/70 hover:text-amber"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Detail + Personal Investigation Notes */}
                    <div className="space-y-3 lg:col-span-5">
                        {selectedEntry && (
                            <div className="border border-teal/50 bg-midnight/85 p-3.5">
                                <div className="flex items-center justify-between font-mono text-[10px] text-teal">
                                    <span>CASE: {selectedEntry.def.relatedCase}</span>
                                    <span>
                                        Logged:{' '}
                                        {new Date(
                                            selectedEntry.rec.discoveredAt,
                                        ).toLocaleTimeString()}
                                    </span>
                                </div>
                                <h3 className="mt-1 font-pixel text-xs text-amber">
                                    {selectedEntry.def.title}
                                </h3>
                                <p className="mt-2 text-xs leading-relaxed text-cream/95">
                                    {selectedEntry.def.description}
                                </p>
                                <div className="mt-2.5 space-y-1 border-t border-cream/15 pt-2 font-mono text-[11px] text-sand">
                                    <div>Source: {selectedEntry.def.sourceNpcOrLocation}</div>
                                    <div>
                                        Characters: {selectedEntry.def.relatedCharacters.join(', ')}
                                    </div>
                                </div>

                                {selectedEntry.def.reliability === 'npc_statement' && (
                                    <div className="mt-2 flex items-start gap-1.5 border border-amber/50 bg-amber/10 p-2 text-[11px] text-amber">
                                        <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                        <span>
                                            Witness statements reflect personal claims—cross-check
                                            against direct technical records.
                                        </span>
                                    </div>
                                )}

                                <div className="mt-3 border-t border-cream/15 pt-2.5">
                                    <input
                                        type="text"
                                        value={hypothesisText}
                                        onChange={(e) => setHypothesisText(e.target.value)}
                                        placeholder="Optional hypothesis note before linking..."
                                        className="w-full border border-cream/25 bg-slate px-2.5 py-1.5 font-mono text-[11px] text-cream placeholder:text-sand/45 focus:border-teal focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        data-testid="start-evidence-link-btn"
                                        disabled={visibleRecords.length < 2}
                                        onClick={() =>
                                            setLinkAnchorId(
                                                linkAnchorId === selectedEntry.def.id
                                                    ? null
                                                    : selectedEntry.def.id,
                                            )
                                        }
                                        className="mt-2 flex w-full items-center justify-center gap-1.5 border border-teal bg-teal/20 px-3 py-1.5 font-pixel text-[10px] text-teal transition hover:bg-teal hover:text-midnight disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <Link2 className="h-3.5 w-3.5" />
                                        {linkAnchorId === selectedEntry.def.id
                                            ? 'CANCEL HYPOTHESIS LINK'
                                            : 'CONNECT HYPOTHESIS'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Personal Investigation Notes */}
                        <div className="border border-cream/20 bg-midnight/80 p-3.5">
                            <div className="flex items-center gap-1.5 font-pixel text-[10px] text-teal">
                                <NotebookPen className="h-3.5 w-3.5" />
                                PERSONAL INVESTIGATION NOTES
                            </div>
                            <form onSubmit={handleSaveNote} className="mt-2 space-y-2">
                                <input
                                    type="text"
                                    value={noteTitle}
                                    onChange={(e) => setNoteTitle(e.target.value)}
                                    placeholder="Note title..."
                                    className="w-full border border-cream/25 bg-slate px-2.5 py-1 font-mono text-xs text-cream placeholder:text-sand/45 focus:border-teal focus:outline-none"
                                />
                                <textarea
                                    rows={2}
                                    value={noteBody}
                                    onChange={(e) => setNoteBody(e.target.value)}
                                    placeholder="Record your working deduction or unanswered question..."
                                    className="w-full border border-cream/25 bg-slate px-2.5 py-1 font-mono text-xs text-cream placeholder:text-sand/45 focus:border-teal focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    className="flex items-center gap-1 border border-amber bg-amber/20 px-3 py-1 font-mono text-[11px] text-amber transition hover:bg-amber hover:text-midnight"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    Save Note
                                </button>
                            </form>

                            {investigationNotes.length > 0 && (
                                <div className="mt-3 max-h-36 space-y-1.5 overflow-y-auto border-t border-cream/10 pt-2">
                                    {investigationNotes.map((note) => (
                                        <div
                                            key={note.id}
                                            className="border border-cream/15 bg-slate/65 p-2 text-xs"
                                        >
                                            <div className="font-semibold text-amber">
                                                {note.title}
                                            </div>
                                            <p className="mt-0.5 text-[11px] text-cream/90">
                                                {note.body}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="mt-4 flex justify-end border-t border-cream/15 pt-3">
                    <button
                        type="button"
                        onClick={closeOverlay}
                        className="border border-teal bg-teal/20 px-4 py-1.5 font-pixel text-[10px] text-teal transition hover:bg-teal hover:text-midnight"
                    >
                        CLOSE [Esc]
                    </button>
                </div>
            </div>
        </div>
    );
}
