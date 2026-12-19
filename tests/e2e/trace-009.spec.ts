import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'screenshots', 'trace-009');

function buildLivingWorldSave(overrides: Record<string, unknown> = {}) {
    return {
        version: 6,
        characterId: 'trc-lw-009',
        employeeId: 'ACM-0172',
        playerName: 'Jordan Vance',
        career: 'python_engineer',
        rank: 'Engineering Intern',
        level: 2,
        xp: 40,
        xpToNext: 200,
        totalXp: 140,
        skillPoints: 1,
        unlockedSkills: [],
        unlockedAbilities: [],
        credits: 180,
        reputation: {
            acmeReputation: 25,
            mentorTrust: 20,
            colleagueTrust: 20,
            npcRelationships: {},
        },
        currentMap: 'apartment',
        playerPosition: { x: 3 * 16 + 8, y: 4 * 16 + 8, facing: 'left' },
        discoveredLocations: ['apartment', 'nova_city'],
        questStates: {
            quest_a_new_beginning: 'active',
        },
        trackedQuestId: 'quest_a_new_beginning',
        completedObjectives: [
            'collect_employee_id',
            'read_welcome_message',
            'read_n_message',
            'speak_to_caretaker',
            'leave_apartment',
        ],
        completedMissions: [],
        collectedItems: ['personal_laptop', 'smartphone', 'acme_employee_id'],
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
            exploredNovaCity: false,
            foundAcmeLabs: false,
            spokeToEvelyn: false,
            enteredDepartment: false,
            metMentor: false,
            talkedToColleague: false,
            locatedWorkstation: false,
            py001Submitted: false,
            py002Submitted: false,
            py003Submitted: false,
            sec001Submitted: false,
            sec002Submitted: false,
            sec003Submitted: false,
            mirrorArcResolved: false,
        },
        readMessageIds: ['msg_acme_onboarding', 'msg_informant_n'],
        repliedMessageIds: [],
        knownNpcIds: ['npc_caretaker'],
        collectedObservations: [],
        unlockedMissions: [],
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
        updatedAt: '2032-09-12T08:30:00.000Z',
        ...overrides,
    };
}

async function seedGuestSaveAndSettings(page: Page, saveOverrides: Record<string, unknown> = {}) {
    await page.goto('/');
    await page.evaluate((save) => {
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
                voiceNarrationEnabled: true,
                voiceRate: 1.0,
                voiceVolume: 0.9,
                aiInferenceEnabled: true,
                livingWorldPreset: 'balanced',
                simulationSpeed: 1,
                backgroundDecisionBudget: 1,
                lowResourceMode: false,
            }),
        );
        window.localStorage.setItem('trace_save_v6', JSON.stringify(save));
    }, buildLivingWorldSave(saveOverrides));
    await page.reload();
    await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
}

