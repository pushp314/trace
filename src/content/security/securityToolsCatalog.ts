import type { ItemId, MissionId } from '@/types/game';

export interface SecurityToolPreset {
    id: string;
    label: string;
    description: string;
    summaryOutput: string;
    findings: string[];
}

export interface SecurityToolDefinition {
    toolId: string;
    itemId: ItemId;
    name: string;
    description: string;
    sourceMissionId: MissionId;
    version: string;
    inputSchema: string;
    outputSchema: string;
    presets: SecurityToolPreset[];
}

export const SECURITY_TOOL_DEFINITIONS: Record<string, SecurityToolDefinition> = {
    tool_timeline_builder: {
        toolId: 'tool_timeline_builder',
        itemId: 'tool_timeline_builder',
        name: 'Incident Timeline Builder',
        description:
            'Sequences deterministic authentication, device, and post-login events into causal timelines while flagging witness discrepancies.',
        sourceMissionId: 'sec_001',
        version: '1.0.0',
        inputSchema: 'list[SecurityAuthEvent] — Timestamped fictional telemetry events',
        outputSchema: 'Chronological Timeline + Observed vs Reported Confidence Breakdown',
        presets: [
            {
                id: 'sec001_midnight_window',
                label: 'SEC-001 Midnight Window (00:12–00:18 UTC)',
                description: 'Sequences T. Bennett gateway login, DEV-8841 sync, and idle timeout.',
                summaryOutput:
                    '5 ordered events • 4 Observed telemetry facts, 1 Historical tag (MIRROR-WATCH 2029-04-17)',
                findings: [
                    '00:12:04Z -> Expired token on DEV-8841 (10.42.8.19)',
                    '00:12:31Z -> MFA verified login (Corporate VPN)',
                    '00:14:40Z -> Legacy MIRROR-WATCH passive tag (created_at 2029-04-17)',
                    '00:18:45Z -> Clean idle logout; 0 exports',
                ],
            },
        ],
    },

    tool_permission_auditor: {
        toolId: 'tool_permission_auditor',
        itemId: 'tool_permission_auditor',
        name: 'Permission Auditor',
        description:
            'Evaluates synthetic RBAC policies and object ownership gates against security regression suites.',
        sourceMissionId: 'sec_002',
        version: '1.0.0',
        inputSchema: 'RbacPolicyRule[] + Synthetic Access Requests',
        outputSchema: 'Regression Pass/Fail Matrix + Horizontal Exposure Check',
        presets: [
            {
                id: 'sec002_invoice_audit',
                label: 'Customer Invoice Ownership Regression Matrix',
                description: 'Tests own-tenant ALLOW vs cross-tenant 403 DENY isolation.',
                summaryOutput:
                    '4/4 Regression checks verified when enforceOwnership=true on customer role.',
                findings: [
                    'C-1042 -> C-1042 invoice read: ALLOW',
                    'C-1042 -> C-1089 invoice read: DENY (Ownership blocked)',
                    'anonymous -> C-1089 invoice read: DENY (Unauthenticated)',
                    'support_auditor -> C-1089 audit read: ALLOW',
                ],
            },
        ],
    },

    tool_architecture_reviewer: {
        toolId: 'tool_architecture_reviewer',
        itemId: 'tool_architecture_reviewer',
        name: 'Architecture Reviewer',
        description:
            'Audits synthetic network zones, edge firewall rules, and legacy host isolation compliance.',
        sourceMissionId: 'sec_003',
        version: '1.0.0',
        inputSchema: 'NetworkTopologyNode[] + NetworkFirewallRule[]',
        outputSchema: 'Segmentation Trust Boundary Compliance Report',
        presets: [
            {
                id: 'sec003_bldg_b_audit',
                label: 'Building-B Legacy Segmentation Audit',
                description: 'Verifies ARCHIVE-MIRR-02 isolation from App API & Primary DB.',
                summaryOutput: 'Trust boundary enforced when 10.42.99.77 routes are set to DENY.',
                findings: [
                    'ARCHIVE-MIRR-02 (10.42.99.77) -> App API: DENY required',
                    'ARCHIVE-MIRR-02 (10.42.99.77) -> Primary DB: DENY required',
                    'Workstations -> App API -> Primary DB: Preserved ALLOW',
                ],
            },
        ],
    },
};
