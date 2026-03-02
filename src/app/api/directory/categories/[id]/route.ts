import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const ALLOWED_ROLES = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']

// PUT — Update category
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
        const { name, icon, color, order, visibility } = body

        const updated = await prisma.directoryCategory.update({
            where: { id: params.id },
            data: {
                ...(name && { name: name.trim() }),
                ...(icon && { icon }),
                ...(color && { color }),
                ...(order !== undefined && { order }),
                ...(visibility && { visibility }),
            }
        })

        return NextResponse.json(updated)
    } catch (error: any) {
        if (error?.code === 'P2002') {
            return NextResponse.json({ error: 'Nama kategori sudah ada' }, { status: 409 })
        }
        console.error('Error updating category:', error)
        return NextResponse.json({ error: 'Failed to update category' }, { status: 500 })
    }
}

// DELETE — Delete category (move entries to "Lainnya" first)
export async function DELETE(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !ALLOWED_ROLES.includes(session.user.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        // Find or create "Lainnya" fallback category
        let fallback = await prisma.directoryCategory.findFirst({
            where: { name: 'Lainnya' }
        })
        if (!fallback) {
            fallback = await prisma.directoryCategory.create({
                data: { name: 'Lainnya', icon: 'more-horizontal', color: '#6B7280', order: 999 }
            })
        }

        // Prevent deleting the fallback itself
        if (params.id === fallback.id) {
            return NextResponse.json({ error: 'Kategori "Lainnya" tidak bisa dihapus' }, { status: 400 })
        }

        // Move all entries to fallback
        await prisma.directoryEntry.updateMany({
            where: { categoryId: params.id },
            data: { categoryId: fallback.id }
        })

        // Delete the category
        await prisma.directoryCategory.delete({
            where: { id: params.id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting category:', error)
        return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 })
    }
}
