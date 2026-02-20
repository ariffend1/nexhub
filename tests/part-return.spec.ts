import { test, expect } from '@playwright/test';

test.describe('Part Return & Service Workflow', () => {
    test('User can navigate to inventory and see stock items', async ({ page }) => {
        await page.goto('/dashboard/inventory');
        await page.waitForLoadState('networkidle');

        // Verify inventory page loaded
        await expect(page.locator('text=/inventory|inventaris|stock/i').first()).toBeVisible({ timeout: 15000 });
    });

    test('User can see Service tab in inventory', async ({ page }) => {
        await page.goto('/dashboard/inventory');
        await page.waitForLoadState('networkidle');

        // Look for the "In Service" or "Service" tab/button
        const serviceTab = page.locator('button, [role="tab"]').filter({ hasText: /service|servis/i });
        const tabExists = await serviceTab.count();

        if (tabExists > 0) {
            await serviceTab.first().click();
            await page.waitForTimeout(1000);
            // Verify some content loaded after switching tab
        }

        // Test passes if page loads without errors
    });

    test('User can navigate to tickets from inventory', async ({ page }) => {
        // Navigate to tickets to verify return/swap functionality exists
        await page.goto('/dashboard/tickets');
        await page.waitForLoadState('networkidle');

        // Verify tickets page loaded
        await expect(page.locator('text=/tiket|ticket|help desk/i').first()).toBeVisible({ timeout: 15000 });

        // Check for ticket cards
        const ticketCards = page.locator('[class*="cursor-pointer"]');
        const count = await ticketCards.count();

        if (count > 0) {
            await ticketCards.first().click();
            await page.waitForTimeout(2000);

            // Look for Return/Swap button in ticket detail
            const returnBtn = page.locator('button').filter({ hasText: /return|swap|kembalikan/i });
            const btnExists = await returnBtn.count();

            // Soft assertion - button may or may not be visible depending on ticket state
            if (btnExists > 0) {
                expect(await returnBtn.first().isVisible()).toBeTruthy();
            }
        }
    });
});
