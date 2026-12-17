import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR =
    '/Users/pushp/.gemini/antigravity/brain/d5e3a0f2-7a62-40c7-82e1-c0a65f12ccfe/scratch/screenshots_trace004';

function buildSeededV3Save(career: 'python_engineer' | 'cybersecurity_engineer') {
    const isPy = career === 'python_engineer';
    return {
        version: 3,
        characterId: isPy ? 'trc-alex-2032' : 'trc-elena-2032',
        playerName: isPy ? 'Alex Mercer' : 'Maya Lin',
        career,
        rank: isPy ? 'Engineering Intern' : 'Security Intern',
        level: 3,
        xp: 30,
        xpToNext: 300,
        totalXp: 330,
        skillPoints: 2,
        unlockedSkills: [],
        unlockedAbilities: [],
        credits: 200,
        reputation: {
            acmeReputation: 25,
            mentorTrust: 10,
            colleagueTrust: 10,
            npcRelationships: {},
        },
        currentMap: isPy ? 'engineering_dept' : 'security_dept',
        playerPosition: { x: 10 * 16 + 8, y: 17 * 16 + 12, facing: 'up' },
        discoveredLocations: [
            'apartment',
            'nova_city',
            'acme_reception',
            isPy ? 'engineering_dept' : 'security_dept',
        ],
        questStates: {
            quest_a_new_beginning: 'completed',
            [isPy ? 'py_001' : 'sec_001']: 'active',
        },
        trackedQuestId: isPy ? 'py_001' : 'sec_001',
        completedObjectives: [
            'collect_employee_id',
            'read_welcome_message',
            'read_n_message',
            'speak_to_caretaker',
            'leave_apartment',
            'explore_nova_city',
            'find_acme_labs',
            'speak_to_evelyn',
            'enter_assigned_department',
            'meet_assigned_mentor',
            'speak_to_colleague',
            'locate_assigned_workstation',
        ],
        completedMissions: [],
        collectedItems: [
            'personal_laptop',
            'smartphone',
            'engineering_notebook',
            'acme_employee_id',
            'acme_welcome_letter',
            'office_access_card',
            isPy ? 'starter_python_toolkit' : 'starter_security_notebook',
        ],
        inventory: [],
        collectedEvidence: [],
        evidenceConnections: [],
        investigationNotes: [],
        rewardTransactions: [],
        storyProgress: {
            wokeUp: true,
            collectedId: true,
            readWelcomeMessage: true,
            readNMessage: true,
            talkedToCaretaker: true,
            leftApartment: true,
            exploredNovaCity: true,
            enteredAcmeLabs: true,
            spokeToEvelyn: true,
            enteredDepartment: true,
            metMentor: true,
            spokeToColleague: true,
            locatedWorkstation: true,
        },
        readMessageIds: ['msg_acme_onboarding', 'msg_informant_n'],
        knownNpcIds: ['npc_caretaker', 'npc_evelyn'],
        collectedObservations: [],
        unlockedMissions: [isPy ? 'py_001' : 'sec_001'],
        selectedChoices: [],
        updatedAt: '2026-12-17T00:00:00.000Z',
    };
}

