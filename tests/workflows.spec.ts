import { test, expect } from '@playwright/test';

test.describe('Business Workflow: Ticket Lifecycle', () => {
    // We use the Admin account to represent the flow for simplicity, 
    // but in a real scenario we could switch contexts.
    test.use({ storageState: 'playwright/.auth/admin.json' });

    test('should complete a full ticket flow: creation to closing', async ({ page }) => {
        // 1. Create Ticket
        await page.goto('/dashboard/tickets');
        await page.click('button:has-text("Create Ticket")');
        
        const ticketTitle = `Auto-Test Ticket ${Date.now()}`;
        await page.fill('input[name="title"]', ticketTitle);
        await page.fill('textarea[name="description"]', 'Ini adalah tiket otomatis untuk pengujian alur kerja end-to-end.');
        await page.selectOption('select[name="priority"]', 'HIGH');
        
        await page.click('button[type="submit"]:has-text("Create Ticket")');
        await expect(page.locator('text=Ticket created')).toBeVisible();

        // 2. Verify in Kanban (Open Column)
        await expect(page.locator('h3:has-text("Open") + div').locator(`text=${ticketTitle}`)).toBeVisible();

        // 3. Update Status to In Progress (Simulate Technician)
        await page.click(`text=${ticketTitle}`);
        await page.selectOption('select[name="status"]', 'IN_PROGRESS');
        await page.click('button:has-text("Comment")'); // Just to shift focus or close if any auto-save
        await page.reload(); // Ensure state is synced
        
        // 4. Verify in In Progress Column
        await expect(page.locator('h3:has-text("In Progress") + div').locator(`text=${ticketTitle}`)).toBeVisible();

        // 5. Resolve Ticket
        await page.click(`text=${ticketTitle}`);
        await page.selectOption('select[name="status"]', 'RESOLVED');
        await page.reload();

        // 6. Verify in Completed Column
        await expect(page.locator('h3:has-text("Completed") + div').locator(`text=${ticketTitle}`)).toBeVisible();
    });
});

test.describe('Business Workflow: Stock Request Flow', () => {
    test.use({ storageState: 'playwright/.auth/admin.json' });

    test('should complete a stock request flow: request to receipt', async ({ page }) => {
        await page.goto('/dashboard/stock-requests');
        
        // 1. Create Request
        await page.click('button:has-text("Permintaan Baru")');
        const itemName = `Keyboard Mechanical ${Date.now()}`;
        await page.fill('input[name="itemName"]', itemName);
        await page.fill('input[name="quantity"]', '5');
        await page.fill('textarea[name="reason"]', 'Stok menipis untuk penggantian user baru.');
        await page.selectOption('select[name="urgency"]', 'HIGH');
        
        await page.click('button:has-text("Kirim Permintaan")');
        
        // 2. Verify Pending Status
        await expect(page.locator('div.bg-white').filter({ hasText: itemName }).locator('text=Pending')).toBeVisible();

        // 3. Approve Request (As Manager/Admin)
        await page.locator('div.bg-white').filter({ hasText: itemName }).locator('button:has-text("Setujui")').click();
        
        // Playwright alert handling might be needed if window.confirm is used
        // But usually it auto-accepts or we can handle it:
        // page.on('dialog', dialog => dialog.accept());

        // 4. Verify Approved Status
        await expect(page.locator('div.bg-white').filter({ hasText: itemName }).locator('text=Disetujui')).toBeVisible();

        // 5. Mark as Received
        await page.locator('div.bg-white').filter({ hasText: itemName }).locator('button:has-text("Tandai Diterima")').click();
        
        // 6. Final verification
        await expect(page.locator('div.bg-white').filter({ hasText: itemName }).locator('text=Diterima')).toBeVisible();
    });
});
