import { describe, it, expect, vi, beforeEach } from 'vitest';
import { findBestTechnician } from '../autoAssign';
import { prisma } from '../prisma';

// Mock the prisma client
vi.mock('../prisma', () => ({
    prisma: {
        systemSettings: {
            findMany: vi.fn(),
        },
        user: {
            findMany: vi.fn(),
        },
        ticket: {
            count: vi.fn(),
        }
    }
}));

describe('autoAssign logic', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('findBestTechnician', () => {
        it('should return null if auto-assign is disabled', async () => {
            vi.mocked(prisma.systemSettings.findMany).mockResolvedValue([
                { key: 'ENABLE_AUTO_ASSIGN', value: 'false' }
            ] as any);

            const result = await findBestTechnician();
            expect(result).toBeNull();
        });

        it('should return the technician with the least workload', async () => {
            // Enable auto assign
            vi.mocked(prisma.systemSettings.findMany).mockResolvedValue([
                { key: 'ENABLE_AUTO_ASSIGN', value: 'true' },
                { key: 'AUTO_ASSIGN_MAX_LOAD', value: '10' }
            ] as any);

            // Mock technicians
            vi.mocked(prisma.user.findMany).mockResolvedValue([
                { id: 'tech-1', name: 'Busy Tech', email: 'tech1@test.com' },
                { id: 'tech-2', name: 'Free Tech', email: 'tech2@test.com' }
            ] as any);

            // Mock workloads: tech-1 has 5 tickets, tech-2 has 2 tickets
            vi.mocked(prisma.ticket.count)
                .mockResolvedValueOnce(5) // tech-1 open
                .mockResolvedValueOnce(0) // tech-1 high priority
                .mockResolvedValueOnce(2) // tech-2 open
                .mockResolvedValueOnce(0); // tech-2 high priority

            const result = await findBestTechnician();
            // result should be 'tech-2' because workloads are sorted by openTickets (2 vs 5)
            // and findBestTechnician takes the first one under maxLoad (10)
            expect(result).toBe('tech-2');
        });

        it('should return null if all technicians are over max load', async () => {
            vi.mocked(prisma.systemSettings.findMany).mockResolvedValue([
                { key: 'ENABLE_AUTO_ASSIGN', value: 'true' },
                { key: 'AUTO_ASSIGN_MAX_LOAD', value: '3' }
            ] as any);

            vi.mocked(prisma.user.findMany).mockResolvedValue([
                { id: 'busy-guy', name: 'Busy', email: 'busy@test.com' }
            ] as any);

            vi.mocked(prisma.ticket.count).mockResolvedValue(5); // already 5 tickets

            const result = await findBestTechnician();
            expect(result).toBeNull();
        });
    });
});