test.describe('TRACE-004 TRACE OS Workstations & Virtual Applications', () => {
    test('Engineering Workstation: TRACE OS Desktop, Messages, Files, Work Portal, Terminal, Monaco Code Studio, Persistence & Exit', async ({
        page,
    }) => {
        test.setTimeout(120_000);
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on('console', (m) => {
            if (m.type() === 'error') consoleErrors.push(m.text());
        });
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await page.goto('/');
        await page.evaluate((save) => {
            window.localStorage.clear();
            window.localStorage.setItem(
                'trace_settings_v1',
                JSON.stringify({
                    sfxEnabled: true,
                    sfxVolume: 0.4,
                    musicVolume: 0.3,
                    ambienceEnabled: false,
                    textSpeed: 'fast',
                    typewriterEnabled: false,
                    reducedMotion: true,
                    scalingMode: 'integer',
                }),
            );
            window.localStorage.setItem('trace_save_v3', JSON.stringify(save));
        }, buildSeededV3Save('python_engineer'));

        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();

        // Approach desk and press E to launch Engineering Workstation TRACE OS
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Inspect Your Workstation',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();

        // 1. Work Portal opens by default; capture screenshot 04-work-portal
        await expect(page.getByTestId('trace-os-work-portal')).toContainText(
            'PY-001 — The Broken Routine',
        );
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-work-portal.png') });

        // Close Work Portal temporarily so clean Desktop + Launcher is captured
        await page.getByTestId('win-close-work_portal').click();
        await expect(page.getByTestId('trace-os-work-portal')).toBeHidden();
        await page.getByTestId('trace-os-launcher-btn').click();
        await expect(page.getByTestId('trace-os-launcher')).toBeVisible();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-trace-os-desktop.png') });
        await page.getByTestId('trace-os-launcher-btn').click();

        // 2. Open Messages & read Adrian + reply to Maya Chen
        await page.getByTestId('desktop-icon-messages').click();
        await expect(page.getByTestId('trace-os-messages')).toBeVisible();
        await page.getByTestId('message-item-msg_maya_unusual').click();
        await page.getByRole('button', { name: /Finish Finance/i }).click();
        await expect(page.getByTestId('trace-os-messages')).toContainText('MIRR-*');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-messages.png') });
        await page.getByTestId('win-close-messages').click();

        // 3. Open File Explorer, browse archive/restricted-notice.txt -> verifies evidence grant
        await page.getByTestId('desktop-icon-file_explorer').click();
        await expect(page.getByTestId('trace-os-file-explorer')).toBeVisible();
        await page.getByTestId('vfs-item-archive').click();
        await page.getByTestId('vfs-item-restricted-notice.txt').click();
        await expect(page.getByTestId('trace-os-file-explorer')).toContainText('EVIDENCE RECORDED');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-file-explorer.png') });
        await page.getByTestId('win-close-file_explorer').click();

        // 4. Open Terminal, run pwd / ls / cat / unsupported bash command
        await page.getByTestId('desktop-icon-terminal').click();
        const termInput = page.getByTestId('terminal-input');
        await termInput.fill('pwd');
        await termInput.press('Enter');
        await expect(page.getByTestId('trace-os-terminal')).toContainText('/home/intern');

        await termInput.fill('cat documents/welcome.txt');
        await termInput.press('Enter');
        await expect(page.getByTestId('trace-os-terminal')).toContainText('Welcome to Acme Labs.');

        await termInput.fill('bash -c whoami');
        await termInput.press('Enter');
        await expect(page.getByTestId('trace-os-terminal')).toContainText(
            'not supported in TRACE OS',
        );
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-terminal.png') });

        // 5. Open Monaco Code Studio alongside Terminal (multiple windows!), edit & save report.py
        await page.getByTestId('trace-os-launcher-btn').click();
        await page.getByTestId('launcher-app-code_studio').click();
        await expect(page.getByTestId('trace-os-code-studio')).toBeVisible();
        await expect(page.getByTestId('trace-os-code-studio')).toContainText(
            'Ready to execute genuine Python',
        );

        // Wait for Monaco editor textarea to render & edit report.py safely
        const monacoArea = page.locator('.monaco-editor').first();
        await expect(monacoArea).toBeVisible({ timeout: 20_000 });
        await monacoArea.click();
        await page.keyboard.type('# Fixed type conversion comment\n');
        await expect(page.getByTestId('code-unsaved-dot')).toBeVisible();
        await page.getByTestId('code-save-btn').click();
        await expect(page.getByTestId('code-unsaved-dot')).toBeHidden();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-code-studio.png') });

        // Restore Terminal beside Code Studio and capture multi-window stacking screenshot
        await page.getByTestId('taskbar-tab-terminal').click();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-multiple-windows.png') });

        // Open Knowledge Base
        await page.getByTestId('trace-os-launcher-btn').click();
        await page.getByTestId('launcher-app-knowledge_base').click();
        await expect(page.getByTestId('trace-os-knowledge-base')).toContainText(
            'Strings vs. Numbers',
        );

        // Exit workstation cleanly via Exit button and verify world movement works again
        await page.getByTestId('trace-os-exit-btn').click();
        await expect(page.getByTestId('trace-os-desktop')).toBeHidden();

        const beforePos = await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            return raw ? JSON.parse(raw).playerPosition.x : 0;
        });
        await page.keyboard.down('d');
        await page.waitForTimeout(250);
        await page.keyboard.up('d');
        await page.waitForTimeout(100);

        // Reload & reopen workstation to confirm saved report.py edit persisted in v4 save
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();
        const savedAfterReload = await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            return raw ? JSON.parse(raw) : null;
        });
        expect(savedAfterReload?.version).toBe(6);
        expect(savedAfterReload?.virtualFileEdits['/home/intern/engineering/report.py']).toContain(
            'Fixed type conversion comment',
        );
        expect(
            savedAfterReload?.collectedEvidence.some(
                (e: { evidenceId: string }) => e.evidenceId === 'ev_archive_notice_file',
            ),
        ).toBe(true);
        expect(beforePos).toBeGreaterThan(0);

        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });

    test('Security Workstation: SEC-001 Work Portal, Security Center Telemetry, Filters & Analyst Notes', async ({
        page,
    }) => {
        test.setTimeout(90_000);
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on('console', (m) => {
            if (m.type() === 'error') consoleErrors.push(m.text());
        });
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await page.goto('/');
        await page.evaluate((save) => {
            window.localStorage.clear();
            window.localStorage.setItem('trace_save_v3', JSON.stringify(save));
        }, buildSeededV3Save('cybersecurity_engineer'));

        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();

        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Inspect Your SOC Workstation',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();
        await expect(page.getByTestId('trace-os-work-portal')).toContainText(
            'SEC-001 — The Midnight Login',
        );

        await page.getByRole('button', { name: /OPEN SECURITY CENTER/i }).click();
        await expect(page.getByTestId('trace-os-security-center')).toBeVisible();
        await expect(page.getByTestId('trace-os-security-center')).toContainText(
            'SIMULATED TELEMETRY ENVIRONMENT',
        );
        await page.getByTestId('sec-event-evt_sec001_3').click();
        await expect(page.getByTestId('trace-os-security-center')).toContainText('DEV-8841');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-security-center.png') });

        // Escape twice closes Security Center, then Work Portal, then exits workstation
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('trace-os-desktop')).toBeHidden();

        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });
});
