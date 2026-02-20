import { test as setup, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const authFile = path.join(__dirname, '../playwright/.auth/user.json');

setup('authenticate', async ({ page }) => {
    // Ensure auth directory exists
    const authDir = path.dirname(authFile);
    if (!fs.existsSync(authDir)) {
        fs.mkdirSync(authDir, { recursive: true });
    }

    // Navigate to login page
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    // Fill login form using CSS selectors (Manager credentials from seed.ts)
    await page.locator('input[name="email"]').fill('manager@ithub.com');
    await page.locator('input[name="password"]').fill('123456');

    // Click Sign in
    await page.locator('button[type="submit"]').click();

    // Wait for redirect to dashboard (with generous timeout)
    await page.waitForURL('**/dashboard', { timeout: 30000 });

    // Verify dashboard loaded (text contains "Dashboard" in any language)
    await expect(page.locator('h1, h2').filter({ hasText: /dashboard/i }).first()).toBeVisible({ timeout: 10000 });

    // Save authentication state
    await page.context().storageState({ path: authFile });
});
