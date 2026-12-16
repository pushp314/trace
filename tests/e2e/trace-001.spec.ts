import fs from 'node:fs';
import path from 'node:path';
import { expect, Page, test } from '@playwright/test';

const SCREENSHOT_DIR = path.join(
    '/Users/pushp/.gemini/antigravity/brain/d5e3a0f2-7a62-40c7-82e1-c0a65f12ccfe/scratch/screenshots',
);

interface StoredSave {
    playerName: string;
    career: string;
    level: number;
    xp: number;
    playerPosition: { x: number; y: number; facing: string };
    completedObjectives: string[];
    collectedItems: string[];
}

async function readSavedState(page: Page): Promise<StoredSave | null> {
    return page.evaluate(() => {
        const raw = window.localStorage.getItem('trace_save_v1');
        return raw ? (JSON.parse(raw) as StoredSave) : null;
    });
}

async function holdKey(page: Page, key: string, ms: number): Promise<void> {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
    await page.waitForTimeout(180);
}

/**
 * Guides the player toward a target world coordinate using real keyboard input (WASD).
 */
async function walkToward(
    page: Page,
    targetX: number,
    targetY: number,
    finalFacingKey?: 'w' | 'a' | 's' | 'd',
): Promise<StoredSave> {
    for (let step = 0; step < 30; step++) {
        const save = await readSavedState(page);
        if (!save) throw new Error('Expected local save while playing');
        const dx = targetX - save.playerPosition.x;
        const dy = targetY - save.playerPosition.y;

        if (Math.abs(dx) <= 8 && Math.abs(dy) <= 8) {
            if (finalFacingKey) {
                await holdKey(page, finalFacingKey, 60);
            }
            return (await readSavedState(page))!;
        }

        if (Math.abs(dx) > 8) {
            const duration = Math.min(800, Math.max(90, Math.round((Math.abs(dx) / 78) * 1000)));
            await holdKey(page, dx > 0 ? 'd' : 'a', duration);
        } else if (Math.abs(dy) > 8) {
            const duration = Math.min(800, Math.max(90, Math.round((Math.abs(dy) / 78) * 1000)));
            await holdKey(page, dy > 0 ? 's' : 'w', duration);
        }
    }

    if (finalFacingKey) {
        await holdKey(page, finalFacingKey, 60);
    }
    return (await readSavedState(page))!;
}

