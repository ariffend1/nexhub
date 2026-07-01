import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export const dynamic = 'force-dynamic'

// Helper to check if role has access to Task Manager
const isAllowedRole = (role?: string) => {
    return ['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(role || '')
}

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !isAllowedRole(session.user?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const spaceId = searchParams.get('spaceId')

        if (!spaceId) {
            return NextResponse.json({ error: 'Space ID is required' }, { status: 400 })
        }

        const lists = await prisma.taskList.findMany({
            where: { spaceId },
            orderBy: { order: 'asc' }
        })

        return NextResponse.json(lists)
    } catch (error: any) {
        console.error('Failed to fetch lists:', error)
        return NextResponse.json({ error: 'Failed to fetch lists' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !isAllowedRole(session.user?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const json = await request.json()
        const { name, spaceId, color } = json

        if (!name || !spaceId) {
            return NextResponse.json({ error: 'Name and Space ID are required' }, { status: 400 })
        }

        // Get count to determine order in this space
        const count = await prisma.taskList.count({
            where: { spaceId }
        })

        const list = await prisma.taskList.create({
            data: {
                name,
                spaceId,
                color: color || '#6366F1',
                order: count
            }
        })

        await logActivity(session.user.id, 'CREATE_LIST', `Created list: ${list.name} in space ${spaceId}`)

        return NextResponse.json(list)
    } catch (error: any) {
        console.error('Failed to create list:', error)
        return NextResponse.json({ error: 'Failed to create list' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !isAllowedRole(session.user?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const json = await request.json()
        const { id, name, color, order } = json

        if (!id) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 })
        }

        const list = await prisma.taskList.update({
            where: { id },
            data: {
                name: name !== undefined ? name : undefined,
                color: color !== undefined ? color : undefined,
                order: order !== undefined ? order : undefined
            }
        })

        await logActivity(session.user.id, 'UPDATE_LIST', `Updated list: ${list.name}`)

        return NextResponse.json(list)
    } catch (error: any) {
        console.error('Failed to update list:', error)
        return NextResponse.json({ error: 'Failed to update list' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !isAllowedRole(session.user?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 })
        }

        const list = await prisma.taskList.findUnique({ where: { id } })
        if (!list) {
            return NextResponse.json({ error: 'List not found' }, { status: 404 })
        }

        await prisma.taskList.delete({
            where: { id }
        })

        await logActivity(session.user.id, 'DELETE_LIST', `Deleted list: ${list.name}`)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Failed to delete list:', error)
        return NextResponse.json({ error: 'Failed to delete list' }, { status: 500 })
    }
}
