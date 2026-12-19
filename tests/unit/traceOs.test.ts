import { describe, expect, it } from 'vitest';
import { getVisibleMessages } from '@/content/messages/traceOsMessages';
import {
    normalizeVirtualPath,
    VirtualFileSystem,
} from '@/features/trace-os/filesystem/VirtualFileSystem';
import {
    getAvailableAppsForSession,
    TRACE_OS_APPS,
} from '@/features/trace-os/registry/appRegistry';
import { executeTerminalCommand } from '@/features/trace-os/terminal/TerminalRegistry';
import { WindowManager } from '@/features/trace-os/windows/WindowManager';
import { WORKSTATIONS, WorkstationManager } from '@/game/systems/WorkstationManager';
import { createInitialStoryFlags, migrateSaveData } from '@/lib/save/localSave';

describe('TRACE OS Registry, WorkstationManager & VirtualFileSystem', () => {
    it('filters applications strictly by workstation and career', () => {
        const flags = createInitialStoryFlags();
        const personalApps = getAvailableAppsForSession(
            'ws_apartment_pc',
            'python_engineer',
            flags,
        ).map((a) => a.id);
        expect(personalApps).toContain('messages');
        expect(personalApps).toContain('file_explorer');
        expect(personalApps).not.toContain('code_studio');
        expect(personalApps).not.toContain('security_center');

        const engApps = getAvailableAppsForSession(
            'ws_engineering_b2',
            'python_engineer',
            flags,
        ).map((a) => a.id);
        expect(engApps).toContain('code_studio');
        expect(engApps).not.toContain('security_center');

        const secApps = getAvailableAppsForSession(
            'ws_security_a2',
            'cybersecurity_engineer',
            flags,
        ).map((a) => a.id);
        expect(secApps).toContain('security_center');
        expect(secApps).not.toContain('code_studio');
    });

    it('enforces colleague and career access rules on department workstations', () => {
        expect(
            WorkstationManager.checkAccess('ws_apartment_pc', 'python_engineer', []).allowed,
        ).toBe(true);
        expect(
            WorkstationManager.checkAccess('ws_engineering_b2', 'python_engineer', []).allowed,
        ).toBe(false);
        expect(
            WorkstationManager.checkAccess('ws_engineering_b2', 'python_engineer', [
                'speak_to_colleague',
            ]).allowed,
        ).toBe(true);
        expect(
            WorkstationManager.checkAccess('ws_security_a2', 'python_engineer', [
                'speak_to_colleague',
            ]).allowed,
        ).toBe(false);
    });

    it('normalizes virtual paths cleanly and prevents traversal outside sandbox root', () => {
        expect(
            normalizeVirtualPath(
                '/home/intern/engineering/../documents/welcome.txt',
                '/home/intern',
                '/home/intern',
            ),
        ).toBe('/home/intern/documents/welcome.txt');
        expect(normalizeVirtualPath('../../../../etc/passwd', '/home/intern', '/home/intern')).toBe(
            '/home/intern',
        );
        expect(normalizeVirtualPath('../../../../etc/passwd', '/home/intern', '/home')).toBe(
            '/home',
        );
    });

    it('lists and reads virtual workstation files with local edit overrides cleanly', () => {
        const ctx = {
            workstationId: 'ws_engineering_b2' as const,
            storyProgress: createInitialStoryFlags(),
            fileEdits: {
                '/home/intern/engineering/report.py': 'print("edited")',
            },
        };
        const dirEntries = VirtualFileSystem.listDirectory('/home/intern', ctx);
        expect(dirEntries.map((e) => e.name)).toEqual([
            'archive',
            'documents',
            'engineering',
            'reports',
        ]);

        const editedPy = VirtualFileSystem.getNode('/home/intern/engineering/report.py', ctx);
        expect(editedPy?.readOnly).toBe(false);
        expect(editedPy?.content).toBe('print("edited")');

        const notice = VirtualFileSystem.getNode('/home/intern/archive/restricted-notice.txt', ctx);
        expect(notice?.readOnly).toBe(true);
        expect(notice?.evidenceId).toBe('ev_archive_notice_file');
    });
});

