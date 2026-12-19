import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Prisma, PrismaClient } from '@prisma/client';
import { expect, test, type Page } from '@playwright/test';

const RELEASE_SCREENSHOT_DIR = path.join(
    process.cwd(),
    'test-results',
    'screenshots',
    'release-alpha',
);

// Ensure DATABASE_URL is available when Playwright runs directly
if (!process.env.DATABASE_URL) {
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) {
        for (const line of fs.readFileSync(envPath, 'utf-8').split('\n')) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('#')) continue;
            const eq = trimmed.indexOf('=');
            if (eq === -1) continue;
            const key = trimmed.slice(0, eq).trim();
            const val = trimmed
                .slice(eq + 1)
                .trim()
                .replace(/^"(.*)"$/, '$1');
            if (!process.env[key]) {
                process.env[key] = val;
            }
        }
    }
}

const prisma = new PrismaClient();

function buildAlphaSave(overrides: Record<string, unknown> = {}) {
    return {
        version: 6,
        characterId: 'trc-alpha-2032',
        employeeId: 'ACM-0172',
        playerName: 'Alex Mercer',
        career: 'python_engineer',
        rank: 'Engineering Intern',
        level: 3,
        xp: 80,
        xpToNext: 300,
        totalXp: 380,
        skillPoints: 2,
        unlockedSkills: ['py_log_parser'],
        unlockedAbilities: ['Log Slicer'],
        credits: 240,
        reputation: {
            acmeReputation: 45,
            mentorTrust: 35,
            colleagueTrust: 25,
            npcRelationships: {},
        },
        currentMap: 'apartment',
        playerPosition: { x: 4 * 16 + 8, y: 5 * 16 + 8, facing: 'down' },
        discoveredLocations: [
            'apartment',
            'nova_city',
            'acme_reception',
            'engineering_dept',
            'security_dept',
            'forensics_lab',
        ],
        questStates: {
            quest_a_new_beginning: 'completed',
            py_001: 'completed',
            py_002: 'completed',
            py_003: 'active',
        },
        trackedQuestId: 'py_003',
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
        completedMissions: ['py_001', 'py_002'],
        collectedItems: [
            'personal_laptop',
            'smartphone',
            'engineering_notebook',
            'acme_employee_id',
            'acme_welcome_letter',
            'office_access_card',
        ],
        inventory: [],
        collectedEvidence: [
            {
                evidenceId: 'ev_mirror_watch_record',
                discoveredAt: '2032-09-12T09:15:00.000Z',
            },
            {
                evidenceId: 'ev_sec002_idor_mirror',
                discoveredAt: '2032-09-12T09:22:00.000Z',
            },
            {
                evidenceId: 'ev_sec003_brother_server',
                discoveredAt: '2032-09-12T09:28:00.000Z',
            },
        ],
        evidenceConnections: [
            {
                id: 'conn_alpha_1',
                fromEvidenceId: 'ev_mirror_watch_record',
                toEvidenceId: 'ev_sec003_brother_server',
                hypothesisNote:
                    'MIRROR-WATCH midnight telemetry connects directly to ARCHIVE-MIRR-02 in Building B.',
                createdAt: '2032-09-12T09:30:00.000Z',
            },
        ],
        investigationNotes: [
            {
                id: 'note_alpha_1',
                incidentId: 'inc_001',
                title: 'Initial MIRROR Correlation',
                content: 'Cross-referenced E-0412 suspension date against 2029-04-17 audit gap.',
                createdAt: '2032-09-12T09:32:00.000Z',
            },
        ],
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
        repliedMessageIds: [],
        knownNpcIds: ['npc_caretaker', 'npc_evelyn', 'npc_adrian', 'npc_elena'],
        collectedObservations: [],
        unlockedMissions: ['py_001', 'py_002', 'py_003'],
        selectedChoices: [],
        virtualFileEdits: {},
        discoveredVirtualFiles: [],
        terminalHistoryByWorkstation: {},
        workstationNotes: {},
        notifications: [],
        activeWorkstationId: null,
        lastOpenAppsByWorkstation: {},
        pythonExercises: {},
        softwareTools: {},
        securityIncidents: {},
        rbacPolicyOverrides: {},
        firewallRuleOverrides: {},
        detectionProgress: {},
        incidentReports: {},
        timelineAnnotations: {},
        evidenceTagsByIncident: {},
        submittedMissions: ['py_001', 'py_002'],
        updatedAt: '2032-09-12T09:35:00.000Z',
        ...overrides,
    };
}

