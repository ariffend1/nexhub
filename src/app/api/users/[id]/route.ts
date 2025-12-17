import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import { hash } from "bcryptjs"
import { logActivity } from "@/lib/audit"

interface RouteParams {
    params: Promise<{ id: string }>
}

// PUT /api/users/[id] - Update user (approve, block, change role)
export async function PUT(request: NextRequest, { params }: RouteParams) {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const currentRole = (session.user as { role?: string }).role
    if (currentRole !== 'SUPER_ADMIN' && currentRole !== 'ADMIN') {
        return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    try {
        const { id } = await params
        const json = await request.json()
        const { name, role, isApproved, isBlocked } = json

        // Prevent non-SUPER_ADMIN from modifying SUPER_ADMIN users
        const targetUser = await prisma.user.findUnique({
            where: { id },
            select: { role: true, email: true }
        })

        if (!targetUser) {
            return NextResponse.json({ error: "User not found" }, { status: 404 })
        }

        if (targetUser.role === 'SUPER_ADMIN' && currentRole !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: "Cannot modify SUPER_ADMIN user" }, { status: 403 })
        }

        // Build update data
        const data: Record<string, unknown> = {}
        if (name !== undefined) data.name = name
        if (role !== undefined) {
            // ADMIN cannot promote to SUPER_ADMIN
            if (role === 'SUPER_ADMIN' && currentRole !== 'SUPER_ADMIN') {
                return NextResponse.json({ error: "Cannot assign SUPER_ADMIN role" }, { status: 403 })
            }
            data.role = role
        }
        if (isApproved !== undefined) data.isApproved = isApproved
        if (isBlocked !== undefined) data.isBlocked = isBlocked

        const updatedUser = await prisma.user.update({
            where: { id },
            data,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                isApproved: true,
                isBlocked: true
            }
        })

        // Log activity
        await logActivity(
            (session.user as { id?: string }).id || '',
            'UPDATE_USER',
            `Updated user ${targetUser.email}: ${JSON.stringify(json)}`
        )

        return NextResponse.json(updatedUser)
    } catch (error) {
        console.error('Failed to update user', error)
        return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
    }
}

// POST /api/users/[id] - Actions (reset-password)
export async function POST(request: NextRequest, { params }: RouteParams) {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const currentRole = (session.user as { role?: string }).role
    if (currentRole !== 'SUPER_ADMIN' && currentRole !== 'ADMIN') {
        return NextResponse.json({ error: "Forbidden - Admin access required" }, { status: 403 })
    }

    try {
        const { id } = await params
        const json = await request.json()
        const { action, newPassword } = json

        const targetUser = await prisma.user.findUnique({
            where: { id },
            select: { role: true, email: true }
        })

        if (!targetUser) {
            return NextResponse.json({ error: "User not found" }, { status: 404 })
        }

        if (targetUser.role === 'SUPER_ADMIN' && currentRole !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: "Cannot modify SUPER_ADMIN user" }, { status: 403 })
        }

        if (action === 'reset-password') {
            // Generate a random password or use provided one
            const password = newPassword || Math.random().toString(36).slice(-8)
            const hashedPassword = await hash(password, 10)

            await prisma.user.update({
                where: { id },
                data: { password: hashedPassword }
            })

            // Log activity
            await logActivity(
                (session.user as { id?: string }).id || '',
                'RESET_PASSWORD',
                `Reset password for user ${targetUser.email}`
            )

            return NextResponse.json({
                success: true,
                message: 'Password reset successfully',
                temporaryPassword: newPassword ? undefined : password // Only show if auto-generated
            })
        }

        return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    } catch (error) {
        console.error('Failed to perform action', error)
        return NextResponse.json({ error: "Failed to perform action" }, { status: 500 })
    }
}

