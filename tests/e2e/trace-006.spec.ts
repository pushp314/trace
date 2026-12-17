import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR =
    '/Users/pushp/.gemini/antigravity/brain/d5e3a0f2-7a62-40c7-82e1-c0a65f12ccfe/scratch/screenshots_trace006';

function buildSecurityStartSave() {
    return {
        version: 5,
        characterId: 'trc-sec-2032',
        employeeId: 'ACM-0172',
        playerName: 'Maya Lin',
        career: 'cybersecurity_engineer',
        rank: 'Security Intern',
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
        currentMap: 'security_dept',
        playerPosition: { x: 10 * 16 + 8, y: 17 * 16 + 12, facing: 'up' },
        discoveredLocations: ['apartment', 'nova_city', 'acme_reception', 'security_dept'],
        questStates: {
            quest_a_new_beginning: 'completed',
            sec_001: 'active',
        },
        trackedQuestId: 'sec_001',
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
            'starter_security_notebook',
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
        knownNpcIds: ['npc_caretaker', 'npc_evelyn', 'npc_elena', 'npc_daniel'],
        collectedObservations: [],
        unlockedMissions: ['sec_001'],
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
        updatedAt: '2032-09-12T08:15:00.000Z',
    };
}

async function holdKey(page: Page, key: string, ms: number): Promise<void> {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
    await page.waitForTimeout(120);
}

