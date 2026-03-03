import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { notifyByRole } from '@/lib/notifications';

export const dynamic = 'force-dynamic'

// Helper to determine the next scheduled date based on frequency
function calculateNextMaintenance(currentDate: Date, frequency: string): Date {
    const next = new Date(currentDate);
    switch (frequency) {
        case 'DAILY':
            next.setDate(next.getDate() + 1);
            break;
        case 'WEEKLY':
            next.setDate(next.getDate() + 7);
            break;
        case 'MONTHLY':
            next.setMonth(next.getMonth() + 1);
            break;
        case 'QUARTERLY':
            next.setMonth(next.getMonth() + 3);
            break;
        case 'YEARLY':
            next.setFullYear(next.getFullYear() + 1);
            break;
        default:
            next.setMonth(next.getMonth() + 1); // Default to monthly if unknown
    }
    return next;
}

// GET /api/cron/maintenance
// Can be called by Vercel Cron or Windows Task Scheduler
export async function GET(request: Request) {
    // 1. Optional Security Check for Cron Trigger (e.g. from Vercel)
    // Uncomment this if you want to restrict access using a secret key
    /*
    const authHeader = request.headers.get('authorization');
    if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    */

    try {
        console.log('[CRON] Starting Maintenance Routine Check...');
        const today = new Date();

        // Find schedules that are active, and scheduledDate is <= today + notifyDaysBefore
        const activeSchedules = await prisma.maintenanceSchedule.findMany({
            where: {
                isActive: true,
            },
            include: {
                asset: {
                    select: { name: true, location: true, serialNumber: true }
                }
            }
        });

        const triggeredSchedules = [];
        const rolesToNotify = ['TECHNICIAN', 'MANAGER', 'ADMIN', 'SUPER_ADMIN'];

        for (const schedule of activeSchedules) {
            // Target date where notification should start appearing (e.g. 7 days before scheduledDate)
            const notifyDate = new Date(schedule.scheduledDate);
            notifyDate.setDate(notifyDate.getDate() - schedule.notifyDaysBefore);

            // If today is past the notification threshold
            if (today >= notifyDate) {
                // 1. Send Notification
                const title = `Aset Butuh Maintenance: ${schedule.asset.name}`;
                let message = `Jadwal "${schedule.title}" jatuh pada ${schedule.scheduledDate.toLocaleDateString('id-ID')}.`;
                if (schedule.asset.location) {
                    message += ` Lokasi: ${schedule.asset.location}.`;
                }

                await notifyByRole(rolesToNotify, {
                    title,
                    message,
                    type: 'STATUS_CHANGE', // Can create a specific 'MAINTENANCE_ALERT' type later if needed
                    link: `/dashboard/assets/${schedule.assetId}`
                });

                // 2. Calculate next occurrence so we don't spam them every day
                // We advance the scheduledDate by its frequency
                const nextDate = calculateNextMaintenance(schedule.scheduledDate, schedule.frequency);

                // 3. Update the schedule in the DB
                await prisma.maintenanceSchedule.update({
                    where: { id: schedule.id },
                    data: {
                        scheduledDate: nextDate,
                        updatedAt: new Date()
                    }
                });

                triggeredSchedules.push({
                    asset: schedule.asset.name,
                    title: schedule.title,
                    previousDate: schedule.scheduledDate,
                    nextDate: nextDate
                });
            }
        }

        console.log(`[CRON] Maintenance Check Complete. Triggered ${triggeredSchedules.length} alerts.`);

        return NextResponse.json({
            success: true,
            message: `Processed ${triggeredSchedules.length} maintenance schedules`,
            triggered: triggeredSchedules
        });

    } catch (error) {
        console.error('[CRON] Error processing maintenance schedules:', error);
        return NextResponse.json({ error: 'Failed to process maintenance cron' }, { status: 500 });
    }
}
