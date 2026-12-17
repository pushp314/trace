import type { MissionId } from '@/types/game';

export interface SecurityHintStep {
    level: 1 | 2 | 3 | 4 | 5;
    title: string;
    speaker: string;
    explanation: string;
}

export const SECURITY_HINTS_BY_MISSION: Partial<Record<MissionId, SecurityHintStep[]>> = {
    sec_001: [
        {
            level: 1,
            title: '1. Business Context & Authentication Basics',
            speaker: 'Elena Ward',
            explanation:
                'An employee received a midnight login notification while asleep. Remember: failed tokens followed by MFA sign-in can look scary on a phone alert, yet corporate devices often renew tokens automatically.',
        },
        {
            level: 2,
            title: '2. Interpreting Telemetry vs. Statements',
            speaker: 'Elena Ward',
            explanation:
                'Pin the authentication log (`ev_sec001_auth_log`), device record (`ev_sec001_device`), post-login activity (`ev_sec001_post_login`), AND T. Bennett’s statement (`ev_sec001_statement`) so you compare direct facts against witness claims.',
        },
        {
            level: 3,
            title: '3. Why External Compromise Is Unsupported',
            speaker: 'Daniel Brooks',
            explanation:
                'Source IP `10.42.8.19` is inside Finance’s VPN subnet (`10.42.8.0/24`), hardware ID `DEV-8841` belongs to T. Bennett’s docked laptop, MFA passed, and zero files were exported.',
        },
        {
            level: 4,
            title: '4. Stating Evidence Limitations Honestly',
            speaker: 'Elena Ward',
            explanation:
                'We still have incomplete physical endpoint confirmation (nobody inspected his home/office dock directly). Therefore choose **Suspicious Off-Hours Activity — Compromise Not Established**—not Confirmed Compromise.',
        },
        {
            level: 5,
            title: '5. Final Report Review Checklist',
            speaker: 'Elena Ward',
            explanation:
                'On Deduction Board, attach auth log + device + post-login as Supporting, attach T. Bennett’s statement as Contradictory, select proportionate controls (rate limit, MFA review, session timeout, monitor alert), and submit the Incident Report.',
        },
    ],
    sec_002: [
        {
            level: 1,
            title: '1. Authentication vs. Authorization',
            speaker: 'Elena Ward',
            explanation:
                'Engineering said login worked—and they were right (`anonymous -> DENY`). The vulnerability happens AFTER sign-in when checking which customer owns the requested invoice.',
        },
        {
            level: 2,
            title: '2. Root Cause in access-decisions.log',
            speaker: 'Elena Ward',
            explanation:
                'Notice `actor=C-1042` read `owner=C-1089` with `check_ownership=false`. In RBAC configuration `rule_customer_invoices`, `enforceOwnership` was left `false` due to a legacy override note.',
        },
        {
            level: 3,
            title: '3. Fixing the Simulated RBAC Policy',
            speaker: 'Elena Ward',
            explanation:
                'Open the Policy & Detection Lab tab, enable **Enforce Resource Ownership** on `rule_customer_invoices`, keep both `customer` and `support_auditor` roles intact, and click **Run Regression Tests** (`4/4` must pass).',
        },
    ],
    sec_003: [
        {
            level: 1,
            title: '1. Trust Boundaries & Asset Inventory',
            speaker: 'Elena Ward',
            explanation:
                'When two departments disagree about an old host (`ARCHIVE-MIRR-02`), inspect live firewall rules rather than trusting outdated decommission spreadsheets.',
        },
        {
            level: 2,
            title: '2. Segmenting ARCHIVE-MIRR-02 in Network Lab',
            speaker: 'Daniel Brooks',
            explanation:
                'Open **Network Lab**, flip the two firewall rules originating from `ARCHIVE-MIRR-02` (`to App Server API` and `to Primary Database`) to **DENY**, while keeping workstation and app->DB traffic on **ALLOW**.',
        },
        {
            level: 3,
            title: '3. Completing Audit Report',
            speaker: 'Elena Ward',
            explanation:
                'Run Policy Simulation inside Network Lab (`4/4` checks pass), validate the unsegmented host deduction, and submit your SEC-003 Incident Report inside Security Center.',
        },
    ],
};