test.describe('TRACE-009 — Living World Clock, Residences, Free-Text Citizens, AI Presets & Voice Controls', () => {
    test('verifies world clock sleep progression, Maple Row residence access, citizen chat persistence, settings presets, fullscreen/E UI, and production diagnostics guard', async ({
        page,
    }) => {
        test.setTimeout(150_000);
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on('console', (msg) => {
            if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        page.on('pageerror', (err) => pageErrors.push(err.message));

        // 1. Production diagnostics route MUST be disabled (404) under next start
        const diagRes = await page.request.get('/api/living-world/diagnostics');
        expect(diagRes.status()).toBe(404);

        const statusRes = await page.request.get('/api/living-world/status');
        expect(statusRes.status()).toBe(200);
        const statusJson = (await statusRes.json()) as {
            ok: boolean;
            configuredModel: string;
        };
        expect(statusJson.ok).toBe(true);
        expect(statusJson.configuredModel).toBe('qwen2.5-coder:7b');

        // 2. Load Apartment near Bed, verify HUD clock + pause toggle + sleep advance to Day 2 07:30 AM
        await seedGuestSaveAndSettings(page);
        await expect(page.getByTestId('hud-location')).toContainText('Apartment');
        await expect(page.getByTestId('hud-world-clock')).toContainText('Day 1');
        await expect(page.getByTestId('hud-fullscreen-btn')).toBeVisible();
        await expect(page.getByTestId('hud-voice-btn')).toBeVisible();

        // Pause and resume World Clock from HUD
        await expect(page.getByTestId('hud-clock-toggle-btn')).toContainText('Pause');
        await page.getByTestId('hud-clock-toggle-btn').click();
        await expect(page.getByTestId('hud-clock-toggle-btn')).toContainText('Resume');
        await page.getByTestId('hud-clock-toggle-btn').click();
        await expect(page.getByTestId('hud-clock-toggle-btn')).toContainText('Pause');

        // Interact with Bed [E] and verify crisp prompt + dialogue sleep option
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('E');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-hud-bed-prompt.png') });
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeVisible();
        await expect(page.getByTestId('dialogue-speak-btn')).toBeVisible();
        await page.getByRole('button', { name: /Sleep until 07:30 AM tomorrow/i }).click();
        await expect(page.getByTestId('hud-world-clock')).toContainText('Day 2');
        await expect(page.getByTestId('hud-world-clock')).toContainText('07:30 AM');

        // 3. Test Free-Text Citizens Modal (open via [L] / HUD button, switch citizens, send question, persist across reload)
        await page.getByTestId('hud-citizens-btn').click();
        const chatModal = page.getByTestId('citizen-chat-modal');
        await expect(chatModal).toBeVisible();

        await page.getByTestId('citizen-select-noah_mercer').click();
        const testQuestion = 'What anomalies did you spot around Project MIRROR archives?';
        await page.getByTestId('citizen-chat-input').fill(testQuestion);
        await page.getByTestId('citizen-chat-send').click();

        await expect(page.getByTestId('citizen-chat-history')).toContainText(testQuestion);
        await expect(page.getByTestId('citizen-chat-history')).toContainText('Noah Mercer', {
            timeout: 15_000,
        });
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-citizen-chat-noah.png') });
        await page.getByTestId('citizen-chat-close-btn').click();

        // Reload page and confirm citizen conversation & Day 2 clock persisted cleanly in trace_save_v6
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        await expect(page.getByTestId('hud-world-clock')).toContainText('Day 2');
        await page.getByTestId('hud-citizens-btn').click();
        await page.getByTestId('citizen-select-noah_mercer').click();
        await expect(page.getByTestId('citizen-chat-history')).toContainText(testQuestion);
        await page.getByTestId('citizen-chat-close-btn').click();

        // 4. Living World Settings Presets, Voice Controls & Dev Inspector hidden in production
        await page.getByRole('button', { name: 'Settings', exact: true }).click();
        const settingsModal = page.getByTestId('settings-modal');
        await expect(settingsModal).toBeVisible();
        await expect(page.getByTestId('settings-living-world-section')).toBeVisible();
        await expect(page.getByTestId('settings-fullscreen-btn')).toBeVisible();
        await expect(page.getByTestId('settings-voice-btn')).toBeVisible();
        await expect(page.getByTestId('settings-dev-inspector-btn')).toHaveCount(0);

        await page.getByRole('button', { name: 'economy', exact: true }).click();
        await expect(page.getByText('BG AI Budget (0/min)')).toBeVisible();
        await page.getByRole('button', { name: 'immersive', exact: true }).click();
        await expect(page.getByText('BG AI Budget (2/min)')).toBeVisible();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-settings-living-world.png') });
        await settingsModal.getByRole('button', { name: 'Resume', exact: true }).click();

        // 5. Explore Nova City Maple Row & Enter Hale Electronics (daytime 11:00 AM open)
        await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            if (!raw) return;
            const parsed = JSON.parse(raw);
            parsed.currentMap = 'nova_city';
            parsed.playerPosition = { x: 44 * 16 + 8, y: 32 * 16 + 8, facing: 'up' };
            parsed.livingWorld.clock.minuteOfDay = 11 * 60;
            window.localStorage.setItem('trace_save_v6', JSON.stringify(parsed));
        });
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        await expect(page.getByTestId('hud-location')).toContainText('Nova City');
        await page.waitForTimeout(300);
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Hale Electronics');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-nova-city-maple-row.png') });

        // Enter Hale Electronics -> Residence scene loads with family/citizen inhabitant
        await page.keyboard.press('e');
        await expect(page.getByTestId('hud-location')).toContainText(
            /Hale Electronics|Victor's Electronics/,
        );
        await page.waitForTimeout(300);
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '05-hale-electronics-interior.png'),
        });

        // 6. Verify Private Residence late-night restriction (Chen Residence at 22:30 PM displays locked message)
        await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            if (!raw) return;
            const parsed = JSON.parse(raw);
            parsed.currentMap = 'nova_city';
            parsed.playerPosition = { x: 52 * 16 + 8, y: 32 * 16 + 8, facing: 'up' };
            parsed.livingWorld.clock.minuteOfDay = 22 * 60 + 30;
            window.localStorage.setItem('trace_save_v6', JSON.stringify(parsed));
        });
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        await expect(page.getByTestId('hud-location')).toContainText('Nova City');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Chen Residence');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toContainText('private residence');
        await expect(page.getByTestId('hud-location')).toContainText('Nova City');
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '06-private-residence-intercom.png'),
        });

        expect(pageErrors).toEqual([]);
        expect(consoleErrors).toEqual([]);
    });
});