async function applyBaseSettings(page: Page) {
    await page.evaluate(() => {
        window.localStorage.setItem(
            'trace_settings_v1',
            JSON.stringify({
                sfxEnabled: false,
                sfxVolume: 0,
                musicVolume: 0,
                ambienceEnabled: false,
                textSpeed: 'fast',
                typewriterEnabled: false,
                reducedMotion: true,
                scalingMode: 'integer',
                editorFontSize: 13,
                terminalFontSize: 12,
                interfaceScale: 'standard',
                theme: 'trace_midnight',
                notificationsEnabled: true,
            }),
        );
    });
}

async function loadMapShot(
    page: Page,
    saveOverrides: Record<string, unknown>,
    filename: string,
    expectedLocation: string,
) {
    await page.evaluate((save) => {
        window.localStorage.setItem('trace_save_v6', JSON.stringify(save));
    }, buildAlphaSave(saveOverrides));
    await page.reload();
    await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
    await expect(page.getByTestId('hud-location')).toContainText(expectedLocation);
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(RELEASE_SCREENSHOT_DIR, filename) });
}

test.describe('TRACE-008 — Release QA, Health, Responsive Layout, Alpha Debrief & 13 Release Screenshots', () => {
    const runTag = `pw_008_${Date.now()}`;
    let userId = '';
    let sessionToken = '';

    test.beforeAll(async () => {
        const user = await prisma.user.create({
            data: {
                name: 'Release Reviewer',
                email: `${runTag}@trace.local`,
            },
        });
        userId = user.id;
        sessionToken = crypto.randomBytes(32).toString('hex');
        await prisma.session.create({
            data: {
                sessionToken,
                userId,
                expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
        });

        await prisma.character.create({
            data: {
                ownerId: userId,
                displayName: 'Alex Mercer',
                career: 'python_engineer',
                appearance: 'player-python',
                fictionalEmployeeId: 'ACM-0108',
                rank: 'Engineering Intern',
                level: 3,
                currentMap: 'engineering_dept',
                saves: {
                    create: {
                        slot: 'primary',
                        schemaVersion: 6,
                        snapshot: buildAlphaSave({
                            playerName: 'Alex Mercer',
                        }) as unknown as Prisma.InputJsonValue,
                        revision: 4,
                    },
                },
            },
        });
        await prisma.character.create({
            data: {
                ownerId: userId,
                displayName: 'Maya Lin',
                career: 'cybersecurity_engineer',
                appearance: 'player-security',
                fictionalEmployeeId: 'ACM-0172',
                rank: 'Security Analyst',
                level: 4,
                currentMap: 'security_dept',
                saves: {
                    create: {
                        slot: 'primary',
                        schemaVersion: 6,
                        snapshot: buildAlphaSave({
                            playerName: 'Maya Lin',
                            career: 'cybersecurity_engineer',
                            rank: 'Security Analyst',
                            level: 4,
                            currentMap: 'security_dept',
                            questStates: {
                                quest_a_new_beginning: 'completed',
                                sec_001: 'completed',
                                sec_002: 'completed',
                            },
                            trackedQuestId: 'sec_003',
                            completedMissions: ['sec_001', 'sec_002'],
                            unlockedMissions: ['sec_001', 'sec_002', 'sec_003'],
                            submittedMissions: ['sec_001', 'sec_002'],
                        }) as unknown as Prisma.InputJsonValue,
                        revision: 6,
                    },
                },
            },
        });
    });

    test.afterAll(async () => {
        if (userId) {
            await prisma.user.deleteMany({ where: { id: userId } });
        }
        await prisma.$disconnect();
    });

    test('verifies /api/health readiness, responsive viewports, Alpha cliffhanger debrief, and captures 13 release screenshots', async ({
        page,
        context,
    }) => {
        test.setTimeout(180_000);
        fs.mkdirSync(RELEASE_SCREENSHOT_DIR, { recursive: true });

        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on('console', (msg) => {
            if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        page.on('pageerror', (err) => pageErrors.push(err.message));

        // 1. Verify observability health & correlation headers
        const healthRes = await page.request.get('/api/health');
        expect(healthRes.status()).toBe(200);
        expect(healthRes.headers()['x-request-id']).toBeTruthy();
        const healthJson = (await healthRes.json()) as {
            status: string;
            version: string;
            database: string;
            uptimeSeconds: number;
            requestId: string;
        };
        expect(healthJson.status).toBe('ready');
        expect(healthJson.version).toBe('1.0.0-beta.1');
        expect(healthJson.database).toBe('connected');
        expect(healthJson.requestId).toBeTruthy();

        const unauthChars = await page.request.get('/api/characters');
        expect(unauthChars.status()).toBe(401);
        expect(unauthChars.headers()['x-request-id']).toBeTruthy();

        // 2. Main Menu screenshot & responsive checks
        await page.setViewportSize({ width: 1280, height: 720 });
        await page.goto('/');
        await applyBaseSettings(page);
        await page.evaluate(() => {
            window.localStorage.removeItem('trace_save_v6');
            window.localStorage.removeItem('trace_save_v5');
        });
        await page.reload();
        await expect(page.getByText('TRACE v1.0.0-beta.1').first()).toBeVisible();
        await page.waitForTimeout(450);
        await page.screenshot({ path: path.join(RELEASE_SCREENSHOT_DIR, '01-main-menu.png') });

        // Check <1024px mobile advisory visibility & zero horizontal overflow
        await page.setViewportSize({ width: 768, height: 900 });
        await expect(page.getByTestId('mobile-viewport-advisory')).toBeVisible();
        const overflowNarrow = await page.evaluate(
            () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        expect(overflowNarrow).toBe(false);

        // Check standard desktop viewports cleanly
        for (const vp of [
            { width: 1366, height: 768 },
            { width: 1440, height: 900 },
            { width: 1920, height: 1080 },
            { width: 1280, height: 720 },
        ]) {
            await page.setViewportSize(vp);
            const hasOverflow = await page.evaluate(
                () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
            );
            expect(hasOverflow).toBe(false);
        }

        // 3. Screenshot 02: Career Selection
        await page.getByRole('button', { name: /NEW GAME/ }).click();
        await expect(page.getByText('Python Engineer')).toBeVisible();
        await expect(page.getByText('Cybersecurity Engineer')).toBeVisible();
        await page.waitForTimeout(350);
        await page.screenshot({
            path: path.join(RELEASE_SCREENSHOT_DIR, '02-career-selection.png'),
        });

        // 4. Screenshot 13: Signed-in Character Management screen (temporary session cookie)
        await context.addCookies([
            {
                name: 'authjs.session-token',
                value: sessionToken,
                domain: '127.0.0.1',
                path: '/',
                httpOnly: true,
                sameSite: 'Lax',
            },
        ]);
        await page.goto('/');
        await page
            .getByRole('button', { name: /LOAD GAME|CHARACTERS|MY PROFILE/i })
            .first()
            .click();
        const accountModal = page.getByTestId('account-profile-modal');
        await expect(accountModal).toBeVisible();
        await expect(accountModal.getByText('Alex Mercer')).toBeVisible();
        await expect(accountModal.getByText('Maya Lin')).toBeVisible();
        await page.waitForTimeout(350);
        await page.screenshot({
            path: path.join(RELEASE_SCREENSHOT_DIR, '13-character-management.png'),
        });
        await page.getByTestId('account-close-btn').click();
        await context.clearCookies();

        // 5. Screenshots 03..06: Maps (Apartment, Nova City, Acme Reception, Engineering Dept)
        await loadMapShot(
            page,
            {
                currentMap: 'apartment',
                playerPosition: { x: 4 * 16 + 8, y: 5 * 16 + 8, facing: 'down' },
                trackedQuestId: 'quest_a_new_beginning',
                questStates: { quest_a_new_beginning: 'active' },
                completedObjectives: [],
            },
            '03-apartment.png',
            'Apartment',
        );

        await loadMapShot(
            page,
            {
                currentMap: 'nova_city',
                playerPosition: { x: 47 * 16 + 16, y: 14 * 16 + 12, facing: 'down' },
            },
            '04-nova-city.png',
            'Nova City',
        );

        await loadMapShot(
            page,
            {
                currentMap: 'acme_reception',
                playerPosition: { x: 14 * 16 + 16, y: 14 * 16 + 8, facing: 'up' },
            },
            '05-acme-reception.png',
            'Acme Labs — Reception',
        );

        await loadMapShot(
            page,
            {
                currentMap: 'engineering_dept',
                playerPosition: { x: 10 * 16 + 8, y: 17 * 16 + 12, facing: 'up' },
            },
            '06-engineering-dept.png',
            'Engineering Dept.',
        );

        // Verify visible redirection CTAs, Voice Read-Aloud toggle & crisp Press E prompt
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Inspect Your Workstation',
        );
        await expect(page.getByTestId('hud-route-guide-cta')).toBeVisible();
        await expect(page.getByTestId('hud-spend-sp-cta')).toBeVisible();
        await expect(page.getByTestId('hud-voice-btn')).toBeVisible();
        await page.getByTestId('hud-route-guide-cta').click();
        await expect(page.getByTestId('journal-modal')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('journal-modal')).toHaveCount(0);

        // 6. Screenshots 09 & 10: TRACE OS Desktop & Code Studio
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();
        await page.waitForTimeout(350);
        await page.screenshot({
            path: path.join(RELEASE_SCREENSHOT_DIR, '09-trace-os-desktop.png'),
        });

        await page.getByRole('button', { name: /OPEN CODE STUDIO/i }).click();
        await expect(page.getByTestId('trace-os-code-studio')).toBeVisible({ timeout: 20_000 });
        await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 20_000 });
        await page.waitForTimeout(450);
        await page.screenshot({ path: path.join(RELEASE_SCREENSHOT_DIR, '10-code-studio.png') });
        await page.getByTestId('trace-os-exit-btn').click();
        await expect(page.getByTestId('trace-os-desktop')).toHaveCount(0);

        // 7. Screenshot 07 & 11: Security Department & Security Center + Alpha Campaign Debrief!
        await loadMapShot(
            page,
            {
                career: 'cybersecurity_engineer',
                rank: 'Security Analyst',
                playerName: 'Maya Lin',
                currentMap: 'security_dept',
                playerPosition: { x: 10 * 16 + 8, y: 17 * 16 + 12, facing: 'up' },
                questStates: {
                    quest_a_new_beginning: 'completed',
                    sec_001: 'completed',
                    sec_002: 'completed',
                    sec_003: 'completed',
                },
                trackedQuestId: 'sec_003',
                completedMissions: ['sec_001', 'sec_002', 'sec_003'],
                unlockedMissions: ['sec_001', 'sec_002', 'sec_003'],
                submittedMissions: ['sec_001', 'sec_002', 'sec_003'],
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
                    completedAlphaCampaign: true,
                },
            },
            '07-security-dept.png',
            'Security Dept.',
        );

        // Verify ALPHA DEBRIEF button & Project MIRROR cliffhanger modal (Archivist stays unmasked!)
        await expect(page.getByTestId('hud-alpha-debrief-btn')).toBeVisible();
        await page.getByTestId('hud-alpha-debrief-btn').click();
        const debriefModal = page.getByTestId('chapter-complete-modal');
        await expect(debriefModal).toBeVisible();
        await expect(debriefModal).toContainText('CASE FILE MIRROR-2029');
        await expect(debriefModal).toContainText('someone known internally only as The Archivist');
        await page.getByTestId('chapter-complete-continue-btn').click();
        await expect(debriefModal).toHaveCount(0);

        // Open Security Center inside TRACE OS
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();
        await page.getByRole('button', { name: /OPEN SECURITY CENTER/i }).click();
        await expect(page.getByTestId('trace-os-security-center')).toBeVisible();
        await page.waitForTimeout(350);
        await page.screenshot({
            path: path.join(RELEASE_SCREENSHOT_DIR, '11-security-center.png'),
        });
        await page.getByTestId('trace-os-exit-btn').click();
        await expect(page.getByTestId('trace-os-desktop')).toHaveCount(0);

        // 8. Screenshot 08 & 12: Digital Forensics Laboratory & Evidence Board
        await loadMapShot(
            page,
            {
                career: 'cybersecurity_engineer',
                rank: 'Security Analyst',
                playerName: 'Maya Lin',
                currentMap: 'forensics_lab',
                playerPosition: { x: 11 * 16 + 16, y: 12 * 16 + 8, facing: 'up' },
                questStates: {
                    quest_a_new_beginning: 'completed',
                    sec_001: 'completed',
                    sec_002: 'completed',
                    sec_003: 'active',
                },
                trackedQuestId: 'sec_003',
                completedMissions: ['sec_001', 'sec_002'],
                unlockedMissions: ['sec_001', 'sec_002', 'sec_003'],
                submittedMissions: ['sec_001', 'sec_002'],
            },
            '08-forensics-lab.png',
            'Digital Forensics Lab',
        );

        await page.keyboard.press('b');
        await expect(page.getByTestId('evidence-board-modal')).toBeVisible();
        await expect(page.getByTestId('evidence-board-modal')).toContainText(
            'Records Collected: 3',
        );
        await page.waitForTimeout(350);
        await page.screenshot({
            path: path.join(RELEASE_SCREENSHOT_DIR, '12-evidence-board.png'),
        });
        await page.keyboard.press('Escape');

        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });
});
