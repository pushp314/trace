import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = path.join(process.cwd(), 'test-results', 'screenshots', 'trace-011');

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

test.describe('TRACE-011 — Public Beta Landing, Onboarding, Feedback Loop, Privacy & Fail-Closed Admin', () => {
    const runTag = `beta_e2e_${Date.now()}`;
    const createdFeedbackIds: string[] = [];
    let nonAdminUserId = '';
    let nonAdminToken = '';

    test.beforeAll(async () => {
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
        const user = await prisma.user.create({
            data: {
                name: 'Beta Guest Player',
                email: `${runTag}_player@trace.local`,
            },
        });
        nonAdminUserId = user.id;
        nonAdminToken = crypto.randomBytes(32).toString('hex');
        await prisma.session.create({
            data: {
                sessionToken: nonAdminToken,
                userId: nonAdminUserId,
                expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
            },
        });
    });

    test.afterAll(async () => {
        if (createdFeedbackIds.length > 0) {
            await prisma.feedbackSubmission.deleteMany({
                where: { id: { in: createdFeedbackIds } },
            });
        }
        await prisma.mvpMetricEvent.deleteMany({
            where: { createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
        });
        if (nonAdminUserId) {
            await prisma.session.deleteMany({ where: { userId: nonAdminUserId } });
            await prisma.user.deleteMany({ where: { id: nonAdminUserId } });
        }
        await prisma.$disconnect();
    });

    test('verifies public landing showcase, Public Simulation mode, onboarding help, guest feedback persistence, privacy page, and fail-closed admin protection', async ({
        page,
    }) => {
        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        page.on('console', (msg) => {
            if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        page.on('pageerror', (err) => pageErrors.push(String(err)));

        // 1. Verify production health & PUBLIC_SIMULATION AI operating mode
        const healthRes = await page.request.get('/api/health');
        expect(healthRes.status()).toBe(200);
        const healthJson = (await healthRes.json()) as { version: string; status: string };
        expect(healthJson.status).toBe('ready');
        expect(healthJson.version).toBe('1.0.0-beta.1');

        const aiStatusRes = await page.request.get('/api/living-world/status');
        expect(aiStatusRes.status()).toBe(200);
        const aiStatusJson = (await aiStatusRes.json()) as { aiMode: string };
        expect(aiStatusJson.aiMode).toBe('PUBLIC_SIMULATION');

        // 2. Public Landing Page & Showcase screenshots
        await page.setViewportSize({ width: 1280, height: 720 });
        await page.goto('/');
        await expect(page.getByTestId('menu-beta-badge')).toBeVisible();
        await expect(page.getByText('TRACE v1.0.0-beta.1').first()).toBeVisible();
        await expect(page.getByRole('button', { name: 'NEW GAME' })).toBeVisible();
        await page.waitForTimeout(350);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-landing-hero.png') });

        // Scroll to showcase & verify career previews and all 6 screenshots load cleanly
        const showcase = page.getByTestId('public-landing-showcase');
        await showcase.scrollIntoViewIfNeeded();
        await expect(showcase).toContainText('CHOOSE YOUR ACME LABS DIVISION');
        await expect(showcase).toContainText('Python Engineer');
        await expect(showcase).toContainText('Cybersecurity Engineer');

        const careerSprites = showcase.locator('img.pixelated');
        expect(await careerSprites.count()).toBe(2);

        const showcaseImages = showcase.locator('figure img');
        expect(await showcaseImages.count()).toBe(6);
        for (let i = 0; i < 6; i++) {
            const img = showcaseImages.nth(i);
            await img.scrollIntoViewIfNeeded();
            await expect(img).toBeVisible();
        }
        await showcase.scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-landing-showcase.png') });

        // 3. Help onboarding modal from menu
        await page.getByRole('button', { name: 'How to Play' }).click();
        const helpModal = page.getByTestId('help-onboarding-modal');
        await expect(helpModal).toBeVisible();
        await expect(helpModal).toContainText('Movement & Interaction');
        await expect(helpModal).toContainText('Using TRACE OS Workstations');
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-help-onboarding.png') });
        await page.getByRole('button', { name: 'Got It — Resume Game' }).click();
        await expect(helpModal).toHaveCount(0);

        // 4. Guest New Game + In-game Help & Feedback CTA submission
        await page.getByRole('button', { name: 'NEW GAME' }).click();
        await page.getByRole('button', { name: /BEGIN DAY 1/i }).click();
        await expect(page.getByTestId('hud-help-btn')).toBeVisible({ timeout: 15_000 });
        await expect(page.getByTestId('hud-feedback-btn')).toBeVisible();

        // Advance past opening Apartment 4B wake-up note so dialogue doesn't block HUD overlays
        const nextDialogueBtn = page.getByRole('button', { name: /SKIP|NEXT \[E\]|CLOSE \[E\]/i });
        await expect(nextDialogueBtn).toBeVisible({ timeout: 10_000 });
        for (let step = 0; step < 6; step++) {
            if (!(await nextDialogueBtn.isVisible().catch(() => false))) break;
            await nextDialogueBtn.click();
            await page.waitForTimeout(250);
        }
        await expect(nextDialogueBtn).toHaveCount(0);

        // Open Feedback modal and submit beta report
        await page.getByTestId('hud-feedback-btn').click();
        const fbModal = page.getByTestId('feedback-modal');
        await expect(fbModal).toBeVisible();
        await page.getByTestId('feedback-rating-4').click();
        await page.getByTestId('feedback-category').selectOption('Gameplay');
        const uniqueFeedbackMsg = `Playwright beta check ${runTag}: apartment onboarding and E prompt are crisp.`;
        await page.getByTestId('feedback-message').fill(uniqueFeedbackMsg);
        await page.getByTestId('feedback-diagnostics-checkbox').check();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-feedback-modal.png') });

        await page.getByTestId('feedback-submit-btn').click();
        await expect(page.getByTestId('feedback-success')).toBeVisible();

        const stored = await prisma.feedbackSubmission.findFirst({
            where: { message: uniqueFeedbackMsg },
        });
        expect(stored).not.toBeNull();
        if (stored) {
            createdFeedbackIds.push(stored.id);
            expect(stored.consentDiagnostics).toBe(true);
            expect(stored.appVersion).toBe('1.0.0-beta.1');
            expect(stored.isGuest).toBe(true);
        }
        await page.getByRole('button', { name: 'Return to TRACE' }).click();
        await expect(fbModal).toHaveCount(0);

        // 5. Privacy Disclosure Page
        await page.goto('/privacy');
        await expect(page.getByRole('heading', { name: 'Privacy & Data Notice' })).toBeVisible();
        await expect(page.getByText('Play Without an Account')).toBeVisible();
        await expect(page.getByText('Public Simulation Mode')).toBeVisible();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-privacy-page.png') });

        // 6. Fail-closed admin protection (unauthenticated 401 + non-admin 403)
        const unauthAdminGet = await page.request.get('/api/admin/feedback');
        expect(unauthAdminGet.status()).toBe(401);

        await page.context().addCookies([
            {
                name: 'authjs.session-token',
                value: nonAdminToken,
                domain: '127.0.0.1',
                path: '/',
            },
        ]);
        const nonAdminGet = await page.request.get('/api/admin/feedback');
        expect(nonAdminGet.status()).toBe(403);

        await page.goto('/admin/feedback');
        await expect(page.getByText('Maintainer Access Required')).toBeVisible();

        // Record basic navigation performance check
        await page.goto('/');
        const navTiming = await page.evaluate(() => {
            const entry = performance.getEntriesByType('navigation')[0] as
                PerformanceNavigationTiming | undefined;
            return entry
                ? {
                      domContentLoadedMs: Math.round(entry.domContentLoadedEventEnd),
                      loadMs: Math.round(entry.loadEventEnd),
                  }
                : null;
        });
        expect(navTiming).not.toBeNull();
        expect(navTiming!.loadMs).toBeLessThan(15_000);

        expect(consoleErrors).toEqual([]);
        expect(pageErrors).toEqual([]);
    });
});
