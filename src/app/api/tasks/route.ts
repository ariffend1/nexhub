import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const { searchParams } = new URL(request.url)
        const spaceId = searchParams.get('spaceId')
        const listId = searchParams.get('listId')

        const where: any = {}
        // Employees only see tasks assigned to them
        if (session.user.role === 'EMPLOYEE') {
            where.assigneeId = session.user.id
        }

        if (spaceId) {
            where.spaceId = spaceId
        }
        if (listId) {
            where.listId = listId
        }

        const tasks = await prisma.task.findMany({
            where,
            include: {
                assignee: { select: { id: true, name: true } },
                createdBy: { select: { id: true, name: true } },
                checklists: true,
                PartRequest: {
                    include: {
                        Inventory: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        })
        // Disable cache for tasks to ensure immediate updates
        return cachedResponse(tasks, { revalidate: 0 })
    } catch (error) {
        console.error('Failed to fetch tasks:', error)
        return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions)
    // Only MANAGER, ADMIN, SUPER_ADMIN, TECHNICIAN can create tasks
    const allowedRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN', 'TECHNICIAN']
    if (!session || !allowedRoles.includes(session.user.role)) {
        return NextResponse.json({ error: 'Unauthorized: Only Manager/Admin/Technician can create tasks' }, { status: 403 })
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
            spaceId: taskData.spaceId || null,
            listId: taskData.listId || null,
            ticketId: taskData.ticketId || null,
            dueDate: parsedDueDate,
            createdById: session.user.id,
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
    } catch (error) {
        console.error('Failed to create task:', error)
        return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const json = await request.json()

        // Handle Delete Checklist Item Action
        if (json.action === 'DELETE_CHECKLIST_ITEM') {
            if (!json.checklistId) return NextResponse.json({ error: 'Checklist ID required' }, { status: 400 })
            await prisma.checklist.delete({ where: { id: json.checklistId } })
            return NextResponse.json({ success: true })
        }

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

        // Parse dueDate properly to avoid Prisma errors
        let parsedDueDate = null;
        if (data.dueDate && data.dueDate !== '') {
            const date = new Date(data.dueDate);
            if (!isNaN(date.getTime()) && date.getFullYear() < 9999) {
                parsedDueDate = date.toISOString();
            }
        }

        // Handle Task Update
        const task = await prisma.task.update({
            where: { id },
            data: {
                ...data,
                assigneeId: data.assigneeId || null,
                spaceId: data.spaceId !== undefined ? (data.spaceId || null) : undefined,
                listId: data.listId !== undefined ? (data.listId || null) : undefined,
                ticketId: data.ticketId !== undefined ? (data.ticketId || null) : undefined,
                dueDate: parsedDueDate,
                checklists: checklists ? {
                    create: checklists.filter((c: any) => !c.id).map((c: any) => ({ content: c.content, isCompleted: c.isCompleted }))
                } : undefined
            },
            include: {
                checklists: true,
                PartRequest: {
                    include: {
                        Inventory: true
                    }
                }
            }
        })

        await logActivity(session.user.id, 'UPDATE_TASK', `Updated task: ${task.title}. AssigneeId: ${task.assigneeId}`)
        return NextResponse.json(task)
    } catch (error: any) {
        console.error('Task Update Error:', error)
        return NextResponse.json({
            error: 'Failed to update task',
            details: error.message,
            code: error.code
        }, { status: 500 })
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

