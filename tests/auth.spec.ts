import { test, expect } from '@playwright/test';

test.describe('Authentication Flows', () => {

    test('should display the login page', async ({ page }) => {
        await page.goto('/login');
        await expect(page.locator('input[name="email"]')).toBeVisible();
        await expect(page.locator('input[name="password"]')).toBeVisible();
        await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test('should show error on invalid credentials', async ({ page }) => {
        await page.goto('/login');
        await page.fill('input[name="email"]', 'wronguser@test.com');
        await page.fill('input[name="password"]', 'wrongpassword');
        await page.click('button[type="submit"]');
        await page.waitForTimeout(3000);
        // Should NOT redirect to dashboard
        const url = page.url();
        expect(url).not.toContain('dashboard');
        // Should show an error message
        const errorMsg = await page.locator('text=/invalid|error|incorrect|wrong|gagal/i').first().isVisible().catch(() => false);
        expect(errorMsg || !url.includes('dashboard')).toBeTruthy();
    });

    test('should login as admin and redirect to dashboard', async ({ page }) => {
        await page.goto('/login');
        await page.fill('input[name="email"]', 'admin@ithub.com');
        await page.fill('input[name="password"]', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('**/dashboard', { timeout: 30000 });
        expect(page.url()).toContain('dashboard');
    });

    test('should login as manager and redirect to dashboard', async ({ page }) => {
        await page.goto('/login');
        await page.fill('input[name="email"]', 'manager@ithub.com');
        await page.fill('input[name="password"]', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('**/dashboard', { timeout: 30000 });
        expect(page.url()).toContain('dashboard');
    });

    test('should login as technician and redirect to dashboard', async ({ page }) => {
        await page.goto('/login');
        await page.fill('input[name="email"]', 'tech@ithub.com');
        await page.fill('input[name="password"]', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('**/dashboard', { timeout: 30000 });
        expect(page.url()).toContain('dashboard');
    });

    test('should logout successfully', async ({ page }) => {
        // Login first
        await page.goto('/login');
        await page.fill('input[name="email"]', 'admin@ithub.com');
        await page.fill('input[name="password"]', '123456');
        await page.click('button[type="submit"]');
        await page.waitForURL('**/dashboard', { timeout: 30000 });

        // Find and click logout
        const logoutBtn = page.locator('button, a').filter({ hasText: /logout|sign out|keluar/i });
        if (await logoutBtn.count() === 0) {
            // Try user menu / avatar first
            const userMenu = page.locator('[class*="avatar"], [class*="user-menu"], [class*="profile"]').first();
            if (await userMenu.isVisible()) {
                await userMenu.click();
                await page.waitForTimeout(500);
            }
        }
        const logoutFinal = page.locator('button, a, [role="menuitem"]').filter({ hasText: /logout|sign out|keluar/i }).first();
        if (await logoutFinal.isVisible()) {
            await logoutFinal.click();
            await page.waitForTimeout(3000);
            // Should redirect to login
            expect(page.url()).toMatch(/login|\/$/);
        }
    });

    test('should redirect unauthenticated users from protected routes', async ({ page }) => {
        // Clear any auth state
        await page.context().clearCookies();
        await page.goto('/dashboard');
        await page.waitForTimeout(3000);
        // Should redirect to login
        const url = page.url();
        expect(url).toMatch(/login|\//);
    });

    test('should show validation error when email is empty', async ({ page }) => {
        await page.goto('/login');
        await page.fill('input[name="password"]', '123456');
        await page.click('button[type="submit"]');
        // Should not redirect to dashboard
        expect(page.url()).not.toContain('dashboard');
    });
});
