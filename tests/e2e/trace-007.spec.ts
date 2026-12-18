import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { expect, test, type Page } from '@playwright/test';

async function replaceMonacoContent(page: Page, nextSource: string) {
    const editor = page.locator('.monaco-editor').first();
    await expect(editor).toBeVisible({ timeout: 20_000 });
    await editor.locator('.view-lines').click();
    await page.evaluate(async (text) => {
        await navigator.clipboard.writeText(text);
    }, nextSource);
    for (let i = 0; i < 45; i++) {
        await page.keyboard.press('ArrowDown');
    }
    await page.keyboard.press('End');
    await page.keyboard.down('Shift');
    for (let i = 0; i < 45; i++) {
        await page.keyboard.press('ArrowUp');
    }
    await page.keyboard.press('Home');
    await page.keyboard.up('Shift');
    await page.keyboard.press('Backspace');
    const mod = process.platform === 'darwin' ? 'Meta' : 'Control';
    await page.keyboard.press(`${mod}+KeyV`);
    await page.waitForTimeout(100);
}

const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'screenshots', 'trace-007');

// Ensure DATABASE_URL is loaded from local .env when Playwright runs outside dotenv wrapper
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

test.describe('TRACE-007 — PostgreSQL, Auth.js Sessions, Guest Migration, Cloud Sync, Offline & Conflict Resolution', () => {
    const runTag = `pw_e2e_${Date.now()}`;
    let aliceUserId = '';
    let aliceSessionToken = '';
    let bobUserId = '';
    let bobSessionToken = '';

    test.beforeAll(async () => {
        const alice = await prisma.user.create({
            data: {
                name: 'Alice Agent',
                email: `${runTag}_alice@trace.local`,
            },
        });
        aliceUserId = alice.id;
        aliceSessionToken = crypto.randomBytes(32).toString('hex');
        await prisma.session.create({
            data: {
                sessionToken: aliceSessionToken,
                userId: aliceUserId,
                expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
        });

        const bob = await prisma.user.create({
            data: {
                name: 'Bob Analyst',
                email: `${runTag}_bob@trace.local`,
            },
        });
        bobUserId = bob.id;
        bobSessionToken = crypto.randomBytes(32).toString('hex');
        await prisma.session.create({
            data: {
                sessionToken: bobSessionToken,
                userId: bobUserId,
                expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
        });
    });

    test.afterAll(async () => {
        await prisma.user.deleteMany({
            where: { id: { in: [aliceUserId, bobUserId].filter(Boolean) } },
        });
        await prisma.$disconnect();
    });

    test('verifies guest gameplay, authenticated cloud characters, guest import, offline recovery, revision conflict, cross-account isolation & sign out', async ({
        page,
        context,
    }) => {
        test.setTimeout(150_000);
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

        const pageErrors: string[] = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));

        // 1. Health & unauthenticated API guard
        const healthRes = await page.request.get('/api/health');
        expect(healthRes.status()).toBe(200);
        const healthJson = (await healthRes.json()) as { database: string };
        expect(healthJson.database).toBe('connected');

        const unauthProfile = await page.request.get('/api/profile');
        expect(unauthProfile.status()).toBe(401);

        // 2. Start Guest Game & verify local persistence
        await page.goto('/');
        await page.evaluate(() => {
            window.localStorage.clear();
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
        await page.reload();

        // Guest sign-in modal shows honest env notice (no fake login buttons)
        await page.getByTestId('menu-profile-auth-btn').click();
        await expect(page.getByTestId('account-profile-modal')).toBeVisible();
        await expect(page.getByTestId('oauth-not-configured-notice')).toBeVisible();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-guest-account-modal.png') });
        await page.getByTestId('account-close-btn').click();

        await page.getByRole('button', { name: /NEW GAME/ }).click();
        await page.locator('#player-name-input').fill('Guest Jordan');
        await page.getByRole('button', { name: /BEGIN DAY 1/ }).click();

        await expect(page.getByTestId('hud-player-card')).toContainText('Guest Jordan');
        await expect(page.getByTestId('hud-sync-status')).toContainText('Saved locally');

        // 3. Inject real Auth.js PostgreSQL session cookie for Alice -> reload -> Guest Migration Preview
        await context.addCookies([
            {
                name: 'authjs.session-token',
                value: aliceSessionToken,
                domain: '127.0.0.1',
                path: '/',
                httpOnly: true,
                sameSite: 'Lax',
            },
        ]);

        await page.reload();
        await expect(page.getByTestId('menu-auth-badge')).toContainText('Alice Agent');
        await expect(page.getByTestId('menu-guest-import-banner')).toContainText('Guest Jordan');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-menu-authenticated.png') });

        // Import Guest Jordan into Alice's PostgreSQL account cleanly
        await page.getByTestId('menu-profile-auth-btn').click();
        await expect(page.getByTestId('guest-import-card')).toBeVisible();
        await page.getByTestId('guest-import-confirm-btn').click();
        await expect(page.getByTestId('account-feedback')).toContainText('imported safely');

        // Create a 2nd character directly in Cloud (Cybersecurity Engineer)
        await page.getByTestId('cloud-new-character-toggle').click();
        await page.getByTestId('cloud-char-name-input').fill('Maya Cyber');
        await page.getByTestId('cloud-career-cybersecurity_engineer').click();
        await page.getByTestId('cloud-create-submit-btn').click();

        await expect(page.getByTestId('hud-player-card')).toContainText('Maya Cyber');
        await expect(page.getByTestId('hud-sync-status')).toContainText('Cloud save complete (r1)');

        // Manual save increments revision cleanly -> r2
        await page.getByTestId('hud-save-btn').click();
        await expect(page.getByTestId('hud-sync-status')).toContainText('Cloud save complete (r2)');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-cloud-synced-hud.png') });

        // 4. Offline Recovery: block PUT /api/saves/*, save -> Offline, unblock & Retry -> r3
        await page.route('**/api/saves/*', (route) => route.abort('failed'));
        await page.getByTestId('hud-save-btn').click();
        await expect(page.getByTestId('hud-sync-status')).toContainText(
            'Offline • Saved locally (Retry)',
        );

        await page.unroute('**/api/saves/*');
        await page.getByTestId('hud-sync-status').getByRole('button', { name: /Retry/i }).click();
        await expect(page.getByTestId('hud-sync-status')).toContainText('Cloud save complete (r3)');

        // 5. Simulate Cloud Conflict (another device bumped DB revision to 4)
        const aliceCyberChar = await prisma.character.findFirstOrThrow({
            where: { ownerId: aliceUserId, displayName: 'Maya Cyber' },
        });
        await prisma.gameSave.update({
            where: { characterId_slot: { characterId: aliceCyberChar.id, slot: 'primary' } },
            data: { revision: 4 },
        });

        await page.getByTestId('hud-save-btn').click();
        await expect(page.getByTestId('save-conflict-modal')).toBeVisible();
        await expect(page.getByTestId('conflict-cloud-card')).toContainText('Server Revision: 4');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-save-conflict-modal.png') });

        await page.getByTestId('conflict-keep-local-btn').click();
        await expect(page.getByTestId('save-conflict-modal')).toBeHidden();
        await expect(page.getByTestId('hud-sync-status')).toContainText('Cloud save complete (r5)');

        // Verify character list & reload persistence
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();
        await expect(page.getByTestId('hud-player-card')).toContainText('Maya Cyber');
        await expect(page.getByTestId('hud-sync-status')).toContainText('Cloud save complete (r5)');

        // Return to menu & sign out
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: /SAVE & RETURN TO MENU/i }).click();
        await page.getByTestId('menu-profile-auth-btn').click();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-authenticated-profile.png') });

        await page.getByTestId('account-signout-btn').click();
        await expect(page.getByTestId('menu-profile-auth-btn')).toContainText('SIGN IN');

        // 6. Switch session to Bob on same browser -> verify strict isolation (0 characters, 404 on Alice ID)
        await context.clearCookies();
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await context.addCookies([
            {
                name: 'authjs.session-token',
                value: bobSessionToken,
                domain: '127.0.0.1',
                path: '/',
                httpOnly: true,
                sameSite: 'Lax',
            },
        ]);
        await page.reload();
        await expect(page.getByTestId('menu-auth-badge')).toContainText('Bob Analyst');
        await page.getByTestId('menu-profile-auth-btn').click();
        await expect(page.getByTestId('account-profile-modal')).toContainText('Slots: 0/3');

        const crossAccountAttempt = await page.evaluate(async (foreignCharId) => {
            const res = await fetch(`/api/saves/${encodeURIComponent(foreignCharId)}`);
            return res.status;
        }, aliceCyberChar.id);
        expect(crossAccountAttempt).toBe(404);

        expect(pageErrors).toEqual([]);
    });

    test('verifies Python Pyodide execution isolation remains intact while authenticated', async ({
        page,
        context,
    }) => {
        test.setTimeout(90_000);
        const pySessionToken = crypto.randomBytes(32).toString('hex');
        await prisma.session.create({
            data: {
                sessionToken: pySessionToken,
                userId: aliceUserId,
                expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
        });
        await context.clearCookies();
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await context.addCookies([
            {
                name: 'authjs.session-token',
                value: pySessionToken,
                domain: '127.0.0.1',
                path: '/',
                httpOnly: true,
                sameSite: 'Lax',
            },
        ]);

        // Seed an Engineering Dept character directly into PostgreSQL for Alice
        const pyChar = await prisma.character.create({
            data: {
                ownerId: aliceUserId,
                displayName: 'Alice Isolation Py',
                career: 'python_engineer',
                appearance: 'player-python',
                fictionalEmployeeId: 'ACM-0172',
                rank: 'Engineering Intern',
                level: 1,
                currentMap: 'engineering_dept',
            },
        });
        await prisma.gameSave.create({
            data: {
                characterId: pyChar.id,
                slot: 'primary',
                schemaVersion: 6,
                revision: 1,
                snapshot: {
                    version: 6,
                    characterId: pyChar.id,
                    employeeId: 'ACM-0172',
                    playerName: 'Alice Isolation Py',
                    career: 'python_engineer',
                    rank: 'Engineering Intern',
                    level: 1,
                    xp: 0,
                    xpToNext: 100,
                    totalXp: 0,
                    skillPoints: 0,
                    unlockedSkills: [],
                    unlockedAbilities: [],
                    credits: 50,
                    reputation: {
                        acmeReputation: 25,
                        mentorTrust: 10,
                        colleagueTrust: 10,
                        npcRelationships: {},
                    },
                    currentMap: 'engineering_dept',
                    playerPosition: { x: 10 * 16 + 8, y: 17 * 16 + 12, facing: 'up' },
                    discoveredLocations: [
                        'apartment',
                        'nova_city',
                        'acme_reception',
                        'engineering_dept',
                    ],
                    questStates: { quest_a_new_beginning: 'completed', py_001: 'active' },
                    trackedQuestId: 'py_001',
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
                    collectedItems: ['acme_employee_id'],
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
                    readMessageIds: [],
                    repliedMessageIds: [],
                    knownNpcIds: [],
                    collectedObservations: [],
                    unlockedMissions: ['py_001'],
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
                    submittedMissions: [],
                    securityIncidents: {},
                    rbacPolicyOverrides: {},
                    firewallRuleOverrides: {},
                    detectionProgress: {},
                    updatedAt: new Date().toISOString(),
                },
            },
        });

        await page.goto('/');
        await page.getByTestId('menu-profile-auth-btn').click();
        await page.getByTestId(`cloud-resume-${pyChar.id}`).click();
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Inspect Your Workstation',
        );
        await page.keyboard.press('e');
        await page.getByTestId('portal-open-code-studio').click();
        await expect(page.getByTestId('trace-os-code-studio')).toBeVisible();

        // Run probe verifying Pyodide lazy-mounts an opaque sandbox and blocks authenticated /api/profile, DOM, storage & XHR
        await replaceMonacoContent(
            page,
            `import js
api_blocked = False
try:
    js.fetch("/api/profile")
except Exception:
    api_blocked = True
xhr_blocked = False
try:
    js.XMLHttpRequest.new()
except Exception:
    xhr_blocked = True
print("AUTH_ISO", not hasattr(js, "document"), not hasattr(js, "localStorage"), api_blocked, xhr_blocked)
`,
        );
        await page.getByTestId('code-run-btn').click();
        await expect(page.getByTestId('code-output-panel')).toContainText(
            'AUTH_ISO True True True True',
            { timeout: 35_000 },
        );

        const sandboxAttr = await page
            .locator('iframe[title="TRACE Isolated Python Sandbox"]')
            .getAttribute('sandbox');
        expect(sandboxAttr).toBe('allow-scripts');
    });
});
