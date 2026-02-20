import { test, expect } from '@playwright/test';

test.describe('Critical Flows', () => {

    test('should navigate to dashboard', async ({ page }) => {
        await page.goto('/dashboard');
        await expect(page).toHaveTitle(/NexHub/);
        // Dashboard title is in Indonesian: "Dashboard Manajer" or "Dashboard Teknisi"
        await expect(page.locator('h1, h2').filter({ hasText: /dashboard/i }).first()).toBeVisible();
    });

    test('should navigate to tickets page', async ({ page }) => {
        await page.goto('/dashboard/tickets');
        await page.waitForLoadState('networkidle');
        // Verify the page loaded - look for common ticket page elements
        await expect(page.locator('text=/tiket|ticket|help desk/i').first()).toBeVisible({ timeout: 15000 });
    });

    test('should navigate to inventory page', async ({ page }) => {
        await page.goto('/dashboard/inventory');
        await page.waitForLoadState('networkidle');
        // Verify inventory page loaded
        await expect(page.locator('text=/inventory|inventaris|stock/i').first()).toBeVisible({ timeout: 15000 });
    });
});
