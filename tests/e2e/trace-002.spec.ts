import fs from 'node:fs';
import path from 'node:path';
import { expect, Page, test } from '@playwright/test';

const SCREENSHOT_DIR =
    '/Users/pushp/.gemini/antigravity/brain/d5e3a0f2-7a62-40c7-82e1-c0a65f12ccfe/scratch/screenshots_trace002';

interface StoredSaveV2 {
    version: number;
    playerName: string;
    career: string;
    currentMap: string;
    level: number;
    xp: number;
    playerPosition: { x: number; y: number; facing: string };
    completedObjectives: string[];
    collectedItems: string[];
    unlockedMissions: string[];
    collectedObservations: string[];
}

async function readSavedState(page: Page): Promise<StoredSaveV2 | null> {
    return page.evaluate(() => {
        const raw =
            window.localStorage.getItem('trace_save_v6') ??
            window.localStorage.getItem('trace_save_v5') ??
            window.localStorage.getItem('trace_save_v4') ??
            window.localStorage.getItem('trace_save_v3') ??
            window.localStorage.getItem('trace_save_v2');
        return raw ? (JSON.parse(raw) as StoredSaveV2) : null;
    });
}

async function holdKey(page: Page, key: string, ms: number): Promise<void> {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
    await page.waitForTimeout(55);
}

/**
 * Guides the player toward a target world coordinate using real WASD keyboard input.
 */
async function walkToward(
    page: Page,
    targetX: number,
    targetY: number,
    finalFacingKey?: 'w' | 'a' | 's' | 'd',
): Promise<StoredSaveV2> {
    const initial = await readSavedState(page);
    const startMap = initial?.currentMap;
    let preferY = false;
    for (let step = 0; step < 36; step++) {
        const save = await readSavedState(page);
        if (!save) throw new Error('Expected local save while playing');
        if (startMap && save.currentMap !== startMap) {
            return save;
        }
        const dx = targetX - save.playerPosition.x;
        const dy = targetY - save.playerPosition.y;

        if (Math.abs(dx) <= 7 && Math.abs(dy) <= 7) {
            if (finalFacingKey) {
                await holdKey(page, finalFacingKey, 45);
            }
            return (await readSavedState(page))!;
        }

        const moveX = (!preferY && Math.abs(dx) > 7) || Math.abs(dy) <= 7;
        if (moveX && Math.abs(dx) > 7) {
            const duration = Math.min(2400, Math.max(70, Math.round((Math.abs(dx) / 86) * 1000)));
            await holdKey(page, dx > 0 ? 'd' : 'a', duration);
            const after = await readSavedState(page);
            if (after && Math.abs(after.playerPosition.x - save.playerPosition.x) < 2) {
                preferY = true;
            }
        } else if (Math.abs(dy) > 7) {
            const duration = Math.min(2400, Math.max(70, Math.round((Math.abs(dy) / 86) * 1000)));
            await holdKey(page, dy > 0 ? 's' : 'w', duration);
            preferY = false;
        }
    }

    if (finalFacingKey) {
        await holdKey(page, finalFacingKey, 45);
    }
    return (await readSavedState(page))!;
}

/**
 * Advances a multi-line dialogue box cleanly (skips typewriter if active, then advances).
 */
async function advanceDialogueLine(page: Page): Promise<void> {
    await page.keyboard.press('e');
    await page.waitForTimeout(80);
    if (await page.getByTestId('dialogue-box').isVisible()) {
        const skipBtn = page.getByTestId('dialogue-box').getByRole('button', { name: /SKIP/i });
        if (await skipBtn.isVisible()) {
            await skipBtn.click();
        }
    }
}

