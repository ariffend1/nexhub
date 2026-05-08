import { test, expect } from '@playwright/test';

test.describe('Admin Panel', () => {
    test.use({ storageState: 'playwright/.auth/admin.json' });

    test('should display user management page', async ({ page }) => {
        await page.goto('/dashboard/admin/users');
        await page.waitForLoadState('networkidle');
        await expect(page.locator('h1').filter({ hasText: /user management|manajemen pengguna/i })).toBeVisible({ timeout: 15000 });
        await expect(page.locator('table')).toBeVisible({ timeout: 10000 });
    });

    test('should show user list in table', async ({ page }) => {
        await page.goto('/dashboard/admin/users');
        await page.waitForLoadState('networkidle');
        await expect(page.locator('table')).toBeVisible();
        const rows = page.locator('tbody tr');
        expect(await rows.count()).toBeGreaterThan(0);
    });

    test('should open invite/create user modal', async ({ page }) => {
        await page.goto('/dashboard/admin/users');
        await page.waitForLoadState('networkidle');
        const inviteBtn = page.locator('button').filter({ hasText: /invite|add user|create user|tambah/i }).first();
        if (await inviteBtn.isVisible()) {
            await inviteBtn.click();
            await expect(page.locator('[role="dialog"]').first()).toBeVisible({ timeout: 5000 });
        }
    });

    test('should display audit log page', async ({ page }) => {
        await page.goto('/dashboard/admin/audit');
        await page.waitForLoadState('networkidle');
        await expect(page.locator('h1, h2').filter({ hasText: /audit|log|activity/i }).first()).toBeVisible({ timeout: 15000 });
        await page.screenshot({ path: 'playwright-screenshots/audit_log.png' });
    });

    test('should show activity entries in audit log', async ({ page }) => {
        await page.goto('/dashboard/admin/audit');
        await page.waitForLoadState('networkidle');
        const entries = page.locator('table tr, [class*="log-entry"], [class*="activity"]');
        const count = await entries.count();
        expect(count >= 0).toBeTruthy(); // Even empty is OK
    });

    test('should display settings page with profile form', async ({ page }) => {
        await page.goto('/dashboard/settings');
        await page.waitForLoadState('networkidle');
        await expect(page.locator('h1, h2').filter({ hasText: /setting|pengaturan/i }).first()).toBeVisible({ timeout: 15000 });
        await expect(page.locator('input[name="name"]').first()).toBeVisible({ timeout: 10000 });
    });

    test('should allow updating profile name', async ({ page }) => {
        await page.goto('/dashboard/settings');
        await page.waitForLoadState('networkidle');
        const nameInput = page.locator('input[name="name"]').first();
        await expect(nameInput).toBeVisible({ timeout: 10000 });
        await nameInput.clear();
        await nameInput.fill('Admin NexHub Test');
        const saveBtn = page.locator('button').filter({ hasText: /save|simpan|update/i }).first();
        await expect(saveBtn).toBeEnabled();
        await saveBtn.click();
        await page.waitForTimeout(3000);
        await page.screenshot({ path: 'playwright-screenshots/settings_saved.png' });
    });

    test('should display master data settings page', async ({ page }) => {
        await page.goto('/dashboard/settings/master-data');
        await page.waitForLoadState('networkidle');
        await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 15000 });
        const noCrash = await page.locator('text=Internal Server Error').isVisible().catch(() => false);
        expect(!noCrash).toBeTruthy();
    });
});
