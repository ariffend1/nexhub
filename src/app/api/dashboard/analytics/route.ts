import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import dayjs from 'dayjs'

export const dynamic = 'force-dynamic'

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

        // 1. Ticket Trends (Last 7 Days) - Optimized: Single Query instead of 14
        const trendStartDate = dayjs().subtract(6, 'day').startOf('day').toDate()
        const trendTickets = await prisma.ticket.findMany({
            where: {
                OR: [
                    { createdAt: { gte: trendStartDate } },
                    {
                        status: { in: ['RESOLVED', 'CLOSED'] },
                        updatedAt: { gte: trendStartDate }
                    }
                ]
            },
            select: {
                createdAt: true,
                updatedAt: true,
                status: true
            }
        })

        const last7Days = Array.from({ length: 7 }, (_, i) => {
            const date = dayjs().subtract(6 - i, 'day')
            return {
                name: date.format('ddd'),
                dateStr: date.format('YYYY-MM-DD'),
                startTs: date.startOf('day').valueOf(),
                endTs: date.endOf('day').valueOf(),
                tickets: 0,
                resolved: 0
            }
        })

        last7Days.forEach(day => {
            trendTickets.forEach(ticket => {
                const createdTs = ticket.createdAt.getTime()
                if (createdTs >= day.startTs && createdTs <= day.endTs) {
                    day.tickets++
                }
                const updatedTs = ticket.updatedAt.getTime()
                if (['RESOLVED', 'CLOSED'].includes(ticket.status) &&
                    updatedTs >= day.startTs && updatedTs <= day.endTs) {
                    day.resolved++
                }
            })
        })

        const ticketTrends = last7Days.map(day => ({
            name: day.name,
            tickets: day.tickets,
            resolved: day.resolved
        }))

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

        // 4. Summary Stats & Performance Metrics
        const thirtyDaysAgo = dayjs().subtract(30, 'day').toDate()
        const [totalOpen, totalResolved, totalToday, performanceStats] = await Promise.all([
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
            // Calculate Avg Response & Resolution Time (Last 30 days) - Refined
            prisma.ticket.findMany({
                where: {
                    OR: [
                        { createdAt: { gte: thirtyDaysAgo } },
                        { resolvedAt: { gte: thirtyDaysAgo } }
                    ],
                    AND: [
                        {
                            OR: [
                                { assignedAt: { not: null } },
                                { resolvedAt: { not: null } }
                            ]
                        }
                    ]
                },
                select: {
                    createdAt: true,
                    assignedAt: true,
                    resolvedAt: true,
                    slaDeadline: true
                }
            })
        ])

        // Calculate averages in hours
        let totalResponseTimeMs = 0
        let responseCount = 0
        let totalResolutionTimeMs = 0
        let resolutionCount = 0
        let resolvedWithinSlaCount = 0

        performanceStats.forEach(ticket => {
            if (ticket.assignedAt) {
                totalResponseTimeMs += dayjs(ticket.assignedAt).diff(dayjs(ticket.createdAt))
                responseCount++
            }
            if (ticket.resolvedAt) {
                totalResolutionTimeMs += dayjs(ticket.resolvedAt).diff(dayjs(ticket.createdAt))
                resolutionCount++

                // SLA Check
                if (ticket.slaDeadline) {
                    if (dayjs(ticket.resolvedAt).isBefore(dayjs(ticket.slaDeadline)) || dayjs(ticket.resolvedAt).isSame(dayjs(ticket.slaDeadline))) {
                        resolvedWithinSlaCount++
                    }
                } else {
                    // If no SLA specified, consider it compliant for now or exclude from stat
                    // Let's count it as compliant to not penalize
                    resolvedWithinSlaCount++
                }
            }
        })

        const avgResponseTimeHours = responseCount > 0
            ? Math.round((totalResponseTimeMs / responseCount) / (1000 * 60 * 60) * 10) / 10
            : 0

        const avgResolutionTimeHours = resolutionCount > 0
            ? Math.round((totalResolutionTimeMs / resolutionCount) / (1000 * 60 * 60) * 10) / 10
            : 0

        const slaAchievementRate = resolutionCount > 0
            ? Math.round((resolvedWithinSlaCount / resolutionCount) * 100)
            : 100

        return NextResponse.json({
            ticketTrends,
            priorityDistribution,
            techPerformance,
            summary: {
                totalOpen,
                totalResolved,
                totalToday,
                avgResponseTime: avgResponseTimeHours,
                avgResolutionTime: avgResolutionTimeHours,
                slaAchievementRate
            },
            lastUpdated: new Date().toISOString()
        })
    } catch (error) {
        console.error('Failed to fetch analytics:', error)
        return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 })
    }
}
