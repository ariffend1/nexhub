import { test, expect } from '@playwright/test';

test.describe('Registration Process', () => {
    test('should allow a new user to register', async ({ page }) => {
        await page.goto('/register');
        
        const timestamp = Date.now();
        const testUser = {
            name: `E2E Test User ${timestamp}`,
            email: `test-${timestamp}@ithub.com`,
            password: 'password123'
        };

        await page.locator('input[name="name"]').fill(testUser.name);
        await page.locator('input[name="email"]').fill(testUser.email);
        await page.locator('input[name="password"]').fill(testUser.password);
        
        await page.locator('button[type="submit"]').click();

        // Should redirect to dashboard or show success message
        await page.waitForURL('**/dashboard');
        await expect(page).toHaveURL(/.*dashboard/);
    });
});
