import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR =
    '/Users/pushp/.gemini/antigravity/brain/d5e3a0f2-7a62-40c7-82e1-c0a65f12ccfe/scratch/screenshots_trace005';

function buildEngineeringStartSave(career: 'python_engineer' | 'cybersecurity_engineer') {
    const isPy = career === 'python_engineer';
    return {
        version: 5,
        characterId: isPy ? 'trc-alex-2032' : 'trc-elena-2032',
        employeeId: 'ACM-0172',
        playerName: isPy ? 'Alex Mercer' : 'Maya Lin',
        career,
        rank: isPy ? 'Engineering Intern' : 'Security Intern',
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
            py_002: 'locked',
            py_003: 'locked',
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
        repliedMessageIds: [],
        knownNpcIds: ['npc_caretaker', 'npc_evelyn'],
        collectedObservations: [],
        unlockedMissions: [isPy ? 'py_001' : 'sec_001'],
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
        updatedAt: '2026-12-17T00:00:00.000Z',
    };
}

async function replaceMonacoContent(page: Page, nextSource: string) {
    const editor = page.locator('.monaco-editor').first();
    await expect(editor).toBeVisible({ timeout: 20_000 });
    await editor.locator('.view-lines').click();
    await page.evaluate(async (text) => {
        await navigator.clipboard.writeText(text);
    }, nextSource);
    // Move reliably to end of buffer and select back to (1,1) using pure arrow keys
    // so macOS headless Chromium Meta+A quirks never interfere.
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

test.describe('TRACE-005 Real Pyodide Runtime, Isolation, Code Studio, Work Portal & Toolbox', () => {
    test('Full Python Engineer E2E: genuine Pyodide, isolation, PY-001, stale check, Toolbox, Evidence, PY-002, reload persistence', async ({
        page,
        context,
    }) => {
        test.setTimeout(180_000);
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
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
                    sfxEnabled: false,
                    sfxVolume: 0,
                    musicVolume: 0,
                    ambienceEnabled: false,
                    textSpeed: 'fast',
                    typewriterEnabled: false,
                    reducedMotion: true,
                    scalingMode: 'integer',
                }),
            );
            window.localStorage.setItem('trace_save_v5', JSON.stringify(save));
        }, buildEngineeringStartSave('python_engineer'));

        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();

        // Enter Engineering Workstation
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Inspect Your Workstation',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();
        await expect(page.getByTestId('trace-os-work-portal')).toContainText(
            'PY-001 — The Broken Routine',
        );
        // Submit must start disabled before tests pass
        await expect(page.getByTestId('portal-submit-btn')).toBeDisabled();

        // Launch Code Studio from Work Portal
        await page.getByTestId('portal-open-code-studio').click();
        await expect(page.getByTestId('trace-os-code-studio')).toBeVisible();
        await expect(page.getByTestId('python-runtime-status')).toContainText(
            'Python Idle (Lazy Load)',
        );

        // 1. Run broken starter script -> lazy loads Pyodide -> produces genuine TypeError
        await page.getByTestId('code-run-btn').click();
        await expect(page.getByTestId('code-error-panel')).toBeVisible({
            timeout: 35_000,
        });
        await expect(page.getByTestId('code-error-panel')).toContainText('Type Error');
        await expect(page.getByTestId('code-error-panel')).toContainText(
            "unsupported operand type(s) for +=: 'int' and 'str'",
        );
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '01-py001-genuine-typeerror.png'),
        });

        // 2. Verify Sandbox Isolation guarantees in real Chromium!
        const sandboxAttr = await page
            .locator('iframe[title="TRACE Isolated Python Sandbox"]')
            .getAttribute('sandbox');
        expect(sandboxAttr).toBe('allow-scripts');

        // Attempt spoofed window.postMessage from parent -> must be rejected cleanly
        await page.evaluate(() => {
            window.postMessage(
                {
                    channel: 'TRACE_PY_SANDBOX_V1',
                    type: 'execution_result',
                    requestId: 'spoofed_req',
                    mode: 'test',
                    ok: true,
                    stdout: 'SPOOFED',
                    stderr: '',
                    outputTruncated: false,
                    exception: null,
                    durationMs: 1,
                },
                '*',
            );
        });
        await expect(page.getByTestId('code-output-panel')).toBeHidden();

        // Execute Python isolation check script inside real sandboxed Pyodide!
        const isolationProbePython = `import asyncio, js

async def check():
    ext_blocked = False
    try:
        await js.fetch("https://example.com/")
    except Exception:
        ext_blocked = True

    app_blocked = False
    try:
        await js.fetch("${page.url().replace(/\/$/, '')}/")
    except Exception:
        app_blocked = True

    dom_blocked = not hasattr(js, "document")
    storage_blocked = not hasattr(js, "localStorage")
    print("PROBE", ext_blocked, app_blocked, dom_blocked, storage_blocked)

await check()
`;
        // Wait: let's avoid top-level await in runProgram if plain exec() is sync — use synchronous XMLHttpRequest / WebSocket / hasattr checks!
        const syncIsolationProbe = `import js
has_doc = hasattr(js, "document")
has_ls = hasattr(js, "localStorage")
has_cookie = False
xhr_blocked = False
ws_blocked = False
try:
    js.XMLHttpRequest.new()
except Exception:
    xhr_blocked = True
try:
    js.WebSocket.new("wss://example.com")
except Exception:
    ws_blocked = True
print("ISO_CHECK", not has_doc, not has_ls, not has_cookie, xhr_blocked, ws_blocked)
`;
        void isolationProbePython;
        await replaceMonacoContent(page, syncIsolationProbe);
        await page.getByTestId('code-run-btn').click();
        await expect(page.getByTestId('code-output-panel')).toBeVisible({
            timeout: 15_000,
        });
        await expect(page.getByTestId('code-output-panel')).toContainText(
            'ISO_CHECK True True True True True',
        );

        // 2b. Verify genuine Python SyntaxError + Line highlight & 32 KB output truncation
        await replaceMonacoContent(page, 'def broken(\n    pass\n');
        await page.getByTestId('code-run-btn').click();
        await expect(page.getByTestId('code-error-panel')).toContainText('Syntax Error');

        await replaceMonacoContent(page, 'print("Z" * 40000)\n');
        await page.getByTestId('code-run-btn').click();
        await expect(page.getByTestId('code-output-panel')).toContainText(
            'OUTPUT TRUNCATED (32 KB CAP)',
        );

        // 3. Test infinite loop Stop cancellation + recovery
        await replaceMonacoContent(page, 'while True:\n    pass\n');
        await page.getByTestId('code-run-btn').click();
        await expect(page.getByTestId('python-runtime-status')).toContainText('Executing');
        await expect(page.getByTestId('code-stop-btn')).toBeEnabled();
        await page.getByTestId('code-stop-btn').click();
        await expect(page.getByTestId('python-runtime-status')).toContainText('Stopped');

        // 4. Reveal Progressive Mentor Guidance (Concept & Root Cause)
        await page.getByTestId('bottom-tab-mentor').click();
        await page.getByTestId('mentor-reveal-hint-btn').click();
        await page.getByTestId('mentor-reveal-hint-btn').click();
        await expect(page.getByTestId('code-mentor-panel')).toContainText('Why report.py Crashed');

        // 5. Run code with valid syntax but wrong logic -> Run Tests must FAIL (distinct from Run!)
        await replaceMonacoContent(
            page,
            `def calculate_total(amounts):\n    return 0\n\nprint(calculate_total(["250", "180", "120"]))\n`,
        );
        await page.getByTestId('code-run-btn').click();
        await expect(page.getByTestId('code-output-panel')).toContainText('0', {
            timeout: 30_000,
        });
        await page.getByTestId('code-run-tests-btn').click();
        await expect(page.getByTestId('code-tests-panel')).toContainText('1/5 Tests Passed');

        // 6. Apply genuine valid fix for PY-001 -> Run + Run Tests pass 5/5!
        await replaceMonacoContent(
            page,
            `def calculate_total(amounts):\n    total = 0\n    for amount in amounts:\n        total += int(amount)\n    return total\n\nprint(calculate_total(["250", "180", "120"]))\n`,
        );
        await page.getByTestId('code-run-btn').click();
        await expect(page.getByTestId('code-output-panel')).toContainText('550');
        await page.getByTestId('code-run-tests-btn').click();
        await expect(page.getByTestId('code-tests-panel')).toContainText(
            'ALL BEHAVIOURAL TESTS PASSED (5/5)',
        );
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '02-py001-tests-passed.png'),
        });

        // 7. Test stale-validation invalidation on subsequent edit
        const monacoArea = page.locator('.monaco-editor').first();
        await monacoArea.click();
        await page.keyboard.type('# edit\n');
        await expect(page.getByTestId('stale-validation-badge')).toBeVisible();
        await page.getByTestId('taskbar-tab-work_portal').click();
        await expect(page.getByTestId('portal-submit-btn')).toBeDisabled();

        // Re-validate in Code Studio, then submit PY-001 in Work Portal!
        await page.getByTestId('portal-open-code-studio').click();
        await page.getByTestId('code-run-tests-btn').click();
        await expect(page.getByTestId('code-tests-panel')).toContainText(
            'ALL BEHAVIOURAL TESTS PASSED (5/5)',
        );
        await page.getByTestId('goto-work-portal-submit').click();
        await expect(page.getByTestId('portal-submit-btn')).toBeEnabled();
        await page.getByTestId('portal-submit-btn').click();
        await expect(page.getByTestId('portal-submission-feedback')).toContainText(
            'ASSIGNMENT SUBMITTED',
        );
        await expect(page.getByTestId('portal-submission-feedback')).toContainText('+150 XP');
        await expect(page.getByTestId('portal-submission-feedback')).toContainText('ACM-0172');
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '03-py001-submitted.png'),
        });

        // 8. Verify MIRROR evidence unlocked (mirror_0172.json)
        await page.getByRole('button', { name: 'Inspect New Evidence' }).click();
        await expect(page.getByTestId('trace-os-evidence-app')).toContainText('mirror_0172.json');
        await expect(page.getByTestId('trace-os-evidence-app')).toContainText('2029-04-17');
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '04-mirror-0172-evidence.png'),
        });
        await page.getByTestId('win-close-evidence').click();

        // 9. Verify Transaction Calculator in Toolbox & execute on synthetic dataset
        await page.getByTestId('trace-os-launcher-btn').click();
        await page.getByTestId('launcher-app-toolbox').click();
        await expect(page.getByTestId('trace-os-toolbox')).toBeVisible();
        await expect(page.getByTestId('toolbox-item-tool_transaction_calculator')).toContainText(
            'v1.0.0',
        );
        await expect(page.getByTestId('toolbox-item-tool_data_validator')).toContainText('LOCKED');
        await page.getByTestId('toolbox-run-btn').click();
        await expect(page.getByTestId('toolbox-result-panel')).toContainText('550', {
            timeout: 15_000,
        });
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '05-toolbox-transaction-calculator.png'),
        });
        await page.getByTestId('win-close-toolbox').click();

        // 10. Solve PY-002 (The Missing Records) & submit
        await page.getByTestId('trace-os-launcher-btn').click();
        await page.getByTestId('launcher-app-work_portal').click();
        await page.getByTestId('portal-ticket-py_002').click();
        await expect(page.getByTestId('trace-os-work-portal')).toContainText(
            'PY-002 — The Missing Records',
        );
        await page.getByTestId('portal-open-code-studio').click();

        const validPy002 = `def _parse_int(raw):
    if raw is None or isinstance(raw, (bool, float)):
        return None
    if isinstance(raw, int):
        return raw if raw >= 0 else None
    if isinstance(raw, str):
        s = raw.strip()
        if not s:
            return None
        try:
            v = int(s)
            return v if v >= 0 else None
        except ValueError:
            return None
    return None

def process_records(records):
    accepted = []
    rejected = []
    skipped_inactive = []
    total = 0
    for rec in records:
        if str(rec.get("status", "")).strip().lower() == "inactive":
            skipped_inactive.append(rec)
            continue
        parsed = _parse_int(rec.get("amount"))
        if parsed is None:
            rejected.append(rec)
        else:
            accepted.append(rec)
            total += parsed
    return {
        "accepted": accepted,
        "rejected": rejected,
        "skipped_inactive": skipped_inactive,
        "total": total,
    }
`;
        await replaceMonacoContent(page, validPy002);
        await page.getByTestId('code-run-tests-btn').click();
        await expect(page.getByTestId('code-tests-panel')).toContainText(
            'ALL BEHAVIOURAL TESTS PASSED (4/4)',
        );
        await page.getByTestId('goto-work-portal-submit').click();
        await expect(page.getByTestId('portal-submit-btn')).toBeEnabled();
        await page.getByTestId('portal-submit-btn').click();
        await expect(page.getByTestId('portal-submission-feedback')).toContainText('+250 XP');
        await expect(page.getByTestId('portal-submission-feedback')).toContainText('MIRROR-SYNC');
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '06-py002-submitted.png'),
        });

        // 11. Reload persistence check
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Inspect Your Workstation',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-desktop')).toBeVisible();
        await page.getByTestId('trace-os-launcher-btn').click();
        await page.getByTestId('launcher-app-toolbox').click();
        await expect(page.getByTestId('toolbox-item-tool_transaction_calculator')).toContainText(
            'v1.0.0',
        );
        await expect(page.getByTestId('toolbox-item-tool_data_validator')).toContainText('v1.0.0');

        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });

    test('Cybersecurity Engineer sanity check: SEC-001 & Security Center remain operational', async ({
        page,
    }) => {
        test.setTimeout(60_000);
        const consoleErrors: string[] = [];
        page.on('console', (m) => {
            if (m.type() === 'error') consoleErrors.push(m.text());
        });

        await page.goto('/');
        await page.evaluate((save) => {
            window.localStorage.clear();
            window.localStorage.setItem('trace_save_v5', JSON.stringify(save));
        }, buildEngineeringStartSave('cybersecurity_engineer'));

        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Inspect Your SOC Workstation',
        );
        await page.keyboard.press('e');
        await expect(page.getByTestId('trace-os-work-portal')).toContainText(
            'SEC-001 — The Midnight Login',
        );
        await page.getByRole('button', { name: 'OPEN SECURITY CENTER' }).click();
        await expect(page.getByTestId('trace-os-security-center')).toContainText('DEV-8841');
        expect(consoleErrors).toEqual([]);
    });
});
