import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR =
    '/Users/pushp/.gemini/antigravity/brain/d5e3a0f2-7a62-40c7-82e1-c0a65f12ccfe/scratch/screenshots_trace003';

test.describe('TRACE-003 Progression, Quest Journal, Skills, Inventory & Evidence Board', () => {
    test('RPG UI overlays, skill unlock, inventory inspection, quest tracking, evidence hypotheses & persistence', async ({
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

        // Seed a valid TRACE-002 v2 save cleanly to verify live browser migration -> TRACE-003 RPG features
        await page.goto('/');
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
                    playerName: 'Alex Mercer',
                    career: 'python_engineer',
                    rank: 'Intern',
                    level: 3,
                    xp: 20,
                    xpToNext: 150,
                    currentMap: 'engineering_dept',
                    playerPosition: { x: 10 * 16 + 8, y: 17 * 16 + 12, facing: 'up' },
                    discoveredLocations: [
                        'apartment',
                        'nova_city',
                        'acme_reception',
                        'engineering_dept',
                    ],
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
                        spokeToEvelyn: true,
                        enteredDepartment: true,
                        metMentor: true,
                        spokeToColleague: true,
                        locatedWorkstation: true,
                    },
                    readMessageIds: ['msg_acme_onboarding', 'msg_informant_n'],
                    knownNpcIds: ['npc_caretaker', 'npc_evelyn', 'npc_adrian', 'npc_maya'],
                    collectedObservations: ['obs_noticeboard', 'obs_old_photo', 'obs_eng_printout'],
                    unlockedMissions: ['py_001'],
                    selectedChoices: ['ask_arthur_brother'],
                    updatedAt: '2026-12-17T00:00:00.000Z',
                }),
            );
        });

        await page.reload();
        const contBtn = page.getByRole('button', { name: /CONTINUE/ });
        await expect(contBtn).toContainText('Alex Mercer');
        await expect(contBtn).toContainText('Lv. 3');
        await contBtn.click();

        await expect(page.getByTestId('hud-player-card')).toContainText('Engineering Intern');
        await expect(page.getByTestId('hud-sp-badge')).toContainText('2 SP');

        // 1. Open Character Profile [C]
        await page.keyboard.press('c');
        await expect(page.getByTestId('profile-modal')).toBeVisible();
        await expect(page.getByTestId('profile-skill-points')).toContainText('2');
        await expect(page.getByTestId('profile-modal')).toContainText('Junior Python Developer');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-character-profile.png') });
        await page.keyboard.press('Escape');

        // 2. Open Skill Tree [K], verify locked prerequisite guard & unlock py_data_types + py_control_flow
        await page.keyboard.press('k');
        await expect(page.getByTestId('skills-modal')).toBeVisible();
        await page.getByTestId('skill-node-py_control_flow').click();
        await expect(page.getByTestId('skill-locked-notice')).toContainText(
            'Requirements not yet satisfied',
        );

        await page.getByTestId('skill-node-py_data_types').click();
        await page.getByTestId('unlock-skill-button').click();
        await expect(page.getByTestId('skill-points-balance')).toContainText('Available SP: 1');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-skill-tree.png') });
        await page.keyboard.press('Escape');

        // 3. Open Inventory [I], inspect unlocked Transaction Validator & Engineering Notebook, protect essential ID
        await page.keyboard.press('i');
        await expect(page.getByTestId('inventory-modal')).toBeVisible();
        await expect(page.getByTestId('inventory-slot-tool_transaction_validator')).toBeVisible();
        await page.getByTestId('inventory-slot-acme_employee_id').click();
        await page.getByTestId('inventory-discard-btn').click();
        await expect(page.getByTestId('inventory-action-feedback')).toContainText(
            'Story-essential',
        );

        await page.getByTestId('inventory-slot-engineering_notebook').click();
        await page.getByTestId('inventory-use-btn').click();
        await expect(page.getByTestId('inventory-action-feedback')).toContainText(
            'aggregated summary',
        );
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-inventory.png') });
        await page.keyboard.press('Escape');

        // 4. Open Quest Journal [J], filter & track PY-001 in HUD
        await page.keyboard.press('j');
        await expect(page.getByTestId('journal-modal')).toBeVisible();
        await page.getByTestId('journal-quest-py_001').click();
        await page.getByTestId('track-quest-py_001').click();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-quest-journal.png') });
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('hud-quest-card')).toContainText('The Broken Routine');

        // 5. Open Evidence Board [B], connect two evidence cards with a hypothesis & save personal note
        await page.keyboard.press('b');
        await expect(page.getByTestId('evidence-board-modal')).toBeVisible();
        await page.getByTestId('evidence-card-ev_n_message').click();
        await page
            .getByPlaceholder('Optional hypothesis note before linking...')
            .fill('N warning matches checksum mismatch in Building B');
        await page.getByTestId('start-evidence-link-btn').click();
        await page.getByTestId('evidence-card-ev_eng_printout').click();
        await expect(page.getByTestId('evidence-board-modal')).toContainText(
            'N warning matches checksum mismatch in Building B',
        );

        await page.getByPlaceholder('Note title...').fill('First Day Lead');
        await page
            .getByPlaceholder('Record your working deduction or unanswered question...')
            .fill('Compare MIRROR-sync logs against brother disappearance timeline.');
        await page.getByRole('button', { name: 'Save Note' }).click();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-evidence-board.png') });
        await page.keyboard.press('Escape');

        // 6. Reload and confirm v3 state (skills, abilities, tracked quest, evidence connections, notes) persisted
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();
        await expect(page.getByTestId('hud-quest-card')).toContainText('The Broken Routine');
        await page.keyboard.press('b');
        await expect(page.getByTestId('evidence-board-modal')).toContainText('First Day Lead');
        await expect(page.getByTestId('evidence-board-modal')).toContainText(
            'HYPOTHESIS THREADS (1)',
        );
        await page.keyboard.press('Escape');

        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });
});
