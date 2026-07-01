import { test } from '@playwright/test';
import path from 'path';

test('capture screenshots', async ({ page }) => {
    // Navigate to login page
    await page.goto('/login');
    await page.waitForSelector('input[name="email"]');

    // Fill login form using CSS selectors (Manager credentials from seed.ts)
    await page.locator('input[name="email"]').fill('manager@ithub.com');
    await page.locator('input[name="password"]').fill('123456');

    // Click Sign in
    await page.locator('button[type="submit"]').click();

    // Wait for redirect to dashboard
    await page.waitForURL('**/dashboard', { timeout: 30000 });
    await page.waitForSelector('text=NexHub', { timeout: 15000 });
    await page.waitForTimeout(3000); // Wait for animations to settle

    // Take screenshot of dashboard
    const dashboardPath = path.join('C:/Users/it/.gemini/antigravity/brain/dacfec9e-18dd-444d-b83d-19ef4b233864', 'dashboard_screenshot.png');
    await page.screenshot({ path: dashboardPath, fullPage: true });

    // Navigate to tasks page
    await page.goto('/dashboard/tasks');
    await page.waitForURL('**/dashboard/tasks', { timeout: 15000 });
    await page.waitForTimeout(5000); // Wait for tasks UI to load fully

    // Take screenshot of tasks page
    const tasksPath = path.join('C:/Users/it/.gemini/antigravity/brain/dacfec9e-18dd-444d-b83d-19ef4b233864', 'tasks_screenshot.png');
    await page.screenshot({ path: tasksPath, fullPage: true });
});
