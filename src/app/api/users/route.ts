import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { cachedResponse } from '@/lib/cache-response'
import { hash } from 'bcryptjs'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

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
        // TEMPORARY DEBUG LOG
        // await logActivity((session?.user as any)?.id || 'system', 'DEBUG_FETCH_USERS', `Fetched ${users.length} users. Role: ${currentUserRole}`)

        // Cache for 60s to reduce Function Invocations
        return cachedResponse(users, { revalidate: 60 })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const json = await request.json()
        const { name, email, password, role } = json

        const hashedPassword = await hash(password, 10)

        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: role || 'EMPLOYEE'
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            }
        })

        // Log activity
        const session = await getServerSession(authOptions)
        if (session?.user) {
            await logActivity((session.user as any).id, 'CREATE_USER', `Created user ${user.email}`)
        }

        return NextResponse.json(user)
    } catch {
        return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
    }
}
