import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export async function GET() {
    try {
        const tasks = await prisma.task.findMany({
            include: {
                assignee: { select: { name: true } },
                checklists: true
            },
            orderBy: { createdAt: 'desc' }
        })
        // Disable cache for tasks to ensure immediate updates
        return cachedResponse(tasks, { revalidate: 0 })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role === 'EMPLOYEE') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    try {
        const json = await request.json()
        const { checklists, ...taskData } = json

        // Ensure optional fields are null if empty string or undefined
        // Parse dueDate to ensure it's a valid ISO string for Prisma
        let parsedDueDate = null;
        if (taskData.dueDate) {
            const date = new Date(taskData.dueDate);
            if (!isNaN(date.getTime()) && date.getFullYear() < 9999) {
                parsedDueDate = date.toISOString();
            }
        }

        const dataToSave = {
            ...taskData,
            assigneeId: taskData.assigneeId || null,
            dueDate: parsedDueDate,
            checklists: {
                create: checklists || []
            }
        }

        const task = await prisma.task.create({
            data: dataToSave,
            include: { checklists: true }
        })

        await logActivity(session.user.id, 'CREATE_TASK', `Created task: ${task.title}`)

        return NextResponse.json(task)
    } catch {
        return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role === 'EMPLOYEE') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    try {
        const json = await request.json()
        const { id, checklists, ...data } = json

        if (!id && !json.checklistId) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        // Handle Checklist Item Toggle/Update
        if (json.checklistId) {
            const item = await prisma.checklist.update({
                where: { id: json.checklistId },
                data: { isCompleted: json.isCompleted }
            })
            return NextResponse.json(item)
        }

        // Handle Task Update
        const task = await prisma.task.update({
            where: { id },
            data: {
                ...data,
                assigneeId: data.assigneeId || null,
                dueDate: data.dueDate || null,
                checklists: checklists ? {
                    create: checklists.filter((c: any) => !c.id).map((c: any) => ({ content: c.content, isCompleted: c.isCompleted }))
                } : undefined
            },
            include: { checklists: true }
        })

        await logActivity(session.user.id, 'UPDATE_TASK', `Updated task: ${task.title}. AssigneeId: ${task.assigneeId}`)
        return NextResponse.json(task)
    } catch {
        return NextResponse.json({ error: 'Failed to update task' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || (session.user.role !== 'SUPER_ADMIN' && session.user.role !== 'ADMIN' && session.user.role !== 'MANAGER')) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        const task = await prisma.task.findUnique({ where: { id } })
        if (task) {
            await prisma.task.delete({ where: { id } })
            await logActivity(session.user.id, 'DELETE_TASK', `Deleted task: ${task.title}`)
        }

        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: 'Failed to delete task' }, { status: 500 })
    }
}
