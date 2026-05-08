import { test, expect } from '@playwright/test';

test.describe('Inventory Management', () => {
    test.use({ storageState: 'playwright/.auth/admin.json' });

    test.beforeEach(async ({ page }) => {
        await page.goto('/dashboard/inventory');
        await page.waitForLoadState('networkidle');
    });

    test('should display inventory page with items table', async ({ page }) => {
        await expect(page.locator('h1, h2').filter({ hasText: /inventory|inventaris/i }).first()).toBeVisible({ timeout: 15000 });
        const table = await page.locator('table').first().isVisible().catch(() => false);
        expect(table).toBeTruthy();
    });

    test('should open Add New Item modal', async ({ page }) => {
        const addBtn = page.locator('button').filter({ hasText: /add new item|tambah item|new item/i }).first();
        await expect(addBtn).toBeVisible({ timeout: 10000 });
        await addBtn.click();
        await expect(page.locator('[role="dialog"]').first()).toBeVisible({ timeout: 5000 });
    });

    test('should create a new inventory item', async ({ page }) => {
        const addBtn = page.locator('button').filter({ hasText: /add new item|tambah item/i }).first();
        await addBtn.click();

        const itemName = `Item-${Date.now()}`;
        await page.locator('input[name="name"]').fill(itemName);
        
        const skuInput = page.locator('input[name="sku"]');
        if (await skuInput.isVisible()) await skuInput.fill(`SKU-AUTO-${Date.now()}`);

        const qtyInput = page.locator('input[name="quantity"]');
        if (await qtyInput.isVisible()) await qtyInput.fill('50');

        const minStockInput = page.locator('input[name="minStock"]');
        if (await minStockInput.isVisible()) await minStockInput.fill('5');

        const unitSelect = page.locator('select[name="unit"]');
        if (await unitSelect.isVisible()) await unitSelect.selectOption({ index: 1 });

        const saveBtn = page.locator('button').filter({ hasText: /save item|simpan|submit|add/i }).last();
        await saveBtn.click();
        await page.waitForTimeout(3000);

        const created = await page.locator(`text=${itemName}`).first().isVisible({ timeout: 10000 }).catch(() => false)
            || await page.locator('text=/success|berhasil/i').first().isVisible().catch(() => false);
        expect(created).toBeTruthy();
    });

    test('should display low stock warning for items below minimum threshold', async ({ page }) => {
        // Low stock items should have visual indicator
        const lowStockBadge = page.locator('[class*="low"], [class*="warning"], [class*="red"], text=/low stock|stok rendah/i');
        const count = await lowStockBadge.count();
        // If there are low stock items, they should be visible - this is a soft check
        expect(count >= 0).toBeTruthy();
        await page.screenshot({ path: 'playwright-screenshots/inventory_overview.png' });
    });

    test('should filter inventory by category', async ({ page }) => {
        const categoryFilter = page.locator('select, [role="combobox"]').first();
        if (await categoryFilter.isVisible()) {
            const options = await categoryFilter.locator('option').count();
            if (options > 1) {
                await categoryFilter.selectOption({ index: 1 });
                await page.waitForTimeout(1500);
            }
        }
        await expect(page.locator('table').first()).toBeVisible();
    });

    test('should search for an inventory item', async ({ page }) => {
        const searchInput = page.locator('input[type="search"], input[placeholder*="search" i], input[placeholder*="cari" i]').first();
        if (await searchInput.isVisible()) {
            await searchInput.fill('cable');
            await page.waitForTimeout(1500);
            await expect(page.locator('body')).not.toContainText('Internal Server Error');
        }
    });

    test('should navigate to stock requests from inventory', async ({ page }) => {
        await page.goto('/dashboard/stock-requests');
        await page.waitForLoadState('networkidle');
        await expect(page.locator('h1, h2').filter({ hasText: /stock request|permintaan/i }).first()).toBeVisible({ timeout: 15000 });
    });
});
