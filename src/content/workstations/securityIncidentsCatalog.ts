import type {
    SecurityAuthEvent,
    SecurityIncidentDefinition,
} from '@/features/trace-os/types/traceOs';

export const SECURITY_INCIDENTS: SecurityIncidentDefinition[] = [
    {
        id: 'inc_sec_001',
        code: 'SEC-001',
        title: 'The Midnight Login (Simulated Telemetry)',
        severity: 'medium',
        status: 'pending_trace_006',
        assignedAnalyst: 'Security Intern',
        missionId: 'sec_001',
        summary:
            'Finance employee T. Bennett reported an off-hours sign-in alert at 00:12 UTC. Compare synthetic gateway events, device inventory, and witness statements before classifying.',
        triageGuidance:
            'Elena Ward Reminder: Suspicious off-hours timing alone is not confirmed compromise. Inspect ip, device, and reason fields carefully. Full verification workflows activate in TRACE-006.',
        relatedFilePaths: [
            '/home/analyst/cases/SEC-001/authentication.log',
            '/home/analyst/cases/SEC-001/employee-statement.txt',
            '/home/analyst/cases/SEC-001/device-records.json',
            '/home/analyst/cases/SEC-001/incident-notes.md',
        ],
    },
];

export const SECURITY_AUTH_EVENTS: SecurityAuthEvent[] = [
    {
        id: 'evt_sec001_1',
        incidentId: 'inc_sec_001',
        timestamp: '2032-09-14T00:12:04Z',
        user: 't.bennett',
        eventType: 'failed_login',
        sourceIp: '10.42.8.19',
        device: 'DEV-8841',
        severity: 'low',
        summary: 'Expired session token rejected during automated midnight gateway check.',
        evidenceId: 'ev_sec001_auth_log',
    },
    {
        id: 'evt_sec001_2',
        incidentId: 'inc_sec_001',
        timestamp: '2032-09-14T00:12:31Z',
        user: 't.bennett',
        eventType: 'successful_login',
        sourceIp: '10.42.8.19',
        device: 'DEV-8841',
        severity: 'medium',
        summary: 'Authenticated login completed with MFA verified on internal VPN subnet.',
        evidenceId: 'ev_sec001_auth_log',
    },
    {
        id: 'evt_sec001_3',
        incidentId: 'inc_sec_001',
        timestamp: '2032-09-14T00:14:09Z',
        user: 't.bennett',
        eventType: 'recognized_device',
        sourceIp: '10.42.8.19',
        device: 'DEV-8841',
        severity: 'info',
        summary:
            'Registered corporate laptop DEV-8841 triggered scheduled backup agent token refresh.',
        evidenceId: 'ev_sec001_auth_log',
    },
    {
        id: 'evt_sec001_4',
        incidentId: 'inc_sec_001',
        timestamp: '2032-09-14T00:18:45Z',
        user: 't.bennett',
        eventType: 'session_terminated',
        sourceIp: '10.42.8.19',
        device: 'DEV-8841',
        severity: 'info',
        summary: 'Session terminated automatically after idle timeout; no restricted queries run.',
        evidenceId: 'ev_sec001_auth_log',
    },
];
