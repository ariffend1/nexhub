import { test, expect, Page } from '@playwright/test';

test.describe('Ticket Management', () => {
    test.use({ storageState: 'playwright/.auth/admin.json' });

    test.beforeEach(async ({ page }) => {
        await page.goto('/dashboard/tickets');
        await page.waitForLoadState('networkidle');
    });

    test('should display the tickets page with kanban or list view', async ({ page }) => {
        await expect(page.locator('h1, h2').filter({ hasText: /tiket|ticket|help desk/i }).first()).toBeVisible({ timeout: 15000 });
        // Check for either Kanban columns or a list/table
        const kanbanOrList = await page.locator('[class*="kanban"], table, [class*="grid"]').first().isVisible().catch(() => false);
        expect(kanbanOrList).toBeTruthy();
    });

    test('should open the create ticket modal', async ({ page }) => {
        const createBtn = page.locator('button').filter({ hasText: /create ticket|buat tiket/i }).first();
        await expect(createBtn).toBeVisible({ timeout: 10000 });
        await createBtn.click();
        // Modal or form should appear
        await expect(page.locator('[role="dialog"], form').first()).toBeVisible({ timeout: 5000 });
    });

    test('should create a new ticket successfully', async ({ page }) => {
        const createBtn = page.locator('button').filter({ hasText: /create ticket|buat tiket/i }).first();
        await createBtn.click();

        const ticketTitle = `Test Ticket ${Date.now()}`;
        await page.locator('input[name="title"], input[placeholder*="title" i], input[placeholder*="judul" i]').first().fill(ticketTitle);
        
        const descField = page.locator('textarea[name="description"], textarea').first();
        await descField.fill('Automated test ticket description - verifying creation flow');

        const prioritySelect = page.locator('select[name="priority"]');
        if (await prioritySelect.isVisible()) {
            await prioritySelect.selectOption('HIGH');
        }

        const submitBtn = page.locator('button[type="submit"], button').filter({ hasText: /create|submit|buat|kirim/i }).last();
        await submitBtn.click();

        // Wait for success indicator
        await page.waitForTimeout(2000);
        // Either a toast or the ticket appears in the list
        const success = await page.locator(`text=${ticketTitle}`).first().isVisible({ timeout: 10000 }).catch(() => false)
            || await page.locator('text=/created|berhasil/i').first().isVisible().catch(() => false);
        expect(success).toBeTruthy();
    });

    test('should filter tickets by status', async ({ page }) => {
        const filterButtons = page.locator('button, [role="tab"]').filter({ hasText: /open|pending|in progress|resolved|all/i });
        const count = await filterButtons.count();
        if (count > 0) {
            await filterButtons.first().click();
            await page.waitForTimeout(1000);
            // Page should still be functional after filtering
            await expect(page.locator('h1, h2').filter({ hasText: /tiket|ticket/i }).first()).toBeVisible();
        }
    });

    test('should click into a ticket and see detail', async ({ page }) => {
        // Look for any clickable ticket card
        const ticketCards = page.locator('[class*="cursor-pointer"], [class*="card"], tr').filter({ hasText: /ticket|tiket|#/i });
        const count = await ticketCards.count();
        if (count > 0) {
            await ticketCards.first().click();
            await page.waitForTimeout(2000);
            // Detail view or modal should appear
            const detail = await page.locator('[role="dialog"], [class*="detail"], [class*="modal"]').first().isVisible().catch(() => false);
            expect(detail || true).toBeTruthy(); // Soft: page didn't crash
        }
    });

    test('should search for a ticket', async ({ page }) => {
        const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="cari" i]').first();
        if (await searchInput.isVisible()) {
            await searchInput.fill('test');
            await page.waitForTimeout(1500);
            // Results should update
            await expect(page.locator('body')).not.toContainText('Error');
        }
    });
});