describe('TRACE OS TerminalRegistry, WindowManager, Messages & Save v4 Migration', () => {
    it('executes safe virtual commands and rejects unsupported host commands cleanly', () => {
        const ws = WORKSTATIONS.ws_engineering_b2;
        const fsContext = {
            workstationId: ws.id,
            storyProgress: createInitialStoryFlags(),
            fileEdits: {},
        };

        const pwdRes = executeTerminalCommand('pwd', {
            workstation: ws,
            cwd: '/home/intern',
            history: [],
            fsContext,
        });
        expect(pwdRes.outputLines).toEqual(['/home/intern']);

        const lsRes = executeTerminalCommand('ls', {
            workstation: ws,
            cwd: '/home/intern',
            history: ['pwd'],
            fsContext,
        });
        expect(lsRes.outputLines[0]).toContain('documents/');

        const catRes = executeTerminalCommand('cat documents/welcome.txt', {
            workstation: ws,
            cwd: '/home/intern',
            history: [],
            fsContext,
        });
        expect(catRes.outputLines[0]).toBe('Welcome to Acme Labs.');

        const unsupported = executeTerminalCommand('curl https://example.com', {
            workstation: ws,
            cwd: '/home/intern',
            history: [],
            fsContext,
        });
        expect(unsupported.outputLines.join(' ')).toContain('not supported in TRACE OS');
    });

    it('manages singleton windows, stacking zIndex, and viewport bounds clamping', () => {
        const vp = { width: 1024, height: 640 };
        let windows = WindowManager.openWindow([], TRACE_OS_APPS.messages, vp);
        windows = WindowManager.openWindow(windows, TRACE_OS_APPS.terminal, vp);
        expect(windows).toHaveLength(2);

        // Re-opening singleton Messages focuses rather than duplicating
        windows = WindowManager.openWindow(windows, TRACE_OS_APPS.messages, vp);
        expect(windows).toHaveLength(2);
        expect(WindowManager.getTopFocusedWindow(windows)?.appId).toBe('messages');

        // Moving out of negative bounds clamps safely back into viewport
        const moved = WindowManager.moveWindow(windows, windows[0].windowId, -500, -200, vp);
        expect(moved[0].x).toBeGreaterThanOrEqual(8);
        expect(moved[0].y).toBeGreaterThanOrEqual(8);
    });

    it('unlocks career-specific messages conditionally based on story flags', () => {
        const flags = createInitialStoryFlags();
        const pyInitial = getVisibleMessages({
            career: 'python_engineer',
            storyProgress: flags,
        }).map((m) => m.id);
        expect(pyInitial).toEqual(['msg_acme_onboarding', 'msg_informant_n']);

        flags.metMentor = true;
        flags.spokeToColleague = true;
        const pyUnlocked = getVisibleMessages({
            career: 'python_engineer',
            storyProgress: flags,
        }).map((m) => m.id);
        expect(pyUnlocked).toContain('msg_adrian_py001');
        expect(pyUnlocked).toContain('msg_maya_unusual');
        expect(pyUnlocked).not.toContain('msg_elena_sec001');
    });

    it('migrates TRACE-003 v3 saves cleanly to TRACE-004 v4 without data loss', () => {
        const v3Save = {
            version: 3,
            characterId: 'trc-sam-2032',
            playerName: 'Sam',
            career: 'python_engineer',
            rank: 'Engineering Intern',
            level: 3,
            xp: 30,
            xpToNext: 300,
            totalXp: 330,
            skillPoints: 2,
            unlockedSkills: ['py_data_types'],
            unlockedAbilities: ['ability_transaction_validator'],
            credits: 200,
            reputation: {
                acmeReputation: 25,
                mentorTrust: 10,
                colleagueTrust: 10,
                npcRelationships: {},
            },
            currentMap: 'engineering_dept',
            playerPosition: { x: 168, y: 280, facing: 'up' },
            discoveredLocations: ['apartment', 'nova_city', 'acme_reception', 'engineering_dept'],
            questStates: { quest_a_new_beginning: 'completed', py_001: 'active' },
            trackedQuestId: 'py_001',
            completedObjectives: ['locate_assigned_workstation'],
            completedMissions: [],
            collectedItems: ['personal_laptop', 'acme_employee_id'],
            inventory: [
                {
                    itemId: 'personal_laptop',
                    quantity: 1,
                    acquiredAt: '2026-12-17T00:00:00.000Z',
                },
            ],
            collectedEvidence: [],
            evidenceConnections: [],
            investigationNotes: [],
            rewardTransactions: [],
            storyProgress: createInitialStoryFlags(),
            readMessageIds: ['msg_acme_onboarding'],
            knownNpcIds: ['npc_adrian'],
            collectedObservations: [],
            unlockedMissions: ['py_001'],
            selectedChoices: [],
            updatedAt: '2026-12-17T00:00:00.000Z',
        };

        const upgraded = migrateSaveData(v3Save);
        expect(upgraded).not.toBeNull();
        expect(upgraded?.version).toBe(8);
        expect(upgraded?.unlockedSkills).toEqual(['py_data_types']);
        expect(upgraded?.trackedQuestId).toBe('py_001');
        expect(upgraded?.virtualFileEdits).toEqual({});
    });
});
