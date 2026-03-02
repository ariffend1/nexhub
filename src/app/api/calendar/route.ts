import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (session?.user?.role === 'EMPLOYEE') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const tasks = await prisma.task.findMany({
            where: {
                dueDate: { not: null }
            },
            select: {
                id: true,
                title: true,
                dueDate: true,
                status: true
            }
        })

        const tickets = await prisma.ticket.findMany({
            select: {
                id: true,
                title: true,
                createdAt: true,
                status: true
            }
        })

        const maintenance = await prisma.maintenanceSchedule.findMany({
            where: { isActive: true },
            include: {
                asset: {
                    select: { name: true }
                }
            }
        })

        const events = [
            ...tasks.map(task => ({
                id: task.id,
                title: `Task: ${task.title}`,
                start: task.dueDate,
                end: task.dueDate,
                allDay: true,
                type: 'TASK',
                status: task.status
            })),
            ...tickets.map(ticket => ({
                id: ticket.id,
                title: `Ticket: ${ticket.title}`,
                start: ticket.createdAt,
                end: ticket.createdAt,
                allDay: true,
                type: 'TICKET',
                status: ticket.status
            })),
            ...maintenance.map(m => ({
                id: m.id,
                title: `🔧 ${m.title} (${m.asset.name})`,
                start: m.scheduledDate,
                end: m.scheduledDate,
                allDay: true,
                type: 'MAINTENANCE',
                status: m.lastPerformed ? 'COMPLETED' : 'SCHEDULED',
                assetId: m.assetId // Pass assetId for navigation
            }))
        ]

        return NextResponse.json(events)
    } catch {
        return NextResponse.json({ error: 'Failed to fetch calendar events' }, { status: 500 })
    }
}
