import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'screenshots', 'trace-010');

function buildStartingSave(overrides: Record<string, unknown> = {}) {
    return {
        version: 7,
        characterId: 'trc-eco-010',
        employeeId: 'ACM-0172',
        playerName: 'Taylor Brooks',
        career: 'python_engineer',
        rank: 'Engineering Intern',
        level: 2,
        xp: 50,
        xpToNext: 200,
        totalXp: 150,
        skillPoints: 1,
        unlockedSkills: [],
        unlockedAbilities: [],
        credits: 50,
        reputation: {
            acmeReputation: 20,
            mentorTrust: 15,
            colleagueTrust: 15,
            npcRelationships: {},
        },
        currentMap: 'apartment',
        playerPosition: { x: 3 * 16 + 8, y: 4 * 16 + 8, facing: 'left' },
        discoveredLocations: ['apartment', 'nova_city'],
        questStates: {
            quest_a_new_beginning: 'completed',
            eco_001: 'available',
            eco_002: 'available',
            eco_003: 'available',
            eco_004: 'available',
        },
        trackedQuestId: 'eco_001',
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

async function seedAndContinue(page: Page, saveOverrides: Record<string, unknown> = {}) {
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
                voiceNarrationEnabled: false,
                aiInferenceEnabled: false,
                livingWorldPreset: 'economy',
                simulationSpeed: 1,
                backgroundDecisionBudget: 0,
                lowResourceMode: true,
            }),
        );
        window.localStorage.setItem('trace_save_v6', JSON.stringify(save));
    }, buildStartingSave(saveOverrides));
    await page.reload();
    await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
}

