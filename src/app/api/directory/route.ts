
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const categoryId = searchParams.get('categoryId')
        const query = searchParams.get('q')

        const whereClause: any = {}

        if (categoryId && categoryId !== 'ALL') {
            whereClause.categoryId = categoryId
        }

        if (query) {
            whereClause.OR = [
                { value: { contains: query, mode: 'insensitive' } },
                { name: { contains: query, mode: 'insensitive' } },
                { location: { contains: query, mode: 'insensitive' } },
                { description: { contains: query, mode: 'insensitive' } },
            ]
        }

        const session = await getServerSession(authOptions)
        const userRole = session?.user?.role || 'EMPLOYEE'

        // If employee, filter by category visibility
        if (userRole === 'EMPLOYEE') {
            whereClause.category = {
                visibility: 'PUBLIC'
            }
        }

        const entries = await prisma.directoryEntry.findMany({
            where: whereClause,
            include: { category: true },
            orderBy: { name: 'asc' }
        })

        return NextResponse.json(entries)
    } catch (error) {
        console.error('Error fetching directory:', error)
        return NextResponse.json({ error: 'Failed to fetch directory' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        const ALLOWED_ROLES = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
        if (!session || !ALLOWED_ROLES.includes(session.user.role)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const body = await request.json()
        const { categoryId, value, name, location, description } = body

        if (!categoryId || !value || !name) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const newEntry = await prisma.directoryEntry.create({
            data: {
                categoryId,
                value,
                name,
                location: location || '',
                description: description || '',
                isPublic: true
            },
            include: { category: true }
        })

        return NextResponse.json(newEntry)
    } catch (error) {
        console.error('Error creating directory entry:', error)
        return NextResponse.json({ error: 'Failed to create entry' }, { status: 500 })
    }
}
