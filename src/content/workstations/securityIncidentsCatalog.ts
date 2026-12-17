import { SECURITY_INCIDENT_SPECS, SECURITY_SIM_EVENTS } from '@/content/security/incidentsCatalog';
import type {
    SecurityAuthEvent,
    SecurityIncidentDefinition,
} from '@/features/trace-os/types/traceOs';

export const SECURITY_INCIDENTS: SecurityIncidentDefinition[] = Object.values(
    SECURITY_INCIDENT_SPECS,
).map((spec) => ({
    id: spec.id,
    code: spec.code,
    title: spec.title,
    severity: spec.severity,
    status: 'assigned',
    assignedAnalyst: 'Security Intern',
    missionId: spec.missionId,
    summary: spec.businessContext,
    triageGuidance: spec.triageGuidance,
    relatedFilePaths: spec.relatedFilePaths,
}));

export const SECURITY_AUTH_EVENTS: SecurityAuthEvent[] = SECURITY_SIM_EVENTS;