test.describe('TRACE-002 World Exploration, NPCs & Story Engine', () => {
    test('Python Engineer full journey: Apartment -> Nova City -> Reception -> Engineering -> PY-001 + reload', async ({
        page,
    }) => {
        test.setTimeout(150_000);
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on('console', (m) => {
            if (m.type() === 'error') consoleErrors.push(m.text());
        });
        page.on('pageerror', (err) => pageErrors.push(err.message));

        await page.goto('/');
        await page.evaluate(() => window.localStorage.clear());
        await page.reload();

        // Disable typewriter for deterministic fast progression after checking it works
        await page.getByRole('button', { name: 'NEW GAME' }).click();
        await page.locator('#player-name-input').fill('Alex Mercer');
        await page.getByTestId('career-card-python_engineer').click();
        await page.getByRole('button', { name: /BEGIN DAY 1/i }).click();

        await expect(page.getByTestId('hud-location')).toContainText('Apartment 4B');
        await expect(page.getByTestId('dialogue-box')).toBeVisible();

        // Verify typewriter skip + advance on wake-up intro
        await page.keyboard.press('e'); // skip typing line 1
        await page.keyboard.press('e'); // advance to line 2
        await page.keyboard.press('e'); // skip typing line 2
        await page.keyboard.press('e'); // close dialogue
        await expect(page.getByTestId('dialogue-box')).toBeHidden();

        // Disable typewriter in Settings for crisp speed across remaining dialogues
        await page.keyboard.press('Escape');
        await page.getByRole('button', { name: 'Enabled' }).nth(1).click(); // Typewriter -> Instant
        await page.keyboard.press('Escape');

        // 1. Collect Employee ID (3, 3 -> px 56, 58)
        await walkToward(page, 56, 58, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Collect Employee ID',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('hud-quest-card')).toContainText('1/12 completed');

        // 2-3. Laptop Messages (3, 14 -> px 56, 234)
        await walkToward(page, 56, 234, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Check Laptop Messages',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();
        await expect(page.getByTestId('trace-os-messages')).toBeVisible();
        await page.getByTestId('message-item-msg_informant_n').click();
        await page.keyboard.press('Escape'); // closes Messages window
        await page.keyboard.press('Escape'); // exits Personal PC TRACE OS
        await expect(page.getByTestId('hud-quest-card')).toContainText('3/12 completed');

        // 4. Speak to Arthur Vance (15, 13 -> px 240, 218)
        await walkToward(page, 120, 152);
        await walkToward(page, 240, 218, 'd');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Talk: Arthur Vance',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeVisible();
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await page.getByRole('button', { name: /Where exactly is Acme Labs/i }).click();
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();
        await expect(page.getByTestId('hud-quest-card')).toContainText('4/12 completed');

        // 5. Leave Apartment -> Nova City (14, 15 -> px 232, 246)
        await walkToward(page, 232, 246, 's');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Leave Apartment');
        await page.keyboard.press('e');

        await expect(page.getByTestId('hud-location')).toContainText('Nova City — District 01');
        await expect(page.getByTestId('hud-quest-card')).toContainText('5/12 completed');

        // 6. Explore Nova City: step down to sidewalk y=14, then east to Byte & Bean Café
        await walkToward(page, 8 * 16 + 8, 14 * 16 + 4);
        await walkToward(page, 23 * 16 + 8, 14 * 16 + 4);
        await walkToward(page, 23 * 16 + 8, 12 * 16 + 8, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Byte & Bean');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toContainText('House Espresso');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();
        await expect(page.getByTestId('hud-quest-card')).toContainText('6/12 completed');

        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-nova-city.png') });

        // 7. Step south past Omar Reyes & café table, then walk east to Acme Labs Corporate Entrance (47.5, 11)
        await walkToward(page, 23 * 16 + 8, 14 * 16 + 8);
        await walkToward(page, 47 * 16 + 16, 14 * 16 + 8);
        await walkToward(page, 47 * 16 + 16, 11 * 16 + 8);
        await expect(page.getByTestId('hud-location')).toContainText('Acme Labs — Reception');
        await expect(page.getByTestId('hud-quest-card')).toContainText('7/12 completed');

        // 8. Acme Reception: inspect Noticeboard & speak to Evelyn Hart
        await walkToward(page, 20 * 16 + 8, 2 * 16 + 12, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Read Noticeboard');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toContainText('Discontinued Research');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();

        // Walk south-west around the left side of the reception desk (x=12..17, y=9) before approaching Evelyn Hart
        await walkToward(page, 10 * 16 + 8, 10 * 16 + 10);
        await walkToward(page, 14 * 16 + 8, 10 * 16 + 10, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Talk: Evelyn Hart');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toContainText('Evelyn Hart');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-acme-reception.png') });
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toContainText('Adrian Cole');
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();
        await expect(page.getByTestId('hud-quest-card')).toContainText('8/12 completed');

        // 9. Enter Engineering Department (east door x=29, y=9..10)
        await walkToward(page, 27 * 16 + 8, 10 * 16 + 4);
        await walkToward(page, 29 * 16 + 8, 10 * 16 + 4);
        await expect(page.getByTestId('hud-location')).toContainText(
            'Acme Labs — Engineering Dept.',
        );
        await expect(page.getByTestId('hud-quest-card')).toContainText('9/12 completed');

        // 10. Meet Adrian Cole (25, 6)
        await walkToward(page, 25 * 16 + 8, 8 * 16 + 4, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Talk: Adrian Cole');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toContainText('Adrian Cole');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-engineering-adrian.png') });
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();
        await expect(page.getByTestId('hud-quest-card')).toContainText('10/12 completed');

        // 11. Speak to Maya Chen (walk south around her desk via x=22, then stand at 18, 14.5)
        await walkToward(page, 22 * 16, 14 * 16 + 10);
        await walkToward(page, 18 * 16 + 8, 14 * 16 + 10, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Talk: Maya Chen');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toContainText(
            'broken transaction reporting',
        );
        await page.keyboard.press('e');
        await page.getByRole('button', { name: /Where is my assigned workstation/i }).click();
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();
        await expect(page.getByTestId('hud-quest-card')).toContainText('11/12 completed');

        // Open Journal & World Map
        await page.keyboard.press('j');
        await expect(page.getByTestId('journal-modal')).toBeVisible();
        await page.getByTestId('journal-tab-map').click();
        await expect(page.getByTestId('world-map-panel')).toContainText('YOU ARE HERE');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-journal-world-map.png') });
        await page.keyboard.press('Escape');

        // 12. Locate Assigned Workstation (10, 16 -> approach via y=18 to stand on teal mat 10, 17)
        await walkToward(page, 14 * 16 + 8, 18 * 16 + 4);
        await walkToward(page, 10 * 16 + 8, 17 * 16 + 12, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Inspect Your Workstation',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();
        await expect(page.getByTestId('trace-os-work-portal')).toContainText(
            'PY-001 — The Broken Routine',
        );
        await expect(page.getByTestId('hud-quest-card')).toContainText('12/12 completed');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-py001-workstation.png') });
        await page.keyboard.press('Escape'); // closes Work Portal window
        await page.keyboard.press('Escape'); // exits TRACE OS

        // Reload persistence check
        await page.reload();
        const cont = page.getByRole('button', { name: /CONTINUE/ });
        await expect(cont).toBeEnabled();
        await expect(cont).toContainText('12/12');
        await cont.click();
        await expect(page.getByTestId('hud-location')).toContainText(
            'Acme Labs — Engineering Dept.',
        );
        await expect(page.getByTestId('hud-quest-card')).toContainText('12/12 completed');

        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });

    test('Cybersecurity Engineer journey + TRACE-001 v1 save migration', async ({ page }) => {
        test.setTimeout(120_000);
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on('console', (m) => {
            if (m.type() === 'error') consoleErrors.push(m.text());
        });
        page.on('pageerror', (err) => pageErrors.push(err.message));

        // A. Verify TRACE-001 v1 save migration works on load without losing progress
        await page.goto('/');
        await page.evaluate(() => {
            window.localStorage.clear();
            window.localStorage.setItem(
                'trace_save_v1',
                JSON.stringify({
                    version: 1,
                    playerName: 'Legacy User',
                    career: 'cybersecurity_engineer',
                    rank: 'Intern',
                    level: 1,
                    xp: 45,
                    xpToNext: 100,
                    currentScene: 'ApartmentScene',
                    playerPosition: { x: 200, y: 180, facing: 'down' },
                    completedObjectives: ['collect_employee_id', 'inspect_messages'],
                    collectedItems: ['acme_employee_id'],
                    storyProgress: {
                        wokeUp: true,
                        collectedId: true,
                        readMessages: true,
                        talkedToCaretaker: false,
                        leftApartment: false,
                    },
                    readMessageIds: ['msg_acme_onboarding', 'msg_informant_n'],
                    updatedAt: '2026-12-17T00:00:00.000Z',
                }),
            );
        });
        await page.reload();
        await expect(page.getByRole('button', { name: /CONTINUE/ })).toContainText('Legacy User');
        await expect(page.getByRole('button', { name: /CONTINUE/ })).toContainText('3/12');

        // B. Start Cybersecurity Engineer at Acme Reception (seed cleanly up to reception arrival to focus test on Security Dept)
        await page.evaluate(() => {
            window.localStorage.clear();
            window.localStorage.setItem(
                'trace_settings_v1',
                JSON.stringify({
                    sfxEnabled: true,
                    sfxVolume: 0.4,
                    ambienceEnabled: false,
                    textSpeed: 'fast',
                    typewriterEnabled: false,
                    scalingMode: 'integer',
                }),
            );
            window.localStorage.setItem(
                'trace_save_v2',
                JSON.stringify({
                    version: 2,
                    playerName: 'Elena Recruit',
                    career: 'cybersecurity_engineer',
                    rank: 'Intern',
                    level: 1,
                    xp: 110,
                    xpToNext: 150,
                    currentMap: 'acme_reception',
                    playerPosition: { x: 14 * 16 + 16, y: 18 * 16, facing: 'up' },
                    discoveredLocations: ['apartment', 'nova_city', 'acme_reception'],
                    completedObjectives: [
                        'collect_employee_id',
                        'read_welcome_message',
                        'read_n_message',
                        'speak_to_caretaker',
                        'leave_apartment',
                        'explore_nova_city',
                        'find_acme_labs',
                    ],
                    collectedItems: ['acme_employee_id'],
                    storyProgress: {
                        wokeUp: true,
                        collectedId: true,
                        readWelcomeMessage: true,
                        readNMessage: true,
                        talkedToCaretaker: true,
                        leftApartment: true,
                        exploredNovaCity: true,
                        enteredAcmeLabs: true,
                        spokeToEvelyn: false,
                        enteredDepartment: false,
                        metMentor: false,
                        spokeToColleague: false,
                        locatedWorkstation: false,
                    },
                    readMessageIds: ['msg_acme_onboarding', 'msg_informant_n'],
                    knownNpcIds: ['npc_caretaker'],
                    collectedObservations: [],
                    unlockedMissions: [],
                    selectedChoices: [],
                    updatedAt: new Date().toISOString(),
                }),
            );
        });
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();
        await expect(page.getByTestId('hud-location')).toContainText('Acme Labs — Reception');

        // Speak to Evelyn Hart (routes Cybersecurity to west Security doors)
        await walkToward(page, 14 * 16 + 8, 10 * 16 + 10, 'w');
        await page.keyboard.press('e');
        await advanceDialogueLine(page);
        await expect(page.getByTestId('dialogue-box')).toContainText('Security Department');
        await advanceDialogueLine(page);
        await advanceDialogueLine(page);
        await expect(page.getByTestId('dialogue-box')).toBeHidden();

        // Enter Security Department (west door x=0, y=9..10)
        await walkToward(page, 2 * 16, 10 * 16 + 4);
        await walkToward(page, 8, 10 * 16 + 4);
        await expect(page.getByTestId('hud-location')).toContainText('Acme Labs — Security Dept.');

        // Meet Elena Ward (15, 7) — walk along y=14 south of Daniel's desk, then up to Elena
        await walkToward(page, 31 * 16 + 8, 14 * 16 + 4);
        await walkToward(page, 15 * 16 + 8, 14 * 16 + 4);
        await walkToward(page, 15 * 16 + 8, 9 * 16 + 4, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Talk: Elena Ward');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toContainText(
            'suspicious activity is not the same as confirmed compromise',
        );
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-security-elena.png') });
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();

        // Speak to Daniel Brooks (23, 12 -> walk south between desks to y=14, then east to 23, 14)
        await walkToward(page, 19 * 16 + 8, 14 * 16 + 4);
        await walkToward(page, 23 * 16 + 8, 14 * 16 + 4, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Talk: Daniel Brooks',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toContainText(
            'unusual employee login last night',
        );
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await page.getByRole('button', { name: /head to my workstation/i }).click();
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();

        // Inspect SOC Workstation (10, 16 -> approach via y=18 to stand on teal mat 10, 17)
        await walkToward(page, 14 * 16 + 8, 18 * 16 + 4);
        await walkToward(page, 10 * 16 + 8, 17 * 16 + 12, 'w');
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();
        await expect(page.getByTestId('trace-os-work-portal')).toContainText(
            'SEC-001 — The Midnight Login',
        );
        await expect(page.getByTestId('hud-quest-card')).toContainText('12/12 completed');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-sec001-workstation.png') });

        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });
});
