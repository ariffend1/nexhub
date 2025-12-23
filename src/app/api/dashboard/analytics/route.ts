import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import dayjs from 'dayjs'

// GET: Dashboard analytics data for charts
export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only Manager, Admin, Super_Admin can view analytics
        const allowedRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN', 'ROOT']
        if (!allowedRoles.includes(session.user.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        // 1. Ticket Trends (Last 7 Days)
        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const date = dayjs().subtract(6 - i, 'day')
            return {
                date: date.format('YYYY-MM-DD'),
                name: date.format('ddd'), // Mon, Tue, etc.
                start: date.startOf('day').toDate(),
                end: date.endOf('day').toDate()
            }
        })

        const ticketTrends = await Promise.all(
            last7Days.map(async (day) => {
                const [created, resolved] = await Promise.all([
                    prisma.ticket.count({
                        where: {
                            createdAt: { gte: day.start, lte: day.end }
                        }
                    }),
                    prisma.ticket.count({
                        where: {
                            status: { in: ['RESOLVED', 'CLOSED'] },
                            updatedAt: { gte: day.start, lte: day.end }
                        }
                    })
                ])
                return {
                    name: day.name,
                    tickets: created,
                    resolved: resolved
                }
            })
        )

        // 2. Priority Distribution
        const priorityStats = await prisma.ticket.groupBy({
            by: ['priority'],
            _count: { priority: true },
            where: {
                status: { not: 'CLOSED' }
            }
        })

        const priorityDistribution = priorityStats.map(stat => ({
            name: stat.priority,
            value: stat._count.priority
        }))

        // 3. Technician Performance (Top 10)
        const techStats = await prisma.ticket.groupBy({
            by: ['assigneeId'],
            where: {
                status: { in: ['RESOLVED', 'CLOSED'] },
                assigneeId: { not: null }
            },
            _count: { id: true },
            orderBy: { _count: { id: 'desc' } },
            take: 10
        })

        const techIds = techStats.map(s => s.assigneeId).filter((id): id is string => id !== null)
        const technicians = await prisma.user.findMany({
            where: { id: { in: techIds } },
            select: { id: true, name: true }
        })

        const techPerformance = techStats.map(stat => {
            const tech = technicians.find(t => t.id === stat.assigneeId)
            return {
                name: tech?.name || 'Unknown',
                resolved: stat._count.id
            }
        })

        // 4. Summary Stats
        const [totalOpen, totalResolved, totalToday, avgResponseTime] = await Promise.all([
            prisma.ticket.count({ where: { status: 'OPEN' } }),
            prisma.ticket.count({ where: { status: { in: ['RESOLVED', 'CLOSED'] } } }),
            prisma.ticket.count({
                where: {
                    createdAt: {
                        gte: dayjs().startOf('day').toDate(),
                        lte: dayjs().endOf('day').toDate()
                    }
                }
            }),
            // Placeholder for avg response time calculation
            Promise.resolve(0)
        ])

        return NextResponse.json({
            ticketTrends,
            priorityDistribution,
            techPerformance,
            summary: {
                totalOpen,
                totalResolved,
                totalToday,
                avgResponseTime
            },
            lastUpdated: new Date().toISOString()
        })
    } catch (error) {
        console.error('Failed to fetch analytics:', error)
        return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 })
    }
}
