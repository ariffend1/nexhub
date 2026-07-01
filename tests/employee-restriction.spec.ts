import { test, expect } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();
const employeeEmail = 'employee-test@ithub.com';

test.describe('Employee Access Restrictions', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeAll(async () => {
        // Ensure test employee user exists in the database
        const password = await hash('123456', 10);
        await prisma.user.upsert({
            where: { email: employeeEmail },
            update: {
                role: 'EMPLOYEE',
                isApproved: true,
                isBlocked: false,
            },
            create: {
                email: employeeEmail,
                name: 'Test Employee',
                password,
                role: 'EMPLOYEE',
                isApproved: true,
                isBlocked: false,
            }
        });
    });

    test('should restrict employee from accessing Admin Users page', async ({ page }) => {
        page.on('console', msg => console.log('EMPLOYEE BROWSER CONSOLE:', msg.text()));
        page.on('pageerror', err => console.log('EMPLOYEE BROWSER ERROR:', err.message));

        // Log in as Employee
        await page.goto('/login');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000); // Wait for React hydration
        await page.locator('input[name="email"]').fill(employeeEmail);
        await page.locator('input[name="password"]').fill('123456');
        await page.locator('button[type="submit"]').click();

        // Wait for redirect to dashboard
        try {
            await page.waitForURL('**/dashboard', { timeout: 15000 });
        } catch (e) {
            console.log('EMPLOYEE LOGIN TIMEOUT');
            const cookies = await page.context().cookies();
            console.log('EMPLOYEE COOKIES:', cookies);
            const html = await page.content();
            console.log('EMPLOYEE PAGE HTML:', html);
            throw e;
        }

        // Try to access admin users page directly
        await page.goto('/dashboard/admin/users');
        await page.waitForLoadState('load');

        // Middleware should block or redirect back to signin/dashboard
        const currentUrl = page.url();
        expect(currentUrl).not.toContain('/dashboard/admin/users');
    });

    test('should not show Admin/Report links in sidebar for Employee', async ({ page }) => {
        // Log in as Employee
        await page.goto('/login');
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2000); // Wait for React hydration
        await page.locator('input[name="email"]').fill(employeeEmail);
        await page.locator('input[name="password"]').fill('123456');
        await page.locator('button[type="submit"]').click();

        // Wait for redirect to dashboard
        await page.waitForURL('**/dashboard', { timeout: 30000 });

        // Ensure sidebar links for reports and admin users are not visible
        const usersLink = page.locator('a[href="/dashboard/admin/users"]');
        const reportsLink = page.locator('a[href="/dashboard/reports"]');

        await expect(usersLink).not.toBeVisible();
        await expect(reportsLink).not.toBeVisible();
    });
});
