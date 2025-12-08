import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
    try {
        // 1. Total Tickets Stats
        const totalTickets = await prisma.ticket.count()
        const openTickets = await prisma.ticket.count({ where: { status: 'OPEN' } })
        const resolvedTickets = await prisma.ticket.count({ where: { status: 'RESOLVED' } })
        const closedTickets = await prisma.ticket.count({ where: { status: 'CLOSED' } })

        // 2. Tickets by Priority
        const ticketsByPriority = await prisma.ticket.groupBy({
            by: ['priority'],
            _count: {
                priority: true
            }
        })

        // 3. Recent Activity (Last 5 tickets)
        const recentActivity = await prisma.ticket.findMany({
            take: 5,
            orderBy: { updatedAt: 'desc' },
            include: {
                reporter: { select: { name: true } },
                assignee: { select: { name: true } }
            }
        })

        // 4. Technician Performance (Resolved tickets by assignee)
        // Note: This is a simple approximation. For production, we might want a more complex query or dedicated analytics table.
        const technicianStats = await prisma.ticket.groupBy({
            by: ['assigneeId'],
            where: {
                status: 'RESOLVED',
                assigneeId: { not: null }
            },
            _count: {
                id: true
            },
            orderBy: {
                _count: {
                    id: 'desc'
                }
            },
            take: 5
        })

        // Fetch technician names manually since groupBy doesn't support include
        const technicianIds = technicianStats.map(stat => stat.assigneeId).filter(id => id !== null) as string[]
        const technicians = await prisma.user.findMany({
            where: { id: { in: technicianIds } },
            select: { id: true, name: true }
        })

        const performanceData = technicianStats.map(stat => {
            const tech = technicians.find(t => t.id === stat.assigneeId)
            return {
                name: tech?.name || 'Unknown',
                resolvedCount: stat._count.id
            }
        })

        return NextResponse.json({
            stats: {
                total: totalTickets,
                open: openTickets,
                resolved: resolvedTickets,
                closed: closedTickets
            },
            priorityDistribution: ticketsByPriority.map(item => ({
                priority: item.priority,
                count: item._count.priority
            })),
            recentActivity,
            technicianPerformance: performanceData
        })

    } catch (error) {
        console.error('Analytics Error:', error)
        return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 })
    }
}
