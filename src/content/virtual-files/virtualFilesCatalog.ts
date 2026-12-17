import {
    LEGACY_TRACE004_PY_001_CODE,
    PY_001_STARTER_CODE,
    PY_002_FIXTURE_JSON,
    PY_002_STARTER_CODE,
    PY_003_FIXTURE_JSON,
    PY_003_STARTER_CODE,
} from '@/content/python/exercises/pythonExercises';
import type { VirtualFileNode } from '@/features/trace-os/types/traceOs';

export const INITIAL_PY_001_CODE = PY_001_STARTER_CODE;
export { LEGACY_TRACE004_PY_001_CODE };

export const INITIAL_SEC_001_NOTES = `# SEC-001 Incident Working Notes

Analyst: Security Intern
Case: The Midnight Login

## Initial Observations
- Off-hours login alert flagged at 00:14 local time.
- Cross-check authentication.log against device-records.json and employee-statement.txt.
- Remember Elena's principle: suspicious activity != confirmed compromise.
`;

export const VIRTUAL_FILES_CATALOG: VirtualFileNode[] = [
    // Shared root directories
    {
        id: 'dir_home',
        name: 'home',
        path: '/home',
        parentPath: '/',
        kind: 'dir',
        readOnly: true,
        owner: 'system',
        workstations: ['ws_apartment_pc', 'ws_engineering_b2', 'ws_security_a2'],
    },

    // ================= PERSONAL PC (/home/user) =================
    {
        id: 'dir_user',
        name: 'user',
        path: '/home/user',
        parentPath: '/home',
        kind: 'dir',
        readOnly: true,
        owner: 'player',
        workstations: ['ws_apartment_pc'],
    },
    {
        id: 'dir_user_docs',
        name: 'documents',
        path: '/home/user/documents',
        parentPath: '/home/user',
        kind: 'dir',
        readOnly: true,
        owner: 'player',
        workstations: ['ws_apartment_pc'],
    },
    {
        id: 'file_user_checklist',
        name: 'first-day-checklist.md',
        path: '/home/user/documents/first-day-checklist.md',
        parentPath: '/home/user/documents',
        kind: 'file',
        extension: 'md',
        readOnly: true,
        owner: 'player',
        workstations: ['ws_apartment_pc'],
        questId: 'quest_a_new_beginning',
        description: 'Personal move-in checklist before heading to Acme Labs.',
        content: `# Nova City — First Day Checklist

1. Grab Acme Labs smart-badge from the bedroom nightstand.
2. Check both onboarding emails and N's relay message.
3. Introduce yourself to Arthur Vance near the hall door.
4. Walk east down District 01 avenue to Acme Labs Reception.
`,
    },
    {
        id: 'file_user_transit',
        name: 'brother-note-copy.txt',
        path: '/home/user/documents/brother-note-copy.txt',
        parentPath: '/home/user/documents',
        kind: 'file',
        extension: 'txt',
        readOnly: true,
        owner: 'player',
        workstations: ['ws_apartment_pc'],
        description: 'Transcribed margin note from the notebook left in your apartment bookshelf.',
        content: `Archival Check — Reminder:
When Building B telemetry disagrees with finance summaries, inspect raw batch inputs directly.
Do not trust cached rollups marked MIRR-*.
`,
    },

    // ================= ENGINEERING WORKSTATION (/home/intern) =================
    {
        id: 'dir_intern',
        name: 'intern',
        path: '/home/intern',
        parentPath: '/home',
        kind: 'dir',
        readOnly: true,
        owner: 'intern',
        workstations: ['ws_engineering_b2'],
    },
    {
        id: 'dir_intern_docs',
        name: 'documents',
        path: '/home/intern/documents',
        parentPath: '/home/intern',
        kind: 'dir',
        readOnly: true,
        owner: 'hr@acmelabs.internal',
        workstations: ['ws_engineering_b2'],
    },
    {
        id: 'file_intern_welcome',
        name: 'welcome.txt',
        path: '/home/intern/documents/welcome.txt',
        parentPath: '/home/intern/documents',
        kind: 'file',
        extension: 'txt',
        readOnly: true,
        owner: 'hr@acmelabs.internal',
        workstations: ['ws_engineering_b2'],
        questId: 'quest_a_new_beginning',
        content: `Welcome to Acme Labs.
Department: Software Engineering
Desk Assignment: Pod B2
Lead Mentor: Adrian Cole

Report any broken automation scripts through Work Portal before modifying production schedules.
`,
    },
    {
        id: 'file_intern_handbook',
        name: 'employee-handbook.md',
        path: '/home/intern/documents/employee-handbook.md',
        parentPath: '/home/intern/documents',
        kind: 'file',
        extension: 'md',
        readOnly: true,
        owner: 'hr@acmelabs.internal',
        workstations: ['ws_engineering_b2'],
        content: `# Acme Labs Engineering Standards

## 1. Data Integrity First
Never silence parsing failures with catch-all defaults. Verify types at ingestion boundaries.

## 2. Sandbox Execution
All experimental fixes run exclusively inside isolated local Python sandboxes against synthetic datasets.
`,
    },
    {
        id: 'dir_intern_eng',
        name: 'engineering',
        path: '/home/intern/engineering',
        parentPath: '/home/intern',
        kind: 'dir',
        readOnly: true,
        owner: 'maya.chen',
        workstations: ['ws_engineering_b2'],
    },
    {
        id: 'file_py001_report_py',
        name: 'report.py',
        path: '/home/intern/engineering/report.py',
        parentPath: '/home/intern/engineering',
        kind: 'file',
        extension: 'py',
        readOnly: false,
        owner: 'intern',
        workstations: ['ws_engineering_b2'],
        questId: 'py_001',
        description: 'Failing nightly transaction reporting script assigned under PY-001.',
        content: INITIAL_PY_001_CODE,
    },
    {
        id: 'file_py002_validator_py',
        name: 'record_validator.py',
        path: '/home/intern/engineering/record_validator.py',
        parentPath: '/home/intern/engineering',
        kind: 'file',
        extension: 'py',
        readOnly: false,
        owner: 'intern',
        workstations: ['ws_engineering_b2'],
        questId: 'py_002',
        requiredFlags: ['completedPy001'],
        description: 'Customer export processing script for PY-002 (The Missing Records).',
        content: PY_002_STARTER_CODE,
    },
    {
        id: 'file_py002_customer_records',
        name: 'customer_records.json',
        path: '/home/intern/engineering/customer_records.json',
        parentPath: '/home/intern/engineering',
        kind: 'file',
        extension: 'json',
        readOnly: true,
        owner: 'maya.chen',
        workstations: ['ws_engineering_b2'],
        questId: 'py_002',
        requiredFlags: ['completedPy001'],
        description:
            'Synthetic customer export records including valid, missing, empty, invalid, zero, and MIRROR-SYNC rows.',
        content: PY_002_FIXTURE_JSON,
    },
    {
        id: 'file_py003_comparator_py',
        name: 'employee_comparator.py',
        path: '/home/intern/engineering/employee_comparator.py',
        parentPath: '/home/intern/engineering',
        kind: 'file',
        extension: 'py',
        readOnly: false,
        owner: 'intern',
        workstations: ['ws_engineering_b2'],
        questId: 'py_003',
        requiredFlags: ['completedPy002'],
        description:
            'Employee directory reconciliation utility for PY-003 (The Duplicate Employee).',
        content: PY_003_STARTER_CODE,
    },
    {
        id: 'file_py003_directory_snapshot',
        name: 'employee_directory_snapshot.json',
        path: '/home/intern/engineering/employee_directory_snapshot.json',
        parentPath: '/home/intern/engineering',
        kind: 'file',
        extension: 'json',
        readOnly: true,
        owner: 'adrian.cole',
        workstations: ['ws_engineering_b2'],
        questId: 'py_003',
        requiredFlags: ['completedPy002'],
        description: 'Synthetic HR + legacy Building-B directory fixture for PY-003.',
        content: PY_003_FIXTURE_JSON,
    },
    {
        id: 'file_py001_transactions_csv',
        name: 'transactions.csv',
        path: '/home/intern/engineering/transactions.csv',
        parentPath: '/home/intern/engineering',
        kind: 'file',
        extension: 'csv',
        readOnly: true,
        owner: 'finance-batch',
        workstations: ['ws_engineering_b2'],
        questId: 'py_001',
        description: 'Synthetic transaction export exhibiting string-encoded numeric amounts.',
        content: `tx_id,department,amount,currency,status
TX-9001,Engineering,250,USD,settled
TX-9002,Security,180,USD,settled
TX-9003,Operations,120,USD,settled
`,
    },
    {
        id: 'file_py001_readme',
        name: 'README.md',
        path: '/home/intern/engineering/README.md',
        parentPath: '/home/intern/engineering',
        kind: 'file',
        extension: 'md',
        readOnly: true,
        owner: 'maya.chen',
        workstations: ['ws_engineering_b2'],
        questId: 'py_001',
        description: 'Ticket PY-001 problem notes and expected numeric total.',
        content: `# PY-001 — The Broken Routine

Finance escalated a morning failure in \`report.py\`.

## Symptom
Traceback (most recent call last):
  File "main.py", line 5, in calculate_total
    total += amount
TypeError: unsupported operand type(s) for +=: 'int' and 'str'

## Expected Outcome
\`calculate_total(amounts)\` converts incoming integer strings cleanly (e.g. \`["250", "180", "120"] -> 550\`), passes every Code Studio test case, and can then be submitted inside Work Portal.
`,
    },
    {
        id: 'dir_intern_reports',
        name: 'reports',
        path: '/home/intern/reports',
        parentPath: '/home/intern',
        kind: 'dir',
        readOnly: true,
        owner: 'finance-batch',
        workstations: ['ws_engineering_b2'],
    },
    {
        id: 'file_prev_report_csv',
        name: 'previous-report.csv',
        path: '/home/intern/reports/previous-report.csv',
        parentPath: '/home/intern/reports',
        kind: 'file',
        extension: 'csv',
        readOnly: true,
        owner: 'finance-batch',
        workstations: ['ws_engineering_b2'],
        content: `date,batch_id,total_usd,verified_by
2032-09-12,BATCH-441,510,maya.chen
2032-09-13,BATCH-442,550,maya.chen
`,
    },
    {
        id: 'dir_intern_archive',
        name: 'archive',
        path: '/home/intern/archive',
        parentPath: '/home/intern',
        kind: 'dir',
        readOnly: true,
        owner: 'ops-directorate',
        workstations: ['ws_engineering_b2'],
    },
    {
        id: 'file_restricted_notice',
        name: 'restricted-notice.txt',
        path: '/home/intern/archive/restricted-notice.txt',
        parentPath: '/home/intern/archive',
        kind: 'file',
        extension: 'txt',
        readOnly: true,
        owner: 'ops-directorate',
        workstations: ['ws_engineering_b2'],
        evidenceId: 'ev_archive_notice_file',
        description: 'Operations Directorate freeze notice found inside legacy batch directory.',
        content: `ARCHIVE DIRECTORY NOTICE — OPS DIRECTORATE
Ref: MIRR-0X / Building B Synchronization Hold

Access to legacy mirror tables is frozen pending Directorate audit (Marcus Vale).
Do not re-trigger historical checksum scripts without written authorization.
`,
    },
    {
        id: 'file_mirror_0172_json',
        name: 'mirror_0172.json',
        path: '/home/intern/archive/mirror_0172.json',
        parentPath: '/home/intern/archive',
        kind: 'file',
        extension: 'json',
        readOnly: true,
        owner: 'ops-archive',
        workstations: ['ws_engineering_b2'],
        questId: 'py_001',
        evidenceId: 'ev_mirror_0172',
        requiredFlags: ['completedPy001'],
        description:
            'Archived Project MIRROR observation log matching your ACM-0172 identifier (dated 2029-04-17).',
        content: `{
  "subject": "ACM-0172",
  "status": "ACTIVE",
  "observation": "INITIALIZED",
  "project": "MIRROR",
  "created_at": "2029-04-17"
}
`,
    },

    // ================= SECURITY WORKSTATION (/home/analyst) =================
    {
        id: 'dir_analyst',
        name: 'analyst',
        path: '/home/analyst',
        parentPath: '/home',
        kind: 'dir',
        readOnly: true,
        owner: 'analyst',
        workstations: ['ws_security_a2'],
    },
    {
        id: 'dir_analyst_docs',
        name: 'documents',
        path: '/home/analyst/documents',
        parentPath: '/home/analyst',
        kind: 'dir',
        readOnly: true,
        owner: 'elena.ward',
        workstations: ['ws_security_a2'],
    },
    {
        id: 'file_sec_procedure',
        name: 'incident-procedure.md',
        path: '/home/analyst/documents/incident-procedure.md',
        parentPath: '/home/analyst/documents',
        kind: 'file',
        extension: 'md',
        readOnly: true,
        owner: 'elena.ward',
        workstations: ['ws_security_a2'],
        content: `# Acme SOC Triage Standard

1. Treat employee claims as **witness statements**, never as proven root causes.
2. Correlate authentication.log timestamps with registered device records.
3. Document benign anomalies separately from malicious indicators.
`,
    },
    {
        id: 'dir_analyst_cases',
        name: 'cases',
        path: '/home/analyst/cases',
        parentPath: '/home/analyst',
        kind: 'dir',
        readOnly: true,
        owner: 'soc-team',
        workstations: ['ws_security_a2'],
    },
    {
        id: 'dir_analyst_sec001',
        name: 'SEC-001',
        path: '/home/analyst/cases/SEC-001',
        parentPath: '/home/analyst/cases',
        kind: 'dir',
        readOnly: true,
        owner: 'elena.ward',
        workstations: ['ws_security_a2'],
    },
    {
        id: 'file_sec001_auth_log',
        name: 'authentication.log',
        path: '/home/analyst/cases/SEC-001/authentication.log',
        parentPath: '/home/analyst/cases/SEC-001',
        kind: 'file',
        extension: 'log',
        readOnly: true,
        owner: 'siem-synthetic',
        workstations: ['ws_security_a2'],
        questId: 'sec_001',
        evidenceId: 'ev_sec001_auth_log',
        description: 'Synthetic authentication telemetry captured during SEC-001 triage window.',
        content: `[2032-09-14T00:12:04Z] INFO  auth.gateway user=t.bennett event=failed_login ip=10.42.8.19 device=DEV-8841 reason=expired_session_token
[2032-09-14T00:12:31Z] INFO  auth.gateway user=t.bennett event=successful_login ip=10.42.8.19 device=DEV-8841 mfa=verified
[2032-09-14T00:14:09Z] WARN  auth.gateway user=t.bennett event=recognized_device ip=10.42.8.19 device=DEV-8841 note="Scheduled backup agent token refresh"
[2032-09-14T00:18:45Z] INFO  auth.gateway user=t.bennett event=session_terminated ip=10.42.8.19 device=DEV-8841 reason=idle_timeout
`,
    },
    {
        id: 'file_sec001_statement',
        name: 'employee-statement.txt',
        path: '/home/analyst/cases/SEC-001/employee-statement.txt',
        parentPath: '/home/analyst/cases/SEC-001',
        kind: 'file',
        extension: 'txt',
        readOnly: true,
        owner: 't.bennett',
        workstations: ['ws_security_a2'],
        questId: 'sec_001',
        evidenceId: 'ev_sec001_statement',
        description:
            'Initial statement submitted by T. Bennett claiming unauthorized midnight access.',
        content: `WITNESS STATEMENT — T. BENNETT (Finance Ops)
Submitted: 2032-09-14 07:50 AM

"I got an alert on my phone saying my account logged in just after midnight. I was asleep at home—someone must have stolen my password from outside the building!"
`,
    },
    {
        id: 'file_sec001_devices',
        name: 'device-records.json',
        path: '/home/analyst/cases/SEC-001/device-records.json',
        parentPath: '/home/analyst/cases/SEC-001',
        kind: 'file',
        extension: 'json',
        readOnly: true,
        owner: 'asset-inventory',
        workstations: ['ws_security_a2'],
        questId: 'sec_001',
        evidenceId: 'ev_sec001_device',
        description: 'Fictional hardware registry entry matching device ID DEV-8841.',
        content: JSON.stringify(
            {
                deviceId: 'DEV-8841',
                assignedTo: 't.bennett',
                hardwareType: 'Corporate Laptop (Dock-Assigned)',
                internalSubnet: '10.42.8.0/24 (Acme Labs Internal VPN)',
                recognizedByEmployee: true,
                nightlyBackupSyncEnabled: true,
            },
            null,
            2,
        ),
    },
    {
        id: 'file_sec001_notes',
        name: 'incident-notes.md',
        path: '/home/analyst/cases/SEC-001/incident-notes.md',
        parentPath: '/home/analyst/cases/SEC-001',
        kind: 'file',
        extension: 'md',
        readOnly: false,
        owner: 'analyst',
        workstations: ['ws_security_a2'],
        questId: 'sec_001',
        description: 'Editable analyst scratchpad for SEC-001 evidence correlation.',
        content: INITIAL_SEC_001_NOTES,
    },
    {
        id: 'file_sec001_post_login',
        name: 'post-login-activity.log',
        path: '/home/analyst/cases/SEC-001/post-login-activity.log',
        parentPath: '/home/analyst/cases/SEC-001',
        kind: 'file',
        extension: 'log',
        readOnly: true,
        owner: 'app-audit',
        workstations: ['ws_security_a2'],
        questId: 'sec_001',
        evidenceId: 'ev_sec001_post_login',
        description: 'Post-login application audit log for T. Bennett midnight session.',
        content: `[2032-09-14T00:12:35Z] READ   /finance/ledgers/checksum?batch=BATCH-442 status=200 bytes=512 actor=backup-agent
[2032-09-14T00:14:40Z] SYSTEM monitor.tag feed=MIRROR-WATCH created_at=2029-04-17 status=PASSIVE
[2032-09-14T00:18:45Z] LOGOUT session=sess_99182 reason=idle_timeout exports=0 privilege_changes=0
`,
    },
    {
        id: 'file_sec001_auth_policy',
        name: 'auth-policy.md',
        path: '/home/analyst/cases/SEC-001/auth-policy.md',
        parentPath: '/home/analyst/cases/SEC-001',
        kind: 'file',
        extension: 'md',
        readOnly: true,
        owner: 'elena.ward',
        workstations: ['ws_security_a2'],
        questId: 'sec_001',
        description: 'Acme Labs Corporate Authentication & Triage Policy.',
        content: `# Acme Labs Authentication Policy (SEC-POL-04)

- Corporate sessions require valid MFA verification and registered hardware certificate.
- Single failed token refreshes followed by verified MFA on an internal VPN do NOT prove account compromise.
- Analysts must collect corroborating endpoint/post-login logs before declaring compromise.
`,
    },
    {
        id: 'dir_analyst_sec002',
        name: 'SEC-002',
        path: '/home/analyst/cases/SEC-002',
        parentPath: '/home/analyst/cases',
        kind: 'dir',
        readOnly: true,
        owner: 'elena.ward',
        workstations: ['ws_security_a2'],
        requiredFlags: ['completedSec001'],
    },
    {
        id: 'file_sec002_access_log',
        name: 'access-decisions.log',
        path: '/home/analyst/cases/SEC-002/access-decisions.log',
        parentPath: '/home/analyst/cases/SEC-002',
        kind: 'file',
        extension: 'log',
        readOnly: true,
        owner: 'api-gateway-sim',
        workstations: ['ws_security_a2'],
        questId: 'sec_002',
        evidenceId: 'ev_sec002_access_log',
        requiredFlags: ['completedSec001'],
        description: 'Synthetic RBAC decision telemetry for SEC-002.',
        content: `[2032-09-14T09:41:12Z] AUTHZ decision=ALLOW actor=C-1042 role=customer path=/api/v1/customers/C-1042/invoices owner=C-1042 check_ownership=false
[2032-09-14T09:42:03Z] AUTHZ decision=ALLOW actor=C-1042 role=customer path=/api/v1/customers/C-1089/invoices owner=C-1089 check_ownership=false note="Privacy complaint C-1089"
[2032-09-14T09:43:18Z] AUTHZ decision=DENY  actor=anon   role=anonymous path=/api/v1/customers/C-1089/invoices reason=unauthenticated
`,
    },
    {
        id: 'file_sec002_rbac_policy',
        name: 'rbac-policy.json',
        path: '/home/analyst/cases/SEC-002/rbac-policy.json',
        parentPath: '/home/analyst/cases/SEC-002',
        kind: 'file',
        extension: 'json',
        readOnly: true,
        owner: 'platform-auth',
        workstations: ['ws_security_a2'],
        questId: 'sec_002',
        evidenceId: 'ev_sec002_rbac_policy',
        requiredFlags: ['completedSec001'],
        description: 'Fictional endpoint authorization policy rules under audit in SEC-002.',
        content: JSON.stringify(
            {
                policyId: 'ACME-RBAC-INVOICES',
                legacyNote: 'Ref MIRR-ACL-BYPASS (2029): temporary ownership bypass left enabled',
                rules: [
                    {
                        ruleId: 'rule_customer_invoices',
                        resourceType: 'customer_invoice',
                        action: 'read',
                        allowedRoles: ['customer', 'support_auditor'],
                        enforceOwnership: false,
                    },
                ],
            },
            null,
            2,
        ),
    },
    {
        id: 'dir_analyst_sec003',
        name: 'SEC-003',
        path: '/home/analyst/cases/SEC-003',
        parentPath: '/home/analyst/cases',
        kind: 'dir',
        readOnly: true,
        owner: 'elena.ward',
        workstations: ['ws_security_a2'],
        requiredFlags: ['completedSec002'],
    },
    {
        id: 'file_sec003_topology',
        name: 'legacy-topology.json',
        path: '/home/analyst/cases/SEC-003/legacy-topology.json',
        parentPath: '/home/analyst/cases/SEC-003',
        kind: 'file',
        extension: 'json',
        readOnly: true,
        owner: 'net-ops-sim',
        workstations: ['ws_security_a2'],
        questId: 'sec_003',
        evidenceId: 'ev_sec003_topology',
        requiredFlags: ['completedSec002'],
        description: 'Synthetic network inventory referencing ARCHIVE-MIRR-02.',
        content: JSON.stringify(
            {
                host: 'ARCHIVE-MIRR-02',
                ip: '10.42.99.77',
                segment: 'Legacy Building-B DMZ',
                status: 'Officially Decommissioned (2029-11-02) — Yet Reachable',
                firewallRules: [
                    { from: 'ARCHIVE-MIRR-02', to: 'App Server API', action: 'ALLOW' },
                    { from: 'ARCHIVE-MIRR-02', to: 'Primary Database', action: 'ALLOW' },
                ],
            },
            null,
            2,
        ),
    },
];
