import type {
    TraceOsAppId,
    WorkstationDefinition,
    WorkstationId,
} from '@/features/trace-os/types/traceOs';
import type { CareerId, MapId, ObjectiveId } from '@/types/game';

export const WORKSTATIONS: Record<WorkstationId, WorkstationDefinition> = {
    ws_apartment_pc: {
        id: 'ws_apartment_pc',
        name: 'Personal Laptop — Apartment 4B',
        hostname: 'APT-4B-PERSONAL',
        locationMapId: 'apartment',
        userAccountLabel: 'personal@novacity.local',
        rootPath: '/home',
        homePath: '/home/user',
        availableApps: ['messages', 'file_explorer', 'knowledge_base', 'journal', 'settings'],
        defaultOpenApps: ['messages'],
        welcomeBanner: 'TRACE OS Personal Session • Offline Local Sandbox',
    },
    ws_engineering_b2: {
        id: 'ws_engineering_b2',
        name: 'Engineering Workstation — Desk B2',
        hostname: 'ACME-ENG-B2',
        locationMapId: 'engineering_dept',
        userAccountLabel: 'intern@eng.acmelabs.internal',
        rootPath: '/home',
        homePath: '/home/intern',
        careerRequirement: 'python_engineer',
        availableApps: [
            'messages',
            'work_portal',
            'file_explorer',
            'terminal',
            'code_studio',
            'toolbox',
            'knowledge_base',
            'evidence',
            'journal',
            'settings',
        ],
        defaultOpenApps: ['work_portal'],
        welcomeBanner: 'Acme Labs Software Engineering Division • Isolated Python Sandbox',
    },
    ws_security_a2: {
        id: 'ws_security_a2',
        name: 'Security Workstation — SOC Pod A2',
        hostname: 'ACME-SOC-A2',
        locationMapId: 'security_dept',
        userAccountLabel: 'analyst@sec.acmelabs.internal',
        rootPath: '/home',
        homePath: '/home/analyst',
        careerRequirement: 'cybersecurity_engineer',
        availableApps: [
            'messages',
            'work_portal',
            'file_explorer',
            'terminal',
            'security_center',
            'network_lab',
            'toolbox',
            'evidence',
            'knowledge_base',
            'journal',
            'settings',
        ],
        defaultOpenApps: ['work_portal'],
        welcomeBanner: 'Acme Labs Security Operations • Deterministic Investigation Lab',
    },
};

export interface WorkstationAccessResult {
    allowed: boolean;
    reason?: string;
    blockedDialogueId?: string;
}

export class WorkstationManager {
    static getWorkstation(id: WorkstationId): WorkstationDefinition {
        return WORKSTATIONS[id];
    }

    static resolveForWorldTarget(targetId: string, mapId: MapId): WorkstationDefinition | null {
        if (targetId === 'laptop_workstation' || mapId === 'apartment') {
            return WORKSTATIONS.ws_apartment_pc;
        }
        if (targetId === 'workstation_python' || mapId === 'engineering_dept') {
            return WORKSTATIONS.ws_engineering_b2;
        }
        if (
            targetId === 'workstation_security' ||
            mapId === 'security_dept' ||
            mapId === 'forensics_lab'
        ) {
            return WORKSTATIONS.ws_security_a2;
        }
        return null;
    }

    static checkAccess(
        workstationId: WorkstationId,
        career: CareerId,
        completedObjectives: ObjectiveId[],
    ): WorkstationAccessResult {
        const ws = WORKSTATIONS[workstationId];
        if (!ws) {
            return { allowed: false, reason: 'Unknown workstation.' };
        }
        if (ws.careerRequirement && ws.careerRequirement !== career) {
            return {
                allowed: false,
                reason: `This terminal belongs to the ${ws.careerRequirement === 'python_engineer' ? 'Engineering' : 'Security'} department.`,
            };
        }
        if (
            workstationId !== 'ws_apartment_pc' &&
            !completedObjectives.includes('speak_to_colleague')
        ) {
            return {
                allowed: false,
                reason: 'Speak with your mentor and department colleague before signing into your corporate workstation.',
                blockedDialogueId: 'workstation_wait_colleague',
            };
        }
        return { allowed: true };
    }

    static isAppEnabledForWorkstation(workstationId: WorkstationId, appId: TraceOsAppId): boolean {
        const ws = WORKSTATIONS[workstationId];
        return ws ? ws.availableApps.includes(appId) : false;
    }
}
