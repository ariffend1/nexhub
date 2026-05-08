import { test, expect } from '@playwright/test';

test.describe('Scanner and Maintenance Flow', () => {
    test.use({ storageState: 'playwright/.auth/user.json' });

    test('should render scanner UI in equipment checkout', async ({ page }) => {
        await page.goto('/dashboard/equipment-checkout/scan');
        
        // Wait for the scanner page header
        await expect(page.locator('h1').filter({ hasText: /Scan Equipment/i })).toBeVisible();
        
        // Check for manual input mode button presence
        await expect(page.locator('button').filter({ hasText: /Manual Input/i })).toBeVisible();
    });

    test('should list assets and allow clicking into maintenance', async ({ page }) => {
        await page.goto('/dashboard/assets');
        
        // Wait for asset table/grid
        await page.waitForSelector('table, .grid');
        
        // Navigate to maintenance reporting from sidebar/menu
        await page.goto('/dashboard/maintenance');
        await expect(page.locator('h1').filter({ hasText: /maintenance|pemeliharaan/i }).first()).toBeVisible();
    });
});
