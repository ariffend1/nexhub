import { test, expect } from '@playwright/test';

test.describe('Navigation and Menu Coverage', () => {
    test.use({ storageState: 'playwright/.auth/user.json' });

    const menuPaths = [
        '/dashboard',
        '/dashboard/analytics',
        '/dashboard/reports',
        '/dashboard/admin/users',
        '/dashboard/admin/audit',
        '/dashboard/calendar',
        '/dashboard/tickets',
        '/dashboard/tasks',
        '/dashboard/chat',
        '/dashboard/assets',
        '/dashboard/assets/scan',
        '/dashboard/equipment-checkout',
        '/dashboard/maintenance',
        '/dashboard/directory',
        '/dashboard/inventory',
        '/dashboard/stock-requests',
        '/dashboard/replacement-requests',
        '/dashboard/purchase-requests',
        '/dashboard/goods-receipt',
        '/dashboard/kb',
        '/dashboard/settings/master-data',
        '/dashboard/settings'
    ];

    for (const path of menuPaths) {
        test(`should navigate to ${path} and render without error`, async ({ page }) => {
            const response = await page.goto(path);
            expect(response?.status()).toBeLessThan(400);
            // Verify if common dashboard layout elements are visible (Sidebar specifically)
            await expect(page.locator('nav.flex-1')).toBeVisible();
        });
    }
});
