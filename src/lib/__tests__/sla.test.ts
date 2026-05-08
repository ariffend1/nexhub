import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getSlaStatus, getSlaPercentage, addBusinessHours } from '../sla';

describe('sla logic', () => {
    describe('getSlaStatus', () => {
        it('should return N/A if no deadline', () => {
            expect(getSlaStatus(null, 'OPEN')).toBe('N/A');
        });

        it('should return N/A if ticket is closed/resolved', () => {
            const deadline = new Date(Date.now() + 10000);
            expect(getSlaStatus(deadline, 'CLOSED')).toBe('N/A');
            expect(getSlaStatus(deadline, 'RESOLVED')).toBe('N/A');
        });

        it('should return BREACH if deadline passed', () => {
            const past = new Date(Date.now() - 1000);
            expect(getSlaStatus(past, 'OPEN')).toBe('BREACH');
        });

        it('should return WARNING if < 2 hours left', () => {
            const soon = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour
            expect(getSlaStatus(soon, 'OPEN')).toBe('WARNING');
        });

        it('should return ON_TRACK if plenty of time left', () => {
            const far = new Date(Date.now() + 10 * 60 * 60 * 1000); // 10 hours
            expect(getSlaStatus(far, 'OPEN')).toBe('ON_TRACK');
        });
    });

    describe('getSlaPercentage', () => {
        it('should return 0 if no deadline', () => {
            expect(getSlaPercentage(new Date(), null)).toBe(0);
        });

        it('should return 100 if total time is 0 or negative', () => {
            const start = new Date();
            expect(getSlaPercentage(start, start)).toBe(100);
        });

        it('should calculate correct percentage', () => {
            const start = new Date(Date.now() - 50 * 60 * 1000); // 50 mins ago
            const deadline = new Date(Date.now() + 50 * 60 * 1000); // 50 mins from now
            // Total 100 mins, 50 mins elapsed = 50%
            expect(getSlaPercentage(start, deadline)).toBe(50);
        });
    });

    describe('addBusinessHours', () => {
        const config = {
            slaHigh: 2,
            slaMedium: 4,
            slaLow: 24,
            slaMode: 'WORK_HOURS' as const,
            workHoursStart: 9,
            workHoursEnd: 17,
            workDays: [1, 2, 3, 4, 5] // Mon-Fri
        };

        it('should add hours within the same work day', () => {
            const start = new Date('2024-03-20T10:00:00'); // Wednesday
            const result = addBusinessHours(start, 2, config);
            expect(result.getHours()).toBe(12);
            expect(result.getDate()).toBe(20);
        });

        it('should roll over to next day if exceeding work hours', () => {
            const start = new Date('2024-03-20T16:00:00'); // Wed, 4 PM
            const result = addBusinessHours(start, 2, config);
            // 4 PM + 2 hours = 10 AM next day (9 AM start + 1 leftover hour)
            expect(result.getHours()).toBe(10);
            expect(result.getDate()).toBe(21);
        });

        it('should skip weekends', () => {
            const start = new Date('2024-03-22T16:00:00'); // Friday, 4 PM
            const result = addBusinessHours(start, 2, config);
            // Friday 4 PM + 2 hours = Monday 10 AM
            expect(result.getDay()).toBe(1); // Monday
            expect(result.getHours()).toBe(10);
            expect(result.getDate()).toBe(25);
        });
    });
});
