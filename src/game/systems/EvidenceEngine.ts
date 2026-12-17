import type {
    CollectedEvidenceRecord,
    EvidenceConnection,
    EvidenceDefinition,
    InvestigationNote,
} from '@/types/game';

export function collectEvidenceRecord(
    records: CollectedEvidenceRecord[],
    catalog: Record<string, EvidenceDefinition>,
    evidenceId: string,
    nowIso = new Date().toISOString(),
): { added: boolean; records: CollectedEvidenceRecord[] } {
    if (!catalog[evidenceId]) {
        return { added: false, records };
    }
    if (records.some((r) => r.evidenceId === evidenceId)) {
        return { added: false, records };
    }
    return {
        added: true,
        records: [...records, { evidenceId, discoveredAt: nowIso }],
    };
}

export function addEvidenceHypothesisConnection(
    connections: EvidenceConnection[],
    fromEvidenceId: string,
    toEvidenceId: string,
    hypothesisNote: string,
    nowIso = new Date().toISOString(),
): { added: boolean; reason?: string; connections: EvidenceConnection[] } {
    if (fromEvidenceId === toEvidenceId) {
        return {
            added: false,
            reason: 'Select two distinct evidence items to connect.',
            connections,
        };
    }

    const exists = connections.some(
        (c) =>
            (c.fromEvidenceId === fromEvidenceId && c.toEvidenceId === toEvidenceId) ||
            (c.fromEvidenceId === toEvidenceId && c.toEvidenceId === fromEvidenceId),
    );
    if (exists) {
        return {
            added: false,
            reason: 'These evidence items are already linked on your board.',
            connections,
        };
    }

    const cleanNote =
        hypothesisNote.trim() || 'Possible correlation — requires further verification.';
    const id = `conn_${fromEvidenceId}_${toEvidenceId}`;

    return {
        added: true,
        connections: [
            ...connections,
            {
                id,
                fromEvidenceId,
                toEvidenceId,
                hypothesisNote: cleanNote,
                createdAt: nowIso,
            },
        ],
    };
}

export function removeEvidenceHypothesisConnection(
    connections: EvidenceConnection[],
    connectionId: string,
): EvidenceConnection[] {
    return connections.filter((c) => c.id !== connectionId);
}

export function addPersonalInvestigationNote(
    notes: InvestigationNote[],
    caseId: string,
    title: string,
    body: string,
    nowIso = new Date().toISOString(),
): { added: boolean; notes: InvestigationNote[] } {
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
        return { added: false, notes };
    }

    return {
        added: true,
        notes: [
            {
                id: `note_${Date.now()}_${notes.length + 1}`,
                caseId,
                title: cleanTitle,
                body: cleanBody,
                createdAt: nowIso,
            },
            ...notes,
        ],
    };
}

export function filterEvidenceByIncident(
    records: CollectedEvidenceRecord[],
    catalog: Record<string, EvidenceDefinition>,
    incidentId: string,
): EvidenceDefinition[] {
    return records
        .map((rec) => catalog[rec.evidenceId])
        .filter(
            (def): def is EvidenceDefinition =>
                Boolean(def) && def.associatedIncidentId === incidentId,
        );
}

export function classifyEvidenceByOrigin(
    records: CollectedEvidenceRecord[],
    catalog: Record<string, EvidenceDefinition>,
): {
    observed: EvidenceDefinition[];
    reported: EvidenceDefinition[];
    inferred: EvidenceDefinition[];
} {
    const observed: EvidenceDefinition[] = [];
    const reported: EvidenceDefinition[] = [];
    const inferred: EvidenceDefinition[] = [];
    for (const rec of records) {
        const def = catalog[rec.evidenceId];
        if (!def) continue;
        const origin =
            def.informationClass ??
            (def.reliability === 'npc_statement'
                ? 'reported'
                : def.reliability === 'inference'
                  ? 'inferred'
                  : 'observed');
        if (origin === 'reported') reported.push(def);
        else if (origin === 'inferred') inferred.push(def);
        else observed.push(def);
    }
    return { observed, reported, inferred };
}

export function getMissingRequiredEvidenceIds(
    collected: CollectedEvidenceRecord[],
    requiredIds: string[],
): string[] {
    const have = new Set(collected.map((r) => r.evidenceId));
    return requiredIds.filter((id) => !have.has(id));
}
