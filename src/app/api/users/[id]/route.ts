import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export const dynamic = 'force-dynamic'

export async function PATCH(
    request: Request,
    { params }: { params: { id: string } }
) {
    const session = await getServerSession(authOptions)
    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const callerRole = (session.user as any).role
    const validRoles = ['SUPER_ADMIN', 'ADMIN', 'MANAGER']

    if (!validRoles.includes(callerRole)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    try {
        const { role, isApproved, isBlocked, telegramId } = await request.json()
        const targetUserId = params.id

        // Prevent self-block
        if (targetUserId === (session.user as any).id && isBlocked === true) {
            return NextResponse.json({ error: 'Cannot block yourself' }, { status: 400 })
        }

        // Check target user
        const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } })
        if (!targetUser) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 })
        }

        // Prevent modifying SUPER_ADMIN unless caller is SUPER_ADMIN
        if (targetUser.role === 'SUPER_ADMIN' && callerRole !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Cannot modify Super Admin' }, { status: 403 })
        }

        // Update user
        const updatedUser = await prisma.user.update({
            where: { id: targetUserId },
            data: {
                role,
                isApproved,
                isBlocked,
                telegramId: telegramId !== undefined ? telegramId : undefined
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isApproved: true,
                isBlocked: true,
                telegramId: true
            }
        })

        await logActivity((session.user as any).id, 'UPDATE_USER', `Updated user ${targetUser.email} (Role: ${role}, Approved: ${isApproved}, Blocked: ${isBlocked})`)

        return NextResponse.json(updatedUser)
    } catch (error) {
        console.error('Failed to update user', error)
        return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
    }
}
