import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET() {
    try {
        const session = await getServerSession(authOptions)

        // Check if user is authenticated and has MANAGER or SUPER_ADMIN role
        if (!session || ((session.user as any).role !== 'MANAGER' && (session.user as any).role !== 'SUPER_ADMIN')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const logs = await prisma.auditLog.findMany({
            include: {
                user: {
                    select: { name: true, email: true, role: true }
                }
            },
            orderBy: { createdAt: 'desc' },
            take: 100 // Limit to last 100 logs for performance
        })
        return NextResponse.json(logs)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch audit logs' }, { status: 500 })
    }
}