test.describe('TRACE-010 — Economy, Banking, Employment & Commerce', () => {
    test('receives salary on payday, visits NovaBank, transfers savings, inspects CareerHub/Finance, purchases at NovaMart & Victor Electronics, and persists across reload', async ({
        page,
    }) => {
        test.setTimeout(160_000);
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on('console', (msg) => {
            if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        page.on('pageerror', (err) => pageErrors.push(err.message));

        // 1. Sleep to Day 2 payday -> deposits 22,000 NC Acme Labs Intern salary!
        await seedAndContinue(page);
        await expect(page.getByTestId('hud-funds-badge')).toContainText('50 NC');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Inspect Bed');
        await page.keyboard.press('e');
        await page.getByRole('button', { name: /Sleep until 07:30 AM tomorrow/i }).click();

        await expect(page.getByTestId('hud-world-clock')).toContainText('Day 2');
        await expect(page.getByTestId('hud-funds-badge')).toContainText('22,050 NC');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-hud-payday-nc.png') });

        // Reload right now to ensure duplicate salary prevention
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        await expect(page.getByTestId('hud-funds-badge')).toContainText('22,050 NC');

        // 2. Visit NovaBank Branch from Nova City South Crosswalk (42, 26 facing up)
        await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            if (!raw) return;
            const parsed = JSON.parse(raw);
            parsed.currentMap = 'nova_city';
            parsed.playerPosition = { x: 42 * 16 + 16, y: 26 * 16 + 8, facing: 'up' };
            parsed.livingWorld.clock.minuteOfDay = 10 * 60;
            window.localStorage.setItem('trace_save_v6', JSON.stringify(parsed));
        });
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Enter NovaBank');
        await page.keyboard.press('e');
        await expect(page.getByTestId('hud-location')).toContainText('NovaBank');
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-novabank-interior.png') });

        // Step up toward NovaBank Client Kiosk (14, 6) or ATM or talk to Nadia Vance at counter (8, 5)
        await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            if (!raw) return;
            const parsed = JSON.parse(raw);
            parsed.playerPosition = { x: 14 * 16 + 8, y: 6 * 16 + 8, facing: 'up' };
            window.localStorage.setItem('trace_save_v6', JSON.stringify(parsed));
        });
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('NovaBank');
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();
        await expect(page.getByTestId('trace-os-novabank')).toBeVisible();

        // Transfer 2,500 NC from Current to Savings Reserve -> completes ECO-001 (+300 NC reward into Current!)
        await page.getByTestId('novabank-transfer-amount').fill('2500');
        await page.getByTestId('novabank-transfer-btn').click();
        await expect(page.getByTestId('novabank-checking-balance')).toContainText('19,890 NC');
        await expect(page.getByTestId('novabank-savings-balance')).toContainText('2,750 NC');

        // Filter Transaction Ledger by 'salary'
        await page.getByTestId('novabank-ledger-category').selectOption('salary');
        await expect(page.getByTestId('novabank-ledger-list')).toContainText('Acme Labs Payroll');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-novabank-app.png') });

        // Open CareerHub & Personal Finance inside TRACE OS
        await page.getByTestId('trace-os-launcher-btn').click();
        await page.getByTestId('launcher-app-careerhub').click();
        await expect(page.getByTestId('trace-os-careerhub')).toContainText('Engineering Intern');
        await expect(page.getByTestId('trace-os-careerhub')).toContainText('22,000 NC / month');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-careerhub-app.png') });

        await page.getByTestId('trace-os-launcher-btn').click();
        await page.getByTestId('launcher-app-finance').click();
        // Completing both CareerHub and Personal Finance completes ECO-004 (+200 NC -> Net Worth 22,840 NC)
        await expect(page.getByTestId('trace-os-finance')).toContainText('22,840 NC');
        await page.getByTestId('trace-os-exit-btn').click();
        await expect(page.getByTestId('trace-os-desktop')).toBeHidden();

        // 3. Visit NovaMart Grocery (23, 26 facing up -> enter interior -> buy Bento Meal)
        await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            if (!raw) return;
            const parsed = JSON.parse(raw);
            parsed.currentMap = 'nova_city';
            parsed.playerPosition = { x: 23 * 16 + 8, y: 26 * 16 + 8, facing: 'up' };
            parsed.livingWorld.clock.minuteOfDay = 11 * 60;
            window.localStorage.setItem('trace_save_v6', JSON.stringify(parsed));
        });
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Enter NovaMart');
        await page.keyboard.press('e');
        await expect(page.getByTestId('hud-location')).toContainText('NovaMart');
        await page.waitForTimeout(250);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-novamart-interior.png') });

        // Walk up to Checkout Counter at (10, 5)
        await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            if (!raw) return;
            const parsed = JSON.parse(raw);
            parsed.playerPosition = { x: 10 * 16 + 8, y: 5 * 16 + 8, facing: 'up' };
            window.localStorage.setItem('trace_save_v6', JSON.stringify(parsed));
        });
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('NovaMart');
        await page.keyboard.press('e');
        await page.getByRole('button', { name: /Open NovaMart Storefront/i }).click();
        await expect(page.getByTestId('shop-modal')).toBeVisible();
        await page.getByTestId('shop-buy-prod_nm_bento').click();
        await expect(page.getByTestId('shop-feedback')).toContainText('NovaMart Bento Meal');
        await page.getByTestId('shop-modal-close-btn').click();

        // 4. Purchase Dual-View Auxiliary Monitor at Victor's Electronics Counter -> completes ECO-002
        await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            if (!raw) return;
            const parsed = JSON.parse(raw);
            parsed.currentMap = 'residence_hale_shop';
            parsed.playerPosition = { x: 7 * 16 + 8, y: 10 * 16 + 8, facing: 'up' };
            window.localStorage.setItem('trace_save_v6', JSON.stringify(parsed));
        });
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        await expect(page.getByTestId('hud-location')).toContainText("Victor's Electronics");
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            "Victor's Electronics",
        );
        await page.keyboard.press('e');
        await page.getByRole('button', { name: /Open Store Catalog/i }).click();
        await expect(page.getByTestId('shop-modal')).toBeVisible();
        await page.getByTestId('shop-buy-prod_ve_monitor').click();
        await expect(page.getByTestId('shop-feedback')).toContainText(
            'Dual-View Auxiliary Monitor',
        );
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '06-victor-electronics-shop.png'),
        });
        await page.getByTestId('shop-modal-close-btn').click();

        // 5. Reload and verify schema v8 + persistent NC balance + purchased inventory items + completed ECO missions
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click({ timeout: 10_000 });
        const savedAfterReload = await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            return raw ? JSON.parse(raw) : null;
        });
        expect(savedAfterReload?.version).toBe(8);
        expect(savedAfterReload?.economy?.currencyCode).toBe('NC');
        expect(savedAfterReload?.collectedItems).toContain('novamart_bento_meal');
        expect(savedAfterReload?.collectedItems).toContain('auxiliary_monitor_24');
        expect(savedAfterReload?.completedObjectives).toContain('eco001_receive_salary');
        expect(savedAfterReload?.completedObjectives).toContain('eco001_visit_novabank');
        expect(savedAfterReload?.completedObjectives).toContain('eco001_transfer_savings');
        expect(savedAfterReload?.completedObjectives).toContain('eco002_buy_upgrade');
        expect(savedAfterReload?.completedObjectives).toContain('eco004_open_careerhub');
        expect(savedAfterReload?.completedObjectives).toContain('eco004_review_finance');
        // Starting 50 + 22,000 salary - 2,500 savings - 85 bento - (discounted monitor) + ECO rewards
        expect(savedAfterReload?.credits).toBeGreaterThan(17_000);
        expect(savedAfterReload?.economy?.accounts?.acct_player_checking?.balance).toBe(
            savedAfterReload?.credits,
        );
        expect(savedAfterReload?.economy?.accounts?.acct_player_savings?.balance).toBe(2_750);

        expect(pageErrors).toEqual([]);
        expect(consoleErrors).toEqual([]);
    });
});
