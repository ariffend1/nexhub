import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'
import { Role } from '@prisma/client'

export const dynamic = 'force-dynamic'

// Helper to check if role has access to Task Manager
const isAllowedRole = (role?: string) => {
    return ['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(role || '')
}

export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !isAllowedRole(session.user?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const spaces = await prisma.space.findMany({
            include: {
                lists: {
                    orderBy: { order: 'asc' }
                }
            },
            orderBy: { order: 'asc' }
        })

        return NextResponse.json(spaces)
    } catch (error: any) {
        console.error('Failed to fetch spaces:', error)
        return NextResponse.json({ error: 'Failed to fetch spaces' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !isAllowedRole(session.user?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const json = await request.json()
        const { name, color, icon } = json

        if (!name) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 })
        }

        // Get count to determine order
        const count = await prisma.space.count()

        const space = await prisma.space.create({
            data: {
                name,
                color: color || '#6366F1',
                icon: icon || '📁',
                order: count,
                allowedRoles: [Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN]
            },
            include: {
                lists: true
            }
        })

        await logActivity(session.user.id, 'CREATE_SPACE', `Created space: ${space.name}`)

        return NextResponse.json(space)
    } catch (error: any) {
        console.error('Failed to create space:', error)
        return NextResponse.json({ error: 'Failed to create space' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !isAllowedRole(session.user?.role)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const json = await request.json()
        const { id, name, color, icon, order } = json

        if (!id) {
            return NextResponse.json({ error: 'ID is required' }, { status: 400 })
        }

        const space = await prisma.space.update({
            where: { id },
            data: {
                name: name !== undefined ? name : undefined,
                color: color !== undefined ? color : undefined,
                icon: icon !== undefined ? icon : undefined,
                order: order !== undefined ? order : undefined
            },
            include: {
                lists: true
            }
        })

        await logActivity(session.user.id, 'UPDATE_SPACE', `Updated space: ${space.name}`)

        return NextResponse.json(space)
    } catch (error: any) {
        console.error('Failed to update space:', error)
        return NextResponse.json({ error: 'Failed to update space' }, { status: 500 })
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

        const space = await prisma.space.findUnique({ where: { id } })
        if (!space) {
            return NextResponse.json({ error: 'Space not found' }, { status: 404 })
        }

        await prisma.space.delete({
            where: { id }
        })

        await logActivity(session.user.id, 'DELETE_SPACE', `Deleted space: ${space.name}`)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Failed to delete space:', error)
        return NextResponse.json({ error: 'Failed to delete space' }, { status: 500 })
    }
}
