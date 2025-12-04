import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
    try {
        const tasks = await prisma.task.findMany({
            include: {
                assignee: { select: { name: true } },
                checklists: true
            },
            orderBy: { createdAt: 'desc' }
        })
        return NextResponse.json(tasks)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const json = await request.json()
        const { checklists, ...taskData } = json

        const task = await prisma.task.create({
            data: {
                ...taskData,
                checklists: {
                    create: checklists?.map((content: string) => ({ content })) || []
                }
            },
            include: { checklists: true }
        })
        return NextResponse.json(task)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to create task' }, { status: 500 })
    }
}
