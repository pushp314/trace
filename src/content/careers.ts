import type {
    CareerDefinition,
    CareerId,
    CareerRankDefinition,
    MissionDefinition,
    MissionId,
} from '@/types/game';

export const CAREERS: Record<CareerId, CareerDefinition> = {
    python_engineer: {
        id: 'python_engineer',
        title: 'Python Engineer',
        startingRank: 'Engineering Intern',
        department: 'Software Engineering Department',
        departmentMapId: 'engineering_dept',
        mentorNpcId: 'npc_adrian',
        mentorName: 'Adrian Cole',
        mentorTitle: 'Senior Software Engineer',
        colleagueNpcId: 'npc_maya',
        colleagueName: 'Maya Chen',
        description:
            'Analyze data pipelines, build backend tools, and trace anomalies inside Acme Labs services using Python.',
        progressionPath: [
            'Engineering Intern',
            'Junior Python Developer',
            'Software Engineer',
            'Backend Engineer',
            'Automation Engineer',
            'Senior Python Engineer',
            'Principal Engineer',
        ],
        spriteKey: 'player-python',
        portraitPath: '/assets/portraits/portrait-player-python.png',
        accentColor: '#58B5A6',
    },
    cybersecurity_engineer: {
        id: 'cybersecurity_engineer',
        title: 'Cybersecurity Engineer',
        startingRank: 'Security Intern',
        department: 'Security Department',
        departmentMapId: 'security_dept',
        mentorNpcId: 'npc_elena',
        mentorName: 'Elena Ward',
        mentorTitle: 'Senior Security Engineer',
        colleagueNpcId: 'npc_daniel',
        colleagueName: 'Daniel Brooks',
        description:
            'Investigate access logs, audit suspicious permissions, and uncover hidden digital footprints across Acme Labs.',
        progressionPath: [
            'Security Intern',
            'Junior Security Analyst',
            'Security Analyst',
            'Security Engineer',
            'Incident Investigator',
            'Senior Security Engineer',
            'Principal Investigator',
        ],
        spriteKey: 'player-security',
        portraitPath: '/assets/portraits/portrait-player-security.png',
        accentColor: '#D7AC61',
    },
};

export const CAREER_RANKS: Record<CareerId, CareerRankDefinition[]> = {
    python_engineer: [
        {
            id: 'py_rank_1',
            title: 'Engineering Intern',
            minLevel: 1,
            requiredMissionIds: [],
            requiredSkillIds: [],
            description: 'Initial onboarding engineering cohort at Acme Labs.',
        },
        {
            id: 'py_rank_2',
            title: 'Junior Python Developer',
            minLevel: 6,
            requiredMissionIds: ['py_001'],
            requiredSkillIds: ['py_data_types', 'py_control_flow'],
            description: 'Trusted with production bug triage and typed script repairs.',
        },
        {
            id: 'py_rank_3',
            title: 'Software Engineer',
            minLevel: 11,
            requiredMissionIds: ['py_001'],
            requiredSkillIds: ['py_functions', 'py_testing'],
            description: 'Builds modular, test-verified internal services and packages.',
        },
        {
            id: 'py_rank_4',
            title: 'Backend Engineer',
            minLevel: 21,
            requiredMissionIds: ['py_001'],
            requiredSkillIds: ['py_rest_apis', 'py_databases'],
            description: 'Designs authenticated API services and persistent ledger schemas.',
        },
        {
            id: 'py_rank_5',
            title: 'Automation Engineer',
            minLevel: 31,
            requiredMissionIds: ['py_001'],
            requiredSkillIds: ['py_automation_scripts', 'py_async'],
            description: 'Maintains high-throughput data pipelines and batch forensics.',
        },
        {
            id: 'py_rank_6',
            title: 'Senior Python Engineer',
            minLevel: 41,
            requiredMissionIds: ['py_001'],
            requiredSkillIds: ['py_architecture', 'py_background'],
            description: 'Mentors junior developers and audits core engineering architecture.',
        },
        {
            id: 'py_rank_7',
            title: 'Principal Engineer',
            minLevel: 51,
            requiredMissionIds: ['py_001'],
            requiredSkillIds: ['py_architecture', 'py_auth_fundamentals', 'py_background'],
            description: 'Top technical authority in Acme Labs Software Engineering.',
        },
    ],
    cybersecurity_engineer: [
        {
            id: 'sec_rank_1',
            title: 'Security Intern',
            minLevel: 1,
            requiredMissionIds: [],
            requiredSkillIds: [],
            description: 'Initial SOC onboarding cohort under Elena Ward.',
        },
        {
            id: 'sec_rank_2',
            title: 'Junior Security Analyst',
            minLevel: 6,
            requiredMissionIds: ['sec_001'],
            requiredSkillIds: ['sec_http_net', 'sec_log_analysis'],
            description: 'Performs evidence-first triage on authentication anomalies.',
        },
        {
            id: 'sec_rank_3',
            title: 'Security Analyst',
            minLevel: 11,
            requiredMissionIds: ['sec_001'],
            requiredSkillIds: ['sec_authentication', 'sec_evidence_correlation'],
            description: 'Correlates cross-system telemetry and produces incident timelines.',
        },
        {
            id: 'sec_rank_4',
            title: 'Security Engineer',
            minLevel: 21,
            requiredMissionIds: ['sec_001'],
            requiredSkillIds: ['sec_code_review', 'sec_access_control'],
            description: 'Audits application boundaries and builds preventive controls.',
        },
        {
            id: 'sec_rank_5',
            title: 'Incident Investigator',
            minLevel: 31,
            requiredMissionIds: ['sec_001'],
            requiredSkillIds: ['sec_forensics', 'sec_incident_response'],
            description: 'Leads complex forensic investigations across compromised systems.',
        },
        {
            id: 'sec_rank_6',
            title: 'Senior Security Engineer',
            minLevel: 41,
            requiredMissionIds: ['sec_001'],
            requiredSkillIds: ['sec_detection_rules', 'sec_hardening'],
            description: 'Designs enterprise detection rules and threat-model reviews.',
        },
        {
            id: 'sec_rank_7',
            title: 'Principal Investigator',
            minLevel: 51,
            requiredMissionIds: ['sec_001'],
            requiredSkillIds: ['sec_threat_modelling', 'sec_hardening', 'sec_regression'],
            description: 'Leads executive-level forensic and architectural security audits.',
        },
    ],
};

