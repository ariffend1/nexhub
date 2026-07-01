import { test as setup, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const authFile = path.join(__dirname, '../playwright/.auth/user.json');

setup('authenticate', async ({ page }) => {
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));

    // Ensure auth directory exists
    const authDir = path.dirname(authFile);
    if (!fs.existsSync(authDir)) {
        fs.mkdirSync(authDir, { recursive: true });
    }

    // Navigate to login page
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000); // Wait for React hydration
    await page.waitForSelector('input[name="email"]');

    // Fill login form using CSS selectors (Manager credentials from seed.ts)
    await page.locator('input[name="email"]').fill('manager@ithub.com');
    await page.locator('input[name="password"]').fill('123456');

    // Click Sign in
    await page.locator('button[type="submit"]').click();

    // Check if error message appears
    try {
        const errorLocator = page.locator('div:has-text("Invalid email or password"), div:has-text("Something went wrong")').first();
        await errorLocator.waitFor({ state: 'visible', timeout: 5000 });
        const errorText = await errorLocator.textContent();
        console.log('LOGIN ERROR ON PAGE:', errorText);
    } catch (e) {
        console.log('No visible error text found after 5s');
        const cookies = await page.context().cookies();
        console.log('COOKIES AT TIMEOUT:', cookies);
        const html = await page.content();
        console.log('CURRENT PAGE URL:', page.url());
        console.log('PAGE HTML AT TIMEOUT:', html);
    }

    // Wait for redirect to dashboard (with generous timeout)
    await page.waitForURL('**/dashboard', { timeout: 30000 });

    // Verify dashboard loaded (text contains "NexHub", "Center" or "Hub")
    await expect(page.locator('h1, h2').filter({ hasText: /NexHub|Center|Hub/i }).first()).toBeVisible({ timeout: 10000 });

    // Save authentication state
    await page.context().storageState({ path: authFile });
});
