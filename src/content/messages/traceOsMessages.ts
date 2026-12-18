import type { TraceOsMessageDefinition } from '@/features/trace-os/types/traceOs';
import type { CareerId, StoryFlags } from '@/types/game';

export const TRACE_OS_MESSAGES: TraceOsMessageDefinition[] = [
    {
        id: 'msg_acme_onboarding',
        threadId: 'thread_hr_welcome',
        senderName: 'Acme Labs HR',
        senderRole: 'Human Resources & Onboarding',
        senderAddress: 'onboarding@acmelabs.novacity',
        timestamp: '08:05 AM • 2032-09-14',
        subject: 'Welcome to Acme Labs',
        body: 'Welcome to Acme Labs. Please report to your assigned department by 9:00 AM.\n\nKeep your laminated Employee ID accessible for Evelyn Hart at Building A Reception. Your starter department assignment and handbook will unlock on your office workstation once cleared.',
        tag: 'work',
        attachmentPaths: ['/home/user/documents/first-day-checklist.md'],
        triggersObjectiveId: 'read_welcome_message',
    },
    {
        id: 'msg_informant_n',
        threadId: 'thread_informant_n',
        senderName: 'N',
        senderRole: 'Anonymous Informant',
        senderAddress: 'relay://encrypted-0x4f',
        timestamp: '08:11 AM • UNVERIFIED RELAY',
        subject: 'Remember.',
        body: 'Your brother discovered something. His last program is still running somewhere inside Acme Labs. Trust the evidence, not the people. — N',
        tag: 'encrypted',
        attachmentPaths: ['/home/user/documents/brother-note-copy.txt'],
        triggersObjectiveId: 'read_n_message',
        grantsEvidenceId: 'ev_n_message',
    },
    {
        id: 'msg_adrian_py001',
        threadId: 'thread_adrian_py001',
        senderName: 'Adrian Cole',
        senderRole: 'Senior Python Engineer',
        senderAddress: 'adrian.cole@acmelabs.internal',
        timestamp: '09:05 AM • ENGINEERING',
        subject: 'Your first engineering assignment',
        body: 'Finance is waiting for the transaction report. Review PY-001 at your workstation.\n\nOpen /home/intern/engineering/report.py alongside transactions.csv and README.md before modifying anything. Focus on the incoming types—strings from CSV exports cannot be added to integers.',
        tag: 'mentor',
        career: 'python_engineer',
        workstations: ['ws_engineering_b2'],
        requiredFlags: ['metMentor'],
        attachmentPaths: [
            '/home/intern/engineering/report.py',
            '/home/intern/engineering/transactions.csv',
            '/home/intern/engineering/README.md',
        ],
        replyOptions: [
            {
                id: 'reply_adrian_ack',
                label: 'Understood—inspecting report.py and transactions.csv now.',
                replyText:
                    'Sent reply: "Understood—inspecting report.py and transactions.csv now."',
            },
        ],
    },
    {
        id: 'msg_maya_unusual',
        threadId: 'thread_maya_unusual',
        senderName: 'Maya Chen',
        senderRole: 'Backend Engineer',
        senderAddress: 'maya.chen@acmelabs.internal',
        timestamp: '09:14 AM • ENGINEERING',
        subject: 'Something unusual',
        body: 'Some historical reporting files appear to have inconsistent references. Ops froze the /home/intern/archive folder earlier this quarter, so focus on PY-001 first—we can investigate archival references after today’s assignment.',
        tag: 'work',
        career: 'python_engineer',
        workstations: ['ws_engineering_b2'],
        requiredFlags: ['spokeToColleague'],
        attachmentPaths: ['/home/intern/archive/restricted-notice.txt'],
        replyOptions: [
            {
                id: 'reply_maya_curious',
                label: 'Thanks—I’ll finish Finance’s ledger fix first, then compare archive notes.',
                replyText:
                    'Maya replied: "Smart call. Keep anything tagged MIRR-* logged cleanly in Evidence."',
                evidenceId: 'ev_maya_history_note',
            },
        ],
    },
    {
        id: 'msg_maya_py002_unlock',
        threadId: 'thread_maya_py002',
        senderName: 'Maya Chen',
        senderRole: 'Backend Engineer',
        senderAddress: 'maya.chen@acmelabs.internal',
        timestamp: '10:08 AM • ENGINEERING',
        subject: 'Follow-up: mirror_0172.json & PY-002 missing rows',
        body: 'Two updates:\n1) I attached mirror_0172.json from the frozen batch—weirdly, it references your employee ID ACM-0172 with created_at 2029-04-17.\n2) More customer export records just vanished from a report script. Check PY-002 in Work Portal and open /home/intern/engineering/record_validator.py.',
        tag: 'encrypted',
        career: 'python_engineer',
        workstations: ['ws_engineering_b2'],
        requiredFlags: ['completedPy001'],
        attachmentPaths: [
            '/home/intern/archive/mirror_0172.json',
            '/home/intern/engineering/record_validator.py',
            '/home/intern/engineering/customer_records.json',
        ],
        replyOptions: [
            {
                id: 'reply_maya_py002_ack',
                label: '2029-04-17 predates me by three years. Inspecting PY-002 now.',
                replyText:
                    'Maya replied: "Agreed—keep your Evidence Board updated while preserving rejected rows."',
            },
        ],
    },
    {
        id: 'msg_adrian_py003_unlock',
        threadId: 'thread_adrian_py003',
        senderName: 'Adrian Cole',
        senderRole: 'Senior Python Engineer',
        senderAddress: 'adrian.cole@acmelabs.internal',
        timestamp: '11:22 AM • ENGINEERING',
        subject: 'PY-003: Directory audit utility needed',
        body: 'Good work isolating the rejected MIRROR-SYNC row instead of silently deleting it.\n\nNext ticket: PY-003 (/home/intern/engineering/employee_comparator.py). Two directory snapshots conflict on shared employee IDs. Compare attributes objectively and surface conflicts for manual verification—never jump to conclusions.',
        tag: 'mentor',
        career: 'python_engineer',
        workstations: ['ws_engineering_b2'],
        requiredFlags: ['completedPy002'],
        attachmentPaths: [
            '/home/intern/engineering/employee_comparator.py',
            '/home/intern/engineering/employee_directory_snapshot.json',
        ],
    },
    {
        id: 'msg_elena_sec001',
        threadId: 'thread_elena_sec001',
        senderName: 'Elena Ward',
        senderRole: 'Senior Security Engineer',
        senderAddress: 'elena.ward@acmelabs.internal',
        timestamp: '09:06 AM • SECURITY SOC',
        subject: 'Incident assignment',
        body: 'Review the suspicious authentication report associated with SEC-001. Establish facts before drawing conclusions.\n\nCross-check /home/analyst/cases/SEC-001/authentication.log against device-records.json and T. Bennett’s statement inside File Explorer or Security Center.',
        tag: 'mentor',
        career: 'cybersecurity_engineer',
        workstations: ['ws_security_a2'],
        requiredFlags: ['metMentor'],
        attachmentPaths: [
            '/home/analyst/cases/SEC-001/authentication.log',
            '/home/analyst/cases/SEC-001/employee-statement.txt',
            '/home/analyst/cases/SEC-001/device-records.json',
        ],
        replyOptions: [
            {
                id: 'reply_elena_ack',
                label: 'On it—reviewing authentication.log and device records first.',
                replyText:
                    'Sent reply: "On it—reviewing authentication.log and device records first."',
            },
        ],
    },
    {
        id: 'msg_daniel_follow_up',
        threadId: 'thread_daniel_notes',
        senderName: 'Daniel Brooks',
        senderRole: 'Security Analyst',
        senderAddress: 'daniel.brooks@acmelabs.internal',
        timestamp: '09:16 AM • SECURITY SOC',
        subject: 'SEC-001 context & VPN devices',
        body: 'Remember to check whether DEV-8841 belongs to Finance Ops directly before escalating SEC-001 as a credential theft. Automated nightly backup syncs love waking up docked laptops around midnight.',
        tag: 'work',
        career: 'cybersecurity_engineer',
        workstations: ['ws_security_a2'],
        requiredFlags: ['spokeToColleague'],
        attachmentPaths: ['/home/analyst/cases/SEC-001/incident-notes.md'],
        replyOptions: [
            {
                id: 'reply_daniel_ack',
                label: 'Good catch—I’ll document the internal subnet and device match.',
                replyText:
                    'Daniel replied: "Exactly. Never take a user alert panic at face value without telemetry."',
            },
        ],
    },
    {
        id: 'msg_elena_sec002_unlock',
        threadId: 'thread_elena_sec002',
        senderName: 'Elena Ward',
        senderRole: 'Senior Security Engineer',
        senderAddress: 'elena.ward@acmelabs.internal',
        timestamp: '10:15 AM • SECURITY SOC',
        subject: 'MIRROR-WATCH date anomaly & SEC-002 access-control report',
        body: 'Solid discipline on SEC-001. Separating suspicious timing from unconfirmed compromise kept us from locking out Finance’s backup service—and that archived 2029-04-17 MIRROR-WATCH feed warrants close tracking.\n\nNew ticket queued: SEC-002 ("Someone Else’s Records"). Customer C-1042 viewed C-1089’s invoices. Audit /home/analyst/cases/SEC-002/rbac-policy.json and access-decisions.log inside Security Center.',
        tag: 'encrypted',
        career: 'cybersecurity_engineer',
        workstations: ['ws_security_a2'],
        requiredFlags: ['completedSec001'],
        attachmentPaths: [
            '/home/analyst/cases/SEC-002/access-decisions.log',
            '/home/analyst/cases/SEC-002/rbac-policy.json',
        ],
    },
    {
        id: 'msg_elena_sec003_unlock',
        threadId: 'thread_elena_sec003',
        senderName: 'Elena Ward',
        senderRole: 'Senior Security Engineer',
        senderAddress: 'elena.ward@acmelabs.internal',
        timestamp: '11:30 AM • FORENSICS LAB',
        subject: 'SEC-003: Historical server ARCHIVE-MIRR-02',
        body: 'Nice work enforcing resource ownership and clearing regression tests. Notice that 2029 MIRR-ACL-BYPASS tag we preserved?\n\nOur network inventory still pings an unlisted host (ARCHIVE-MIRR-02 / 10.42.99.77). Open Network Lab and Security Center to review segmentation for SEC-003.',
        tag: 'mentor',
        career: 'cybersecurity_engineer',
        workstations: ['ws_security_a2'],
        requiredFlags: ['completedSec002'],
        attachmentPaths: ['/home/analyst/cases/SEC-003/legacy-topology.json'],
    },
    {
        id: 'msg_n_alpha_cliffhanger',
        threadId: 'thread_informant_n_convergence',
        senderName: 'N',
        senderRole: 'Anonymous Informant',
        senderAddress: 'relay://encrypted-0x4f',
        timestamp: '12:45 PM • TRACE ALPHA CONVERGENCE',
        subject: 'April 17, 2029 — Both Divisions Point Inside Building B',
        body: 'Look at the date shared across Engineering and Security: 2029-04-17.\n\nMIRROR-SYNC scripts, badge E-0412, MIRROR-WATCH telemetry, and host ARCHIVE-MIRR-02 are halves of one hidden system. Keep your evidence safe—someone inside Acme known only as The Archivist just purged the Building B directory.',
        tag: 'encrypted',
        requiredFlags: ['completedAlphaCampaign'],
    },
];

export interface MessageVisibilityContext {
    career: CareerId;
    storyProgress: StoryFlags;
    workstationId?: string;
}

export function getVisibleMessages(ctx: MessageVisibilityContext): TraceOsMessageDefinition[] {
    return TRACE_OS_MESSAGES.filter((msg) => {
        if (msg.career && msg.career !== ctx.career) return false;
        if (msg.requiredFlags && msg.requiredFlags.some((f) => !ctx.storyProgress[f])) {
            return false;
        }
        return true;
    });
}
