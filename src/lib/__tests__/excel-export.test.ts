import { describe, it, expect } from 'vitest';
import { formatDateForExport, ExportConfigs } from '../excel-export';

describe('excel-export utils', () => {
    describe('formatDateForExport', () => {
        it('should return empty string for null/undefined input', () => {
            expect(formatDateForExport(null)).toBe('');
            expect(formatDateForExport(undefined)).toBe('');
            expect(formatDateForExport('')).toBe('');
        });

        it('should format valid date strings correctly in ID locale', () => {
            const dateStr = '2024-03-20T10:30:00Z';
            const formatted = formatDateForExport(dateStr);
            // Format ID-ID: DD/MM/YYYY, HH.mm (or similar depending on environment)
            expect(formatted).toContain('2024');
            expect(formatted).toContain('03');
            expect(formatted).toContain('20');
        });
    });

    describe('ExportConfigs', () => {
        it('should have correct configuration for tickets', () => {
            const config = ExportConfigs.tickets;
            expect(config.filename).toBe('tickets_export');
            expect(config.sheetName).toBe('Tickets');
            expect(config.columns.length).toBeGreaterThan(0);
            expect(config.columns[0]).toHaveProperty('header');
            expect(config.columns[0]).toHaveProperty('key');
        });

        it('should have correct configuration for assets', () => {
            const config = ExportConfigs.assets;
            expect(config.filename).toBe('assets_export');
            expect(config.columns.find(c => c.key === 'serialNumber')).toBeDefined();
        });
    });
});
