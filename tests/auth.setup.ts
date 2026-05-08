import { test as setup, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const authDir = path.join(__dirname, '../playwright/.auth');

// Ensure auth directory exists
if (!fs.existsSync(authDir)) {
    fs.mkdirSync(authDir, { recursive: true });
}

async function authenticate(page: any, email: string, fileName: string) {
    const authFile = path.join(authDir, fileName);
    
    await page.goto('/login');
    await page.waitForLoadState('networkidle');

    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', '123456');

    await page.click('button[type="submit"]');

    // Wait for redirect to dashboard
    await page.waitForURL('**/dashboard', { timeout: 30000 });

    // Verify dashboard loaded
    await expect(page.locator('h1, h2').filter({ hasText: /Dashboard|Command Center|Analytics Hub/i }).first()).toBeVisible({ timeout: 15000 });

    // Save state
    await page.context().storageState({ path: authFile });
}

setup('authenticate as admin', async ({ page }) => {
    await authenticate(page, 'admin@ithub.com', 'admin.json');
});

setup('authenticate as manager', async ({ page }) => {
    await authenticate(page, 'manager@ithub.com', 'manager.json');
});

setup('authenticate as technician', async ({ page }) => {
    await authenticate(page, 'tech@ithub.com', 'tech.json');
});

// Legacy support for user.json (mapped to admin for default tests)
setup('authenticate as default user', async ({ page }) => {
    await authenticate(page, 'admin@ithub.com', 'user.json');
});
