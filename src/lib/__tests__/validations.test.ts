import { describe, it, expect } from 'vitest';
import { UserCreateSchema, validateInput, TicketCreateSchema } from '../validations';

describe('validations', () => {
    describe('validateInput', () => {
        it('should return success and data for valid input', () => {
            const data = {
                name: 'Test User',
                email: 'test@example.com',
                password: 'password123'
            };
            const result = validateInput(UserCreateSchema, data);
            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.email).toBe('test@example.com');
            }
        });

        it('should return error messages for invalid input', () => {
            const data = {
                name: 'a', // too short
                email: 'invalid-email',
                password: 'short' // too short
            };
            const result = validateInput(UserCreateSchema, data);
            expect(result.success).toBe(false);
            if (!result.success) {
                expect(result.error).toContain('name');
                expect(result.error).toContain('email');
                expect(result.error).toContain('password');
            }
        });
    });

    describe('TicketCreateSchema', () => {
        it('should validate valid ticket data', () => {
            const ticket = {
                title: 'Simple Title',
                description: 'This is a long enough description for the ticket.'
            };
            const result = TicketCreateSchema.safeParse(ticket);
            expect(result.success).toBe(true);
        });

        it('should fail for short titles', () => {
            const result = TicketCreateSchema.safeParse({ title: 'Hi', description: 'valid description' });
            expect(result.success).toBe(false);
        });
    });
});
