import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { TaskStatus, TicketPriority } from '@prisma/client'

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

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const where: any = {}
        if (status && Object.values(TaskStatus).includes(status as TaskStatus)) {
            where.status = status as TaskStatus
        }
        if (priority && Object.values(TicketPriority).includes(priority as TicketPriority)) {
            where.priority = priority as TicketPriority
        }
        if (assigneeId) where.assigneeId = assigneeId

        if (dateFrom || dateTo) {
            where.createdAt = {}
            if (dateFrom) where.createdAt.gte = new Date(dateFrom)
            if (dateTo) where.createdAt.lte = new Date(dateTo + 'T23:59:59Z')
        }

        const tasks = await prisma.task.findMany({
            where,
            include: {
                assignee: { select: { name: true } },
                createdBy: { select: { name: true } },
                _count: { select: { PartRequest: true } },
            },
            orderBy: { createdAt: 'desc' },
            take: 500,
        })

        const reportData = tasks.map(t => ({
            id: t.id,
            title: t.title,
            status: t.status,
            priority: t.priority,
            assignee: t.assignee?.name || 'Unassigned',
            createdBy: t.createdBy?.name || '-',
            createdAt: t.createdAt.toISOString().split('T')[0],
            dueDate: t.dueDate ? t.dueDate.toISOString().split('T')[0] : '-',
            partRequestsCount: t._count.PartRequest,
        }))

        return NextResponse.json(reportData)
    } catch (error) {
        console.error('Tasks Report Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
