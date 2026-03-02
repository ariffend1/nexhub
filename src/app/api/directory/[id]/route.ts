import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const ALLOWED_ROLES = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']

export async function PUT(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !ALLOWED_ROLES.includes(session.user.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const body = await request.json()
        const { categoryId, value, name, location, description } = body

        if (!categoryId || !value || !name) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const updated = await prisma.directoryEntry.update({
            where: { id: params.id },
            data: {
                categoryId,
                value,
                name,
                location: location || '',
                description: description || '',
            },
            include: { category: true }
        })

        return NextResponse.json(updated)
    } catch (error) {
        console.error('Error updating directory entry:', error)
        return NextResponse.json({ error: 'Failed to update entry' }, { status: 500 })
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !ALLOWED_ROLES.includes(session.user.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        await prisma.directoryEntry.delete({
            where: { id: params.id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting directory entry:', error)
        return NextResponse.json({ error: 'Failed to delete entry' }, { status: 500 })
    }
}
