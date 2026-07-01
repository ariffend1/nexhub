import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { cachedResponse } from '@/lib/cache-response'
import { hash } from 'bcryptjs'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        const currentUserRole = (session?.user as any)?.role

        const whereClause: any = {}

        // Hide SUPER_ADMIN from everyone except SUPER_ADMIN
        if (currentUserRole !== 'SUPER_ADMIN') {
            whereClause.role = {
                not: 'SUPER_ADMIN'
            }
        }

        const users = await prisma.user.findMany({
            where: whereClause,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isApproved: true,
                isBlocked: true,
                profilePhoto: true,
                createdAt: true
            }
        })
        // Disable cache for users to ensure availability
        return cachedResponse(users, { revalidate: 0 })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }
        
        const currentUserRole = (session.user as any).role
        if (currentUserRole !== 'ADMIN' && currentUserRole !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const json = await request.json()
        const { name, email, password, role } = json

        if (!name || !email || !password) {
            return NextResponse.json({ error: 'Nama, email, dan password wajib diisi' }, { status: 400 })
        }

        // Check if email already exists
        const existingUser = await prisma.user.findUnique({
            where: { email }
        })

        if (existingUser) {
            return NextResponse.json({ error: 'Email sudah terdaftar' }, { status: 400 })
        }

        const hashedPassword = await hash(password, 10)

        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: role || 'EMPLOYEE',
                isApproved: true
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            }
        })

        // Log activity
        await logActivity((session.user as any).id, 'CREATE_USER', `Created user ${user.email}`)

        return NextResponse.json(user)
    } catch (error) {
        console.error('Create user error:', error)
        return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
    }
}
