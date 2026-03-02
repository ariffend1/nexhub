import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import bcrypt from 'bcryptjs'

export const dynamic = 'force-dynamic'

export async function GET() {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const user = await prisma.user.findUnique({
            where: { email: session.user.email },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                phone: true,
                department: true,
                profilePhoto: true,
                telegramId: true,
                createdAt: true,
            }
        })

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 })
        }

        return NextResponse.json(user)
    } catch (error) {
        console.error('Failed to fetch profile:', error)
        return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 })
    }
}

export async function PATCH(req: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { name, phone, department, profilePhoto, telegramId, currentPassword, newPassword } = body

        const updateData: Record<string, unknown> = {}

        if (name !== undefined) updateData.name = name
        if (phone !== undefined) updateData.phone = phone
        if (department !== undefined) updateData.department = department
        if (profilePhoto !== undefined) updateData.profilePhoto = profilePhoto
        if (telegramId !== undefined) updateData.telegramId = telegramId

        // Handle password change
        if (newPassword) {
            if (!currentPassword) {
                return NextResponse.json({ error: 'Current password is required' }, { status: 400 })
            }

            const user = await prisma.user.findUnique({
                where: { email: session.user.email },
                select: { password: true }
            })

            if (!user) {
                return NextResponse.json({ error: 'User not found' }, { status: 404 })
            }

            const isValid = await bcrypt.compare(currentPassword, user.password)
            if (!isValid) {
                return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 })
            }

            updateData.password = await bcrypt.hash(newPassword, 12)
        }

        const updated = await prisma.user.update({
            where: { email: session.user.email },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                phone: true,
                department: true,
                profilePhoto: true,
                telegramId: true,
            }
        })

        return NextResponse.json(updated)
    } catch (error) {
        console.error('Failed to update profile:', error)
        return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 })
    }
}
