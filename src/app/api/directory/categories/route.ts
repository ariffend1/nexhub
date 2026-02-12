import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

const ALLOWED_ROLES = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']

// GET — List all categories (filtered by role)
export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        const userRole = session?.user?.role || 'EMPLOYEE'
        const isStandardUser = userRole === 'EMPLOYEE'

        const where = isStandardUser ? { visibility: 'PUBLIC' } : {}

        const categories = await prisma.directoryCategory.findMany({
            where,
            orderBy: { order: 'asc' },
            include: { _count: { select: { entries: true } } }
        })
        return NextResponse.json(categories)
    } catch (error) {
        console.error('Error fetching categories:', error)
        return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 })
    }
}

// POST — Create new category (MANAGER/ADMIN/SUPER_ADMIN)
export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || !ALLOWED_ROLES.includes(session.user.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const body = await request.json()
        const { name, icon, color, visibility } = body

        if (!name || !name.trim()) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 })
        }

        // Get max order
        const maxOrder = await prisma.directoryCategory.aggregate({ _max: { order: true } })
        const newOrder = (maxOrder._max.order || 0) + 1

        const category = await prisma.directoryCategory.create({
            data: {
                name: name.trim(),
                icon: icon || 'folder',
                color: color || '#6B7280',
                order: newOrder,
                visibility: visibility || 'PUBLIC'
            }
        })

        return NextResponse.json(category, { status: 201 })
    } catch (error: any) {
        if (error?.code === 'P2002') {
            return NextResponse.json({ error: 'Nama kategori sudah ada' }, { status: 409 })
        }
        console.error('Error creating category:', error)
        return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
    }
}
