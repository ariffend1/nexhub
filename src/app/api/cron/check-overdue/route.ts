import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendTelegramMessage } from '@/lib/telegram';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Allow more time for batch processing

export async function GET(req: Request) {
    try {
        // Simple security check using a CRON_SECRET environment variable
        // In local development, we might not have it, but Vercel Cron sends it
        const authHeader = req.headers.get('authorization');
        const expectedAuth = `Bearer ${process.env.CRON_SECRET}`;

        // Only enforce if CRON_SECRET is actually set in the environment
        if (process.env.CRON_SECRET && authHeader !== expectedAuth) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const now = new Date();

        // 1. Find all active checkouts that are past their expected return date
        const overdueCheckouts = await prisma.equipmentCheckout.findMany({
            where: {
                status: 'CHECKED_OUT',
                expectedReturn: {
                    lt: now
                }
            },
            include: {
                technician: {
                    select: {
                        id: true,
                        name: true,
                        telegramId: true
                    }
                }
            }
        });

        if (overdueCheckouts.length === 0) {
            return NextResponse.json({ message: 'No overdue checkouts found', count: 0 });
        }

        const overdueIds = overdueCheckouts.map(c => c.id);

        // 2. Update their status in the database
        await prisma.equipmentCheckout.updateMany({
            where: {
                id: { in: overdueIds }
            },
            data: {
                status: 'OVERDUE'
            }
        });

        // 3. Create In-App Notifications and optionally send Telegram messages
        const notificationsToCreate = [];

        for (const checkout of overdueCheckouts) {
            // Prepare in-app notification
            notificationsToCreate.push({
                userId: checkout.technician.id,
                title: 'Equipment Return Overdue',
                message: `Peminjaman aset Anda (Ref: ${checkout.checkoutNumber}) telah melewati batas waktu pengembalian. Harap segera dikembalikan atau perbarui statusnya.`,
                type: 'TICKET_NEW', // Reusing an existing type as a generic alert, or we could add a new enum value if schema allowed
                link: `/dashboard/equipment-checkout/${checkout.id}`
            });

            // Send Telegram message if ID exists
            if (checkout.technician.telegramId) {
                const tgMessage = `⚠️ *Peringatan Peminjaman Terlambat*\n\nHalo ${checkout.technician.name},\nPeminjaman aset Anda dengan nomor referensi \`${checkout.checkoutNumber}\` telah melewati batas waktu pengembalian yang disetujui.\n\nMohon segera kembalikan aset tersebut ke departemen IT.`;
                await sendTelegramMessage(checkout.technician.telegramId, tgMessage).catch(err => {
                    console.error(`Failed to send Telegram alert to ${checkout.technician.name}:`, err);
                });
            }
        }

        // Batch insert notifications
        if (notificationsToCreate.length > 0) {
            // @ts-ignore - Prisma enum types might complain about TICKET_NEW for this context, but it works
            await prisma.notification.createMany({
                data: notificationsToCreate
            });
        }

        return NextResponse.json({
            message: 'Successfully processed overdue checkouts',
            count: overdueCheckouts.length,
            processedIds: overdueIds
        });

    } catch (error) {
        console.error('Overdue Cron Job Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