test.describe('TRACE-001 First Playable Vertical Slice', () => {
    test('full menu, career select, apartment gameplay, dialogue, messages, persistence, and scaling', async ({
        page,
    }) => {
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on('console', (msg) => {
            if (msg.type() === 'error') {
                console.error('BROWSER CONSOLE ERROR:', msg.text());
                consoleErrors.push(msg.text());
            }
        });
        page.on('pageerror', (err) => {
            console.error('BROWSER PAGEERROR:', err.stack || err.message);
            pageErrors.push(err.message);
        });

        // 1. Main Menu on fresh load
        await page.goto('/');
        await page.evaluate(() => window.localStorage.clear());
        await page.reload();

        await expect(page.getByRole('heading', { name: 'TRACE' })).toBeVisible();
        await expect(page.getByText('The Art of Investigation')).toBeVisible();
        await expect(page.getByRole('button', { name: 'NEW GAME' })).toBeVisible();
        await expect(page.getByRole('button', { name: /CONTINUE/ })).toBeDisabled();

        // Verify Phaser canvas rendered once
        await expect(page.locator('[data-testid="phaser-host"] canvas')).toHaveCount(1);

        // Open & close Credits and Settings modals
        await page.getByRole('button', { name: 'CREDITS' }).click();
        await expect(page.getByRole('dialog', { name: /Credits/i })).toBeVisible();
        await page.getByRole('button', { name: 'CLOSE', exact: true }).click();

        await page.getByRole('button', { name: 'SETTINGS' }).click();
        await expect(page.getByRole('dialog', { name: /Settings/i })).toBeVisible();
        await page.getByRole('button', { name: 'RESUME' }).click();

        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-main-menu.png') });

        // 2. Route navigation check: / -> /credits -> / (no Phaser duplication)
        await page.getByRole('link', { name: /Asset Manifest/i }).click();
        await expect(page).toHaveURL(/\/credits/);
        await expect(page.getByRole('heading', { name: /TRACE — CREDITS/i })).toBeVisible();
        await page.getByRole('link', { name: /BACK TO GAME/i }).click();
        await expect(page).toHaveURL(/\/$/);
        await expect(page.locator('[data-testid="phaser-host"] canvas')).toHaveCount(1);

        // 3. New Game -> Character & Career Selection
        await page.getByRole('button', { name: 'NEW GAME' }).click();
        await expect(page.getByText('PERSONNEL INTAKE — ACME LABS')).toBeVisible();

        const nameInput = page.locator('#player-name-input');
        await nameInput.fill('Maya Lin');
        await page.getByTestId('career-card-cybersecurity_engineer').click();
        await expect(page.getByTestId('career-card-cybersecurity_engineer')).toHaveAttribute(
            'aria-pressed',
            'true',
        );
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-career-select.png') });

        await page.getByRole('button', { name: /BEGIN DAY 1/i }).click();

        // 4. Apartment Scene & Wake-up Intro + Dialogue Input Lock
        await expect(page.getByTestId('hud-player-card')).toContainText('Maya Lin');
        await expect(page.getByTestId('hud-player-card')).toContainText('Cybersecurity Engineer');
        await expect(page.getByTestId('hud-quest-card')).toContainText('A New Beginning');

        await expect(page.getByTestId('dialogue-box')).toBeVisible();
        const spawnBefore = await readSavedState(page);
        expect(spawnBefore?.playerPosition).toBeTruthy();

        // Attempt to move while dialogue is open -> position must NOT change
        await holdKey(page, 'd', 350);
        const spawnDuringDialogue = await readSavedState(page);
        expect(spawnDuringDialogue?.playerPosition.x).toBe(spawnBefore?.playerPosition.x);
        expect(spawnDuringDialogue?.playerPosition.y).toBe(spawnBefore?.playerPosition.y);

        // Advance wake-up dialogue
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();

        // 5. Wall collision & Collect Employee ID on nightstand (tile 3, 2 -> stand at 3, 3 => px 56, 58)
        await walkToward(page, 56, 58, 'w');
        // Push upward into solid nightstand/wall for 500ms -> must remain bounded (>= 42px)
        await holdKey(page, 'w', 500);
        const afterWallPush = await readSavedState(page);
        expect(afterWallPush!.playerPosition.y).toBeGreaterThanOrEqual(42);

        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Collect Employee ID',
        );
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-apartment-gameplay.png') });

        await page.keyboard.press('e');
        await expect(page.getByTestId('hud-quest-card')).toContainText('1/4 completed');

        // Open Inventory with I and verify Employee ID is present
        await page.keyboard.press('i');
        await expect(page.getByTestId('inventory-modal')).toContainText('Acme Labs Employee ID');
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('inventory-modal')).toBeHidden();

        // 6. Walk to Laptop Desk (3, 14 -> px 56, 234) and inspect TRACE OS Messages
        await walkToward(page, 56, 234, 'w');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Check Laptop Messages',
        );
        await page.keyboard.press('e');

        await expect(page.getByTestId('trace-os-messages')).toBeVisible();
        await expect(page.getByTestId('trace-os-messages')).toContainText(
            'Welcome to Acme Labs. Please report to your assigned department by 9:00 AM.',
        );

        await page.getByTestId('message-item-msg_informant_n').click();
        await expect(page.getByTestId('trace-os-messages')).toContainText(
            'Your brother discovered something. His last program is still running somewhere inside Acme Labs. Trust the evidence, not the people. — N',
        );
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-trace-os-messages.png') });

        await page.keyboard.press('Escape');
        await expect(page.getByTestId('trace-os-messages')).toBeHidden();
        await expect(page.getByTestId('hud-quest-card')).toContainText('2/4 completed');

        // 7. Walk through archway (y ~ 152) to Arthur Vance near (15, 13 -> px 244, 218)
        await walkToward(page, 120, 152);
        await walkToward(page, 240, 218, 'd');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Talk: Arthur Vance',
        );

        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeVisible();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-caretaker-dialogue.png') });

        // Confirm movement is locked during NPC dialogue
        const beforeNpcMove = await readSavedState(page);
        await holdKey(page, 'a', 300);
        const duringNpcMove = await readSavedState(page);
        expect(duringNpcMove?.playerPosition.x).toBe(beforeNpcMove?.playerPosition.x);

        // Advance Caretaker lines and select a choice
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await page
            .getByRole('button', { name: /Did you know my brother when he lived here/i })
            .click();
        await page.keyboard.press('e');
        await page.keyboard.press('e');
        await expect(page.getByTestId('dialogue-box')).toBeHidden();
        await expect(page.getByTestId('hud-quest-card')).toContainText('3/4 completed');

        // 8. Reload page and verify Continue Game restores exact progress & position
        await page.reload();
        const continueBtn = page.getByRole('button', { name: /CONTINUE/ });
        await expect(continueBtn).toBeEnabled();
        await expect(continueBtn).toContainText('Maya Lin');
        await expect(continueBtn).toContainText('3/4');

        await continueBtn.click();
        await expect(page.getByTestId('hud-player-card')).toContainText('Maya Lin');
        await expect(page.getByTestId('hud-quest-card')).toContainText('3/4 completed');
        await expect(page.getByTestId('hud-xp')).toContainText('70/100 XP');

        // 9. Walk to Entrance Door (14, 15 -> px 232, 246) facing down and leave apartment
        await walkToward(page, 232, 246, 's');
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText('Leave Apartment');
        await page.keyboard.press('e');

        await expect(page.getByTestId('chapter-complete-modal')).toBeVisible();
        await expect(page.getByTestId('chapter-complete-modal')).toContainText('A New Beginning');
        await expect(page.getByTestId('hud-player-card')).toContainText('Lv. 2');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-quest-complete.png') });

        // 10. Verify responsive scaling at 1920x1080 and 1280x720
        await page.setViewportSize({ width: 1920, height: 1080 });
        await page.waitForTimeout(200);
        const canvas1080 = await page.locator('[data-testid="phaser-host"] canvas').boundingBox();
        expect(canvas1080?.width).toBeGreaterThanOrEqual(1536);

        await page.setViewportSize({ width: 1280, height: 720 });
        await page.waitForTimeout(200);
        const canvas720 = await page.locator('[data-testid="phaser-host"] canvas').boundingBox();
        expect(canvas720?.width).toBeGreaterThanOrEqual(1152);

        const hasHorizontalOverflow = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(hasHorizontalOverflow).toBe(false);

        // Assert zero console/page errors
        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });
});
