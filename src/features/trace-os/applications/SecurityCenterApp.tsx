'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle2, FileSearch, NotebookPen, ShieldAlert } from 'lucide-react';
import {
    SECURITY_AUTH_EVENTS,
    SECURITY_INCIDENTS,
} from '@/content/workstations/securityIncidentsCatalog';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import type { SecurityAuthEvent } from '@/features/trace-os/types/traceOs';
import { useGameStore } from '@/stores/gameStore';

const EVENT_TYPE_LABELS: Record<SecurityAuthEvent['eventType'], string> = {
    failed_login: 'Failed Login',
    successful_login: 'Successful Login',
    recognized_device: 'Recognized Device',
    session_terminated: 'Session Terminated',
};

const SEVERITY_BADGES: Record<SecurityAuthEvent['severity'], string> = {
    info: 'border-teal/50 bg-teal/10 text-teal',
    low: 'border-sand/50 bg-slate text-sand',
    medium: 'border-amber/70 bg-amber/15 text-amber',
    high: 'border-amber bg-amber/25 text-amber',
};

export function SecurityCenterApp() {
    const collectedEvidence = useGameStore((s) => s.collectedEvidence);
    const workstationNotes = useGameStore((s) => s.workstationNotes);
    const collectEvidence = useGameStore((s) => s.collectEvidence);
    const saveWorkstationNote = useGameStore((s) => s.saveWorkstationNote);
    const openApp = useTraceOsStore((s) => s.openApp);

    const [selectedIncidentId, setSelectedIncidentId] = useState(SECURITY_INCIDENTS[0].id);
    const [eventFilter, setEventFilter] = useState<'all' | SecurityAuthEvent['eventType']>('all');
    const [userFilter, setUserFilter] = useState('all');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
    const [selectedEventId, setSelectedEventId] = useState(SECURITY_AUTH_EVENTS[0].id);
    const [noteDraft, setNoteDraft] = useState(
        workstationNotes[SECURITY_INCIDENTS[0].id] ??
            'T. Bennett device DEV-8841 matches internal Finance subnet 10.42.8.19 during scheduled backup refresh.',
    );

    const incident =
        SECURITY_INCIDENTS.find((i) => i.id === selectedIncidentId) ?? SECURITY_INCIDENTS[0];

    const filteredEvents = SECURITY_AUTH_EVENTS.filter((evt) => {
        if (evt.incidentId !== incident.id) return false;
        if (eventFilter !== 'all' && evt.eventType !== eventFilter) return false;
        if (userFilter !== 'all' && evt.user !== userFilter) return false;
        return true;
    }).sort((a, b) =>
        sortOrder === 'asc'
            ? a.timestamp.localeCompare(b.timestamp)
            : b.timestamp.localeCompare(a.timestamp),
    );

    const selectedEvent =
        filteredEvents.find((e) => e.id === selectedEventId) ?? filteredEvents[0] ?? null;

    const evidenceLogged = collectedEvidence.some((e) => e.evidenceId === 'ev_sec001_auth_log');

    return (
        <div
            data-testid="trace-os-security-center"
            className="flex h-full min-h-0 flex-col bg-midnight/70 text-cream"
        >
            {/* Simulated Telemetry Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber/40 bg-amber/10 px-3 py-1.5 font-mono text-[10px] text-amber">
                <span className="flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    SIMULATED TELEMETRY ENVIRONMENT — Synthetic records only (TRACE-006 completes
                    automated triage)
                </span>
                <button
                    type="button"
                    onClick={() => collectEvidence('ev_sec001_auth_log')}
                    disabled={evidenceLogged}
                    className="border border-teal bg-midnight px-2 py-0.5 text-teal transition hover:border-amber hover:text-amber disabled:border-grass disabled:text-grass"
                >
                    {evidenceLogged ? 'Telemetry Pinned to Evidence' : 'Pin Log to Evidence Board'}
                </button>
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[240px_1fr]">
                {/* Active Incidents */}
                <div className="min-h-0 overflow-y-auto border-b border-cream/15 bg-midnight/90 p-3 lg:border-r lg:border-b-0">
                    <div className="mb-2 font-pixel text-[9px] text-amber">ACTIVE INCIDENTS</div>
                    {SECURITY_INCIDENTS.map((inc) => (
                        <button
                            key={inc.id}
                            type="button"
                            onClick={() => setSelectedIncidentId(inc.id)}
                            className={`w-full border p-2.5 text-left ${
                                inc.id === incident.id
                                    ? 'border-amber bg-slate'
                                    : 'border-cream/15 bg-midnight/60'
                            }`}
                        >
                            <div className="flex justify-between font-mono text-[10px] text-amber">
                                <span>{inc.code}</span>
                                <span className="uppercase">{inc.severity}</span>
                            </div>
                            <div className="mt-1 text-xs font-semibold text-cream">{inc.title}</div>
                        </button>
                    ))}

                    <div className="mt-3 border border-teal/40 bg-teal/10 p-2.5 text-[11px] text-sand">
                        <strong className="text-teal">Elena’s Doctrine:</strong>{' '}
                        {incident.triageGuidance}
                    </div>

                    <div className="mt-3 border-t border-cream/15 pt-3">
                        <div className="mb-1 flex items-center gap-1 font-pixel text-[9px] text-teal">
                            <NotebookPen className="h-3 w-3" />
                            ANALYST NOTES
                        </div>
                        <textarea
                            rows={4}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            className="w-full border border-cream/20 bg-slate p-2 font-mono text-[11px] text-cream focus:border-teal focus:outline-none"
                        />
                        <button
                            type="button"
                            onClick={() => saveWorkstationNote(incident.id, noteDraft)}
                            className="mt-1.5 w-full border border-teal bg-teal/20 py-1 font-mono text-[11px] text-teal hover:bg-teal hover:text-midnight"
                        >
                            Save Analyst Note
                        </button>
                    </div>
                </div>

                {/* Authentication Events Table & Details */}
                <div className="flex min-h-0 flex-col p-3.5">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                            <select
                                aria-label="Filter event type"
                                value={eventFilter}
                                onChange={(e) =>
                                    setEventFilter(
                                        e.target.value as 'all' | SecurityAuthEvent['eventType'],
                                    )
                                }
                                className="border border-cream/25 bg-slate px-2 py-1 text-cream"
                            >
                                <option value="all">All Event Types</option>
                                <option value="failed_login">Failed Login</option>
                                <option value="successful_login">Successful Login</option>
                                <option value="recognized_device">Recognized Device</option>
                                <option value="session_terminated">Session Terminated</option>
                            </select>
                            <select
                                aria-label="Filter user"
                                value={userFilter}
                                onChange={(e) => setUserFilter(e.target.value)}
                                className="border border-cream/25 bg-slate px-2 py-1 text-cream"
                            >
                                <option value="all">All Users</option>
                                <option value="t.bennett">t.bennett</option>
                            </select>
                            <button
                                type="button"
                                onClick={() => setSortOrder((s) => (s === 'asc' ? 'desc' : 'asc'))}
                                className="border border-cream/25 bg-slate px-2 py-1 text-sand hover:border-teal hover:text-teal"
                            >
                                Sort: {sortOrder === 'asc' ? 'Oldest First' : 'Newest First'}
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={() => openApp('evidence')}
                            className="flex items-center gap-1 border border-amber/60 bg-midnight px-2.5 py-1 font-mono text-[11px] text-amber hover:bg-amber hover:text-midnight"
                        >
                            <FileSearch className="h-3.5 w-3.5" />
                            Evidence Board
                        </button>
                    </div>

                    <div className="min-h-0 flex-1 overflow-y-auto border border-cream/15 bg-midnight">
                        <table className="w-full border-collapse text-left font-mono text-[11px]">
                            <thead className="sticky top-0 bg-slate text-teal">
                                <tr className="border-b border-teal/40">
                                    <th className="px-2.5 py-2">Timestamp</th>
                                    <th className="px-2.5 py-2">User</th>
                                    <th className="px-2.5 py-2">Event</th>
                                    <th className="px-2.5 py-2">Device / IP</th>
                                    <th className="px-2.5 py-2">Severity</th>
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
                                        <td className="px-2.5 py-2">{evt.timestamp}</td>
                                        <td className="px-2.5 py-2">{evt.user}</td>
                                        <td className="px-2.5 py-2">
                                            {EVENT_TYPE_LABELS[evt.eventType]}
                                        </td>
                                        <td className="px-2.5 py-2">
                                            {evt.device} ({evt.sourceIp})
                                        </td>
                                        <td className="px-2.5 py-2">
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

                    {selectedEvent && (
                        <div className="mt-2.5 border border-teal/40 bg-slate/55 p-3 text-xs">
                            <div className="flex items-center justify-between font-mono text-[11px] text-teal">
                                <span className="flex items-center gap-1.5">
                                    {selectedEvent.eventType === 'recognized_device' ? (
                                        <CheckCircle2 className="h-3.5 w-3.5 text-grass" />
                                    ) : (
                                        <AlertCircle className="h-3.5 w-3.5 text-amber" />
                                    )}
                                    EVENT DETAIL • {EVENT_TYPE_LABELS[selectedEvent.eventType]}
                                </span>
                                <span>{selectedEvent.timestamp}</span>
                            </div>
                            <p className="mt-1.5 text-cream/95">{selectedEvent.summary}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
