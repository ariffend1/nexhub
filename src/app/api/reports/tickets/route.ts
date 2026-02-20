import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const allowedRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
        if (!allowedRoles.includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const { searchParams } = new URL(req.url)
        const status = searchParams.get('status')
        const priority = searchParams.get('priority')
        const assigneeId = searchParams.get('assigneeId')
        const dateFrom = searchParams.get('dateFrom')
        const dateTo = searchParams.get('dateTo')

        const where: Prisma.TicketWhereInput = {}

        if (status) where.status = status as any
        if (priority) where.priority = priority as any
        if (assigneeId) where.assigneeId = assigneeId
        if (dateFrom || dateTo) {
            where.createdAt = {}
            if (dateFrom) where.createdAt.gte = new Date(dateFrom)
            if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59Z')
        }

        const tickets = await prisma.ticket.findMany({
            where,
            include: {
                reporter: { select: { name: true } },
                assignee: { select: { name: true } },
                asset: { select: { name: true, serialNumber: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 500,
        })

        const reportData = tickets.map(t => ({
            id: t.id,
            title: t.title,
            status: t.status,
            priority: t.priority,
            reporter: t.reporter?.name || '-',
            assignee: t.assignee?.name || 'Unassigned',
            asset: t.asset ? `${t.asset.name} (${t.asset.serialNumber})` : '-',
            createdAt: t.createdAt.toISOString().split('T')[0],
            updatedAt: t.updatedAt.toISOString().split('T')[0],
            resolvedAt: t.status === 'RESOLVED' ? t.updatedAt.toISOString().split('T')[0] : '-',
        }))

        return NextResponse.json(reportData)
    } catch (error) {
        console.error('Tickets Report Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