export const CAREER_LIST: CareerDefinition[] = [
    CAREERS.python_engineer,
    CAREERS.cybersecurity_engineer,
];

export const MISSIONS: Record<MissionId, MissionDefinition> = {
    py_001: {
        id: 'py_001',
        code: 'PY-001',
        title: 'The Broken Routine',
        career: 'python_engineer',
        summary:
            'A Python transaction-processing script is failing because incoming data is not represented using the expected types.',
        context:
            'Finance reported missing morning totals from the nightly ledger aggregator. Inspect the input types and repair the conversion routine.',
        assignedBy: 'Adrian Cole & Maya Chen',
        workstationLocation: 'Engineering Department — Desk B2',
    },
    py_002: {
        id: 'py_002',
        code: 'PY-002',
        title: 'The Missing Records',
        career: 'python_engineer',
        summary:
            'Customer records silently vanished from an export utility. Build a reliable validation helper separating accepted, rejected, and inactive rows.',
        context:
            'Maya Chen traced disappearing export rows to missing dictionary keys and unhandled string parsing failures. Preserve rejected anomalies instead of deleting them.',
        assignedBy: 'Maya Chen & Adrian Cole',
        workstationLocation: 'Engineering Department — Desk B2',
    },
    py_003: {
        id: 'py_003',
        code: 'PY-003',
        title: 'The Duplicate Employee',
        career: 'python_engineer',
        summary:
            'Conflicting employee directory entries share identical identifiers. Build a factual comparison utility for manual HR review.',
        context:
            'Cross-check active HR records against Building-B legacy snapshots to list conflicting attributes without making unverified accusations.',
        assignedBy: 'Adrian Cole & Maya Chen',
        workstationLocation: 'Engineering Department — Desk B2',
    },
    sec_001: {
        id: 'sec_001',
        code: 'SEC-001',
        title: 'The Midnight Login',
        career: 'cybersecurity_engineer',
        summary:
            'Suspicious fictional authentication records require investigation and evidence-based analysis.',
        context:
            'An employee flagged an off-hours authentication event from last night. Compare session timestamps, terminal origins, post-login activity, and access grants before drawing conclusions.',
        assignedBy: 'Elena Ward & Daniel Brooks',
        workstationLocation: 'Security Department — SOC Pod A2',
    },
    sec_002: {
        id: 'sec_002',
        code: 'SEC-002',
        title: "Someone Else's Records",
        career: 'cybersecurity_engineer',
        summary:
            'A customer reported viewing invoices belonging to another tenant. Audit RBAC and ownership enforcement rules.',
        context:
            'Engineering says login works fine, yet access-decision telemetry shows missing resource-ownership enforcement on customer invoice endpoints.',
        assignedBy: 'Elena Ward',
        workstationLocation: 'Security Department — SOC Pod A2',
    },
    sec_003: {
        id: 'sec_003',
        code: 'SEC-003',
        title: 'The Forgotten Server',
        career: 'cybersecurity_engineer',
        summary:
            'An archival host (`ARCHIVE-MIRR-02`) still appears reachable across internal subnets despite official decommissioning records.',
        context:
            'Inspect simulated network topology, segment legacy infrastructure, and tune detection alerts without false-positive fatigue.',
        assignedBy: 'Elena Ward & Daniel Brooks',
        workstationLocation: 'Security Department — Forensics & Network Lab',
    },
};
