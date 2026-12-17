import type {
    TraceOsAppDefinition,
    TraceOsAppId,
    WorkstationId,
} from '@/features/trace-os/types/traceOs';
import type { CareerId, StoryFlags } from '@/types/game';

export const TRACE_OS_APPS: Record<TraceOsAppId, TraceOsAppDefinition> = {
    messages: {
        id: 'messages',
        name: 'Messages',
        shortLabel: 'Messages',
        description: 'Encrypted relay and internal Acme Labs communication client.',
        iconName: 'mail',
        workstations: ['ws_apartment_pc', 'ws_engineering_b2', 'ws_security_a2'],
        defaultWidth: 760,
        defaultHeight: 460,
        singleton: true,
        requiredPermission: 'User Communications',
        shortcutHint: 'Alt+1',
    },
    file_explorer: {
        id: 'file_explorer',
        name: 'File Explorer',
        shortLabel: 'Files',
        description: 'Browse synthetic directories, logs, spreadsheets, and project READMEs.',
        iconName: 'folder',
        workstations: ['ws_apartment_pc', 'ws_engineering_b2', 'ws_security_a2'],
        defaultWidth: 780,
        defaultHeight: 470,
        singleton: true,
        requiredPermission: 'VirtualFS Read/Edit',
        shortcutHint: 'Alt+2',
    },
    work_portal: {
        id: 'work_portal',
        name: 'Work Portal',
        shortLabel: 'Work Portal',
        description: 'Departmental assignment tracker synced directly with the TRACE Quest Engine.',
        iconName: 'briefcase',
        workstations: ['ws_engineering_b2', 'ws_security_a2'],
        defaultWidth: 760,
        defaultHeight: 470,
        singleton: true,
        requiredPermission: 'Acme Employee Clearance L2',
        shortcutHint: 'Alt+3',
    },
    terminal: {
        id: 'terminal',
        name: 'Terminal',
        shortLabel: 'Terminal',
        description:
            'Deterministic simulated terminal scoped strictly to your virtual workstation.',
        iconName: 'terminal',
        workstations: ['ws_engineering_b2', 'ws_security_a2'],
        defaultWidth: 700,
        defaultHeight: 430,
        singleton: true,
        requiredPermission: 'Workstation CLI Sandbox',
        shortcutHint: 'Alt+4',
    },
    code_studio: {
        id: 'code_studio',
        name: 'Code Studio',
        shortLabel: 'Code Studio',
        description:
            'Monaco workbench with isolated Pyodide Python execution, behavioural test runner, and Adrian Cole hints.',
        iconName: 'code',
        workstations: ['ws_engineering_b2'],
        careerRestriction: 'python_engineer',
        defaultWidth: 920,
        defaultHeight: 550,
        singleton: true,
        requiredPermission: 'Software Engineering Dept.',
        shortcutHint: 'Alt+5',
    },
    toolbox: {
        id: 'toolbox',
        name: 'Toolbox',
        shortLabel: 'Toolbox',
        description:
            'Inspect and run unlocked Python & Cybersecurity equipment against approved synthetic datasets.',
        iconName: 'wrench',
        workstations: ['ws_engineering_b2', 'ws_security_a2'],
        defaultWidth: 820,
        defaultHeight: 500,
        singleton: true,
        requiredPermission: 'Department Software Equipment',
        shortcutHint: 'Alt+6',
    },
    security_center: {
        id: 'security_center',
        name: 'Security Center',
        shortLabel: 'Security Ctr',
        description:
            'Simulated SOC workbench with telemetry filtering, chronological timeline, deduction board, RBAC regression, detection rules, and incident reporting.',
        iconName: 'shield',
        workstations: ['ws_security_a2'],
        careerRestriction: 'cybersecurity_engineer',
        defaultWidth: 940,
        defaultHeight: 560,
        singleton: true,
        requiredPermission: 'Security Operations Dept.',
        shortcutHint: 'Alt+5',
    },
    network_lab: {
        id: 'network_lab',
        name: 'Network Lab',
        shortLabel: 'Network Lab',
        description: 'Interactive fictional network topology and firewall segmentation simulator.',
        iconName: 'network',
        workstations: ['ws_security_a2'],
        careerRestriction: 'cybersecurity_engineer',
        defaultWidth: 880,
        defaultHeight: 530,
        singleton: true,
        requiredPermission: 'SOC Network Architecture',
        shortcutHint: 'Alt+9',
    },
    evidence: {
        id: 'evidence',
        name: 'Evidence',
        shortLabel: 'Evidence',
        description: 'Case artifacts, source reliability classification, and hypothesis board.',
        iconName: 'search',
        workstations: ['ws_engineering_b2', 'ws_security_a2'],
        defaultWidth: 820,
        defaultHeight: 500,
        singleton: true,
        requiredPermission: 'Investigator Evidence Log',
        shortcutHint: 'Alt+6',
    },
    knowledge_base: {
        id: 'knowledge_base',
        name: 'Knowledge Base',
        shortLabel: 'Knowledge',
        description: 'Career reference articles, real workplace examples, and debugging guides.',
        iconName: 'book',
        workstations: ['ws_apartment_pc', 'ws_engineering_b2', 'ws_security_a2'],
        defaultWidth: 780,
        defaultHeight: 480,
        singleton: true,
        requiredPermission: 'Internal Documentation',
        shortcutHint: 'Alt+7',
    },
    journal: {
        id: 'journal',
        name: 'Journal Summary',
        shortLabel: 'Journal',
        description:
            'Quick view of active quest objectives and Nova City locations inside TRACE OS.',
        iconName: 'compass',
        workstations: ['ws_apartment_pc', 'ws_engineering_b2', 'ws_security_a2'],
        defaultWidth: 680,
        defaultHeight: 440,
        singleton: true,
        requiredPermission: 'Personal Investigator Log',
        shortcutHint: 'Alt+8',
    },
    settings: {
        id: 'settings',
        name: 'Settings',
        shortLabel: 'Settings',
        description: 'Workstation audio, typography, motion, theme, and hotkey preferences.',
        iconName: 'sliders',
        workstations: ['ws_apartment_pc', 'ws_engineering_b2', 'ws_security_a2'],
        defaultWidth: 640,
        defaultHeight: 470,
        singleton: true,
        requiredPermission: 'User Preferences',
        shortcutHint: 'Alt+9',
    },
};

export const TRACE_OS_APP_LIST: TraceOsAppDefinition[] = Object.values(TRACE_OS_APPS);

export function getAvailableAppsForSession(
    workstationId: WorkstationId,
    career: CareerId,
    storyProgress: StoryFlags,
): TraceOsAppDefinition[] {
    return TRACE_OS_APP_LIST.filter((app) => {
        if (!app.workstations.includes(workstationId)) return false;
        if (app.careerRestriction && app.careerRestriction !== career) return false;
        if (
            app.storyPrerequisiteFlags &&
            app.storyPrerequisiteFlags.some((f) => !storyProgress[f])
        ) {
            return false;
        }
        return true;
    });
}
