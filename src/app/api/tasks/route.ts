import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { cachedResponse } from '@/lib/cache-response'

export async function GET() {
    try {
        const tasks = await prisma.task.findMany({
            include: {
                assignee: { select: { name: true } },
                checklists: true
            },
            orderBy: { createdAt: 'desc' }
        })
        return cachedResponse(tasks, { revalidate: 60 })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 })
    }
}

export async function POST(request: Request) {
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
        return NextResponse.json(task)
    } catch {
        return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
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
                // If checklists provided, we might want to handle them. 
                // For MVP, let's assume we only add new ones or update via separate calls.
                // But if we want to add new items during edit:
                checklists: checklists ? {
                    create: checklists.filter((c: any) => !c.id).map((c: any) => ({ content: c.content, isCompleted: c.isCompleted }))
                } : undefined
            },
            include: { checklists: true }
        })
        return NextResponse.json(task)
    } catch {
        return NextResponse.json({ error: 'Failed to update task' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        await prisma.task.delete({
            where: { id }
        })

        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: 'Failed to delete task' }, { status: 500 })
    }
}
