import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        // Ticket Status Distribution
        const ticketStatus = await prisma.ticket.groupBy({
            by: ['status'],
            _count: {
                status: true
            }
        })

        // Asset Status Distribution
        const assetStatus = await prisma.asset.groupBy({
            by: ['status'],
            _count: {
                status: true
            }
        })

        // Tickets Created Last 7 Days
        const sevenDaysAgo = new Date()
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

        const recentTickets = await prisma.ticket.findMany({
            where: {
                createdAt: {
                    gte: sevenDaysAgo
                }
            },
            select: {
                createdAt: true
            }
        })

        // Group recent tickets by date
        const ticketsByDate = recentTickets.reduce((acc: any, ticket) => {
            const date = ticket.createdAt.toISOString().split('T')[0]
            acc[date] = (acc[date] || 0) + 1
            return acc
        }, {})

        const ticketTrend = Object.keys(ticketsByDate).map(date => ({
            date,
            count: ticketsByDate[date]
        })).sort((a, b) => a.date.localeCompare(b.date))

        return NextResponse.json({
            ticketStatus: ticketStatus.map(item => ({ name: item.status, value: item._count.status })),
            assetStatus: assetStatus.map(item => ({ name: item.status, value: item._count.status })),
            ticketTrend
        })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 })
    }
}