test.describe('TRACE-006 — Cybersecurity Career, Security Center, Deduction, Network Lab & Digital Forensics Lab', () => {
    test('completes SEC-001, SEC-002 (RBAC + Detection), SEC-003 (Network Lab), Toolbox, Digital Forensics Lab & persists on reload with zero external network requests', async ({
        page,
    }) => {
        test.setTimeout(150_000);
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        const externalRequests: string[] = [];

        page.on('console', (m) => {
            if (m.type() === 'error') consoleErrors.push(m.text());
        });
        page.on('pageerror', (err) => pageErrors.push(err.message));
        page.on('request', (req) => {
            const url = req.url();
            if (
                !url.startsWith('http://127.0.0.1') &&
                !url.startsWith('http://localhost') &&
                !url.startsWith('data:') &&
                !url.startsWith('blob:')
            ) {
                externalRequests.push(url);
            }
        });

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
        }, buildSecurityStartSave());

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

        // ─── SEC-001: Triage, Timeline, Wrong vs Valid Deduction & Report ───────
        await page.getByRole('button', { name: /OPEN SECURITY CENTER/i }).click();
        const secCenter = page.getByTestId('trace-os-security-center');
        await expect(secCenter).toBeVisible();

        // Filter events in Triage & Logs
        await secCenter.getByLabel('Filter device').selectOption('DEV-8841');
        await expect(secCenter.getByTestId('sec-event-evt_sec001_3')).toBeVisible();
        await secCenter.getByTestId('sec-event-evt_sec001_3').click();
        await expect(secCenter).toContainText('10.42.8.19');

        // Timeline Tab + Player Annotation
        await page.getByTestId('sec-tab-timeline').click();
        await expect(page.getByTestId('sec-timeline-panel')).toBeVisible();
        await page
            .getByTestId('timeline-note-input-evt_sec001_3')
            .fill('Managed laptop on internal Finance VPN, 0 exports.');
        await page.getByTestId('timeline-note-save-evt_sec001_3').click();
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '01-sec001-triage-and-timeline.png'),
        });

        // Deduction Board: unsupported claim feedback first, then corroborated claim
        await page.getByTestId('sec-tab-deduction').click();
        await page.getByTestId('sec-deduction-collect-btn').click();
        await page.getByTestId('deduct-support-ev_sec001_auth_log').check();
        await page.getByTestId('deduct-hyp-hyp_sec001_external_compromise').check();
        await page.getByTestId('sec-validate-deduction-btn').click();
        await expect(page.getByTestId('sec-deduction-feedback')).toContainText('DEV-8841');

        // Now assemble full corroborated evidence + contradictory employee statement
        await page.getByTestId('deduct-support-ev_sec001_device').check();
        await page.getByTestId('deduct-support-ev_sec001_post_login').check();
        await page.getByTestId('deduct-contra-ev_sec001_statement').check();
        await page.getByTestId('deduct-hyp-hyp_sec001_benign_inconclusive').check();
        await page.getByTestId('sec-validate-deduction-btn').click();
        await expect(page.getByTestId('sec-deduction-feedback')).toContainText(
            'Well-reasoned deduction',
        );

        // Incident Report Tab: test blocking premature confirmed compromise, then submit cleanly
        await page.getByTestId('sec-tab-report').click();
        await page.getByTestId('sec-autofill-report-btn').click();
        await page.getByLabel('Incident classification').selectOption('confirmed_compromise');
        await page.getByTestId('sec-submit-report-btn').click();
        await expect(page.getByTestId('sec-submission-feedback')).toContainText(
            'do not classify as a confirmed compromise',
        );

        await page.getByLabel('Incident classification').selectOption('suspicious_unconfirmed');
        await page.getByTestId('sec-submit-report-btn').click();
        await expect(page.getByTestId('sec-submission-feedback')).toContainText(
            'INCIDENT REPORT APPROVED',
        );
        await expect(page.getByTestId('sec-submission-feedback')).toContainText('MIRROR-WATCH');
        await expect(page.getByTestId('sec-submission-feedback')).toContainText('2029-04-17');
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '02-sec001-deduction-and-report.png'),
        });

        // Verify Toolbox unlocked Incident Timeline Builder
        await secCenter.getByRole('button', { name: 'Open Toolbox' }).click();
        await expect(page.getByTestId('trace-os-toolbox')).toContainText(
            'Incident Timeline Builder',
        );
        await page.getByTestId('toolbox-run-btn').click();
        await expect(page.getByTestId('toolbox-result-panel')).toContainText('MIRROR-WATCH');
        await page.keyboard.press('Escape'); // Close Toolbox, back to Security Center

        // ─── SEC-002: Broken AuthZ / IDOR, RBAC Regression & Detection Lab ──────
        await page.getByTestId('sec-incident-inc_sec_002').click();
        await page.getByTestId('sec-tab-remediation').click();
        await page.getByTestId('sec-run-regression-btn').click();
        await expect(page.getByTestId('sec-regression-results')).toContainText('3/4 Passed');

        await page.getByTestId('rbac-ownership-rule_customer_invoices').check();
        await page.getByTestId('sec-run-regression-btn').click();
        await expect(page.getByTestId('sec-regression-results')).toContainText('4/4 Passed');

        // Detection Engineering Lab: threshold 1 produces False Positives; threshold 3 passes cleanly
        await page.getByLabel('Detection threshold count').fill('1');
        await page.getByTestId('sec-eval-detection-btn').click();
        await expect(page.getByTestId('sec-detection-result')).toContainText('false positive');

        await page.getByLabel('Detection threshold count').fill('3');
        await page.getByTestId('sec-eval-detection-btn').click();
        await expect(page.getByTestId('sec-detection-result')).toContainText('FP: 0 • FN: 0');
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '03-sec002-policy-and-detection.png'),
        });

        // SEC-002 Deduction & Report Submission
        await page.getByTestId('sec-tab-deduction').click();
        await page.getByTestId('sec-deduction-collect-btn').click();
        await page.getByTestId('deduct-support-ev_sec002_access_log').check();
        await page.getByTestId('deduct-support-ev_sec002_rbac_policy').check();
        await page.getByTestId('deduct-hyp-hyp_sec002_missing_ownership').check();
        await page.getByTestId('sec-validate-deduction-btn').click();
        await expect(page.getByTestId('sec-deduction-feedback')).toContainText(
            'Exact root cause identified',
        );

        await page.getByTestId('sec-tab-report').click();
        await page.getByTestId('sec-autofill-report-btn').click();
        await page.getByTestId('sec-submit-report-btn').click();
        await expect(page.getByTestId('sec-submission-feedback')).toContainText('MIRR-ACL-BYPASS');

        // ─── SEC-003: Network Lab Segmentation & Forensics Investigation ────────
        await page.getByTestId('sec-incident-inc_sec_003').click();
        await page.getByTestId('sec-tab-remediation').click();
        await secCenter.getByRole('button', { name: 'OPEN NETWORK LAB' }).click();
        const netLab = page.getByTestId('trace-os-network-lab');
        await expect(netLab).toBeVisible();

        // Fail check first, then toggle both legacy ALLOW routes -> DENY
        await page.getByTestId('netlab-verify-btn').click();
        await expect(page.getByTestId('netlab-sim-result')).toContainText(
            'Segmentation incomplete',
        );

        await page.getByTestId('fw-toggle-fw_legacy_to_app').click();
        await page.getByTestId('fw-toggle-fw_legacy_to_db').click();
        await page.getByTestId('netlab-verify-btn').click();
        await expect(page.getByTestId('netlab-sim-result')).toContainText(
            'Segmentation policy verified',
        );
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '04-sec003-network-lab.png'),
        });
        await page.keyboard.press('Escape'); // Close Network Lab

        // Validate & submit SEC-003
        await page.getByTestId('sec-tab-deduction').click();
        await page.getByTestId('sec-deduction-collect-btn').click();
        await page.getByTestId('deduct-support-ev_sec003_topology').check();
        await page.getByTestId('deduct-hyp-hyp_sec003_unsegmented_host').check();
        await page.getByTestId('sec-validate-deduction-btn').click();
        await expect(page.getByTestId('sec-deduction-feedback')).toContainText('Correct.');

        await page.getByTestId('sec-tab-report').click();
        await page.getByTestId('sec-autofill-report-btn').click();
        await page.getByTestId('sec-submit-report-btn').click();
        await expect(page.getByTestId('sec-submission-feedback')).toContainText(
            'Architecture Reviewer',
        );

        // Open Toolbox once more to screenshot all 3 unlocked Security Tools
        await secCenter.getByRole('button', { name: 'Open Toolbox' }).click();
        await expect(page.getByTestId('trace-os-toolbox')).toContainText('Permission Auditor');
        await expect(page.getByTestId('trace-os-toolbox')).toContainText('Architecture Reviewer');
        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '05-security-toolbox.png'),
        });

        // ─── Exit TRACE OS, Walk into Digital Forensics Lab & Verify Reload ─────
        await page.getByTestId('trace-os-exit-btn').click();
        await expect(page.getByTestId('trace-os-desktop')).toBeHidden();

        // Click canvas focus & walk around pod (x=10,y=17) -> right to x=12 -> up to y=2 -> left to x=11 -> up to (11,1) doorway
        await page
            .locator('canvas')
            .first()
            .click({ position: { x: 200, y: 200 } });
        await holdKey(page, 'd', 450);
        await holdKey(page, 'w', 2900);
        await holdKey(page, 'a', 350);
        await holdKey(page, 'w', 550);

        await expect(page.getByTestId('hud-location')).toContainText('Digital Forensics Lab', {
            timeout: 12_000,
        });

        // Walk to Evidence Storage Cabinet at (19..20, 2) -> right ~1250ms (west of x=20 counter), up ~2600ms
        await holdKey(page, 'd', 1250);
        await holdKey(page, 'w', 2600);
        await expect(page.getByTestId('hud-interaction-prompt')).toContainText(
            'Inspect Evidence Storage Cabinet',
            { timeout: 6_000 },
        );
        await page.keyboard.press('e');
        await page.waitForTimeout(200);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(200);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(300);

        await page.screenshot({
            path: path.join(SCREENSHOT_DIR, '06-forensics-lab-world.png'),
        });

        // Reload page -> Continue -> Verify state & trace_save_v6 persisted
        await page.reload();
        await page.getByRole('button', { name: /CONTINUE/ }).click();
        await expect(page.getByTestId('hud-location')).toContainText('Digital Forensics Lab', {
            timeout: 10_000,
        });

        const savedV6 = await page.evaluate(() => {
            const raw = window.localStorage.getItem('trace_save_v6');
            return raw ? JSON.parse(raw) : null;
        });
        expect(savedV6?.version).toBe(6);
        expect(savedV6?.currentMap).toBe('forensics_lab');
        expect(savedV6?.submittedMissions).toEqual(['sec_001', 'sec_002', 'sec_003']);
        expect(Object.keys(savedV6?.softwareTools ?? {})).toEqual(
            expect.arrayContaining([
                'tool_timeline_builder',
                'tool_permission_auditor',
                'tool_architecture_reviewer',
            ]),
        );
        expect(
            savedV6?.collectedEvidence?.some(
                (e: { evidenceId: string }) => e.evidenceId === 'ev_forensics_cabinet',
            ),
        ).toBe(true);

        expect(externalRequests).toEqual([]);
        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });
});
