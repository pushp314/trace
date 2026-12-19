import type { CareerId, MapId, MissionId, ObjectiveId } from '@/types/game';

export type WorkstationId =
    | 'ws_apartment_pc'
    | 'ws_engineering_b2'
    | 'ws_security_a2'
    | 'ws_novabank_kiosk';

export type TraceOsAppId =
    | 'messages'
    | 'file_explorer'
    | 'work_portal'
    | 'terminal'
    | 'code_studio'
    | 'toolbox'
    | 'security_center'
    | 'network_lab'
    | 'evidence'
    | 'knowledge_base'
    | 'journal'
    | 'settings'
    | 'novabank'
    | 'careerhub'
    | 'finance'
    | 'commerce';

export type VirtualFileExt = 'txt' | 'md' | 'json' | 'csv' | 'py' | 'log';

export interface VirtualFileNode {
    id: string;
    name: string;
    path: string;
    parentPath: string;
    kind: 'dir' | 'file';
    extension?: VirtualFileExt;
    content?: string;
    readOnly: boolean;
    owner: string;
    workstations: WorkstationId[];
    questId?: string;
    evidenceId?: string;
    requiredFlags?: string[];
    description?: string;
}

export interface WorkstationDefinition {
    id: WorkstationId;
    name: string;
    hostname: string;
    locationMapId: MapId;
    userAccountLabel: string;
    rootPath: string;
    homePath: string;
    careerRequirement?: CareerId;
    availableApps: TraceOsAppId[];
    defaultOpenApps: TraceOsAppId[];
    welcomeBanner: string;
}

export interface TraceOsAppDefinition {
    id: TraceOsAppId;
    name: string;
    shortLabel: string;
    description: string;
    iconName:
        | 'mail'
        | 'folder'
        | 'briefcase'
        | 'terminal'
        | 'code'
        | 'shield'
        | 'search'
        | 'book'
        | 'compass'
        | 'sliders'
        | 'wrench'
        | 'network';
    workstations: WorkstationId[];
    careerRestriction?: CareerId;
    storyPrerequisiteFlags?: string[];
    defaultWidth: number;
    defaultHeight: number;
    singleton: boolean;
    requiredPermission: string;
    shortcutHint: string;
    plannedFutureNotes?: string;
}

export interface WindowInstanceState {
    windowId: string;
    appId: TraceOsAppId;
    title: string;
    x: number;
    y: number;
    width: number;
    height: number;
    minimized: boolean;
    maximized: boolean;
    zIndex: number;
    launchPayload?: {
        filePath?: string;
        articleId?: string;
        messageId?: string;
        incidentId?: string;
        missionId?: MissionId;
        toolId?: string;
    };
}

export interface TraceOsMessageReplyOption {
    id: string;
    label: string;
    replyText: string;
    setsFlag?: string;
    evidenceId?: string;
}

export interface TraceOsMessageDefinition {
    id: string;
    threadId: string;
    senderName: string;
    senderRole: string;
    senderAddress: string;
    timestamp: string;
    subject: string;
    body: string;
    tag: 'work' | 'encrypted' | 'personal' | 'mentor';
    career?: CareerId;
    workstations?: WorkstationId[];
    requiredFlags?: string[];
    requiredObjectives?: ObjectiveId[];
    attachmentPaths?: string[];
    triggersObjectiveId?: ObjectiveId;
    grantsEvidenceId?: string;
    replyOptions?: TraceOsMessageReplyOption[];
}

export interface KnowledgeArticleDefinition {
    id: string;
    career: CareerId;
    topic: string;
    title: string;
    relatedMissionId?: MissionId;
    explanation: string;
    workplaceScenario: string;
    codeOrLogExample: string;
    whyItMatters: string;
}

export interface SecurityAuthEvent {
    id: string;
    incidentId: string;
    timestamp: string;
    user: string;
    category?:
        'auth' | 'access_control' | 'application' | 'device' | 'network' | 'policy' | 'historical';
    eventType:
        | 'failed_login'
        | 'successful_login'
        | 'session_terminated'
        | 'recognized_device'
        | 'access_allowed'
        | 'access_denied'
        | 'policy_override'
        | 'config_anomaly';
    sourceIp: string;
    device: string;
    service?: string;
    severity: 'info' | 'low' | 'medium' | 'high';
    summary: string;
    details?: string;
    sourceFile?: string;
    important?: boolean;
    confidence?: 'observed' | 'reported' | 'corroborated';
    evidenceId?: string;
}

export interface SecurityIncidentDefinition {
    id: string;
    code: string;
    title: string;
    severity: 'medium' | 'low' | 'high';
    status:
        | 'under_triage'
        | 'assigned'
        | 'investigation_in_progress'
        | 'resolved'
        | 'pending_trace_006';
    assignedAnalyst: string;
    summary: string;
    triageGuidance: string;
    relatedFilePaths: string[];
    missionId: MissionId;
}

export interface WorkstationNotification {
    id: string;
    dedupeKey: string;
    category: 'message' | 'assignment' | 'objective' | 'evidence' | 'file' | 'mentor' | 'story';
    title: string;
    body: string;
    createdAt: string;
    read: boolean;
}
