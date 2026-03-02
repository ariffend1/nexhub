import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextRequest, NextResponse } from "next/server"
import { hash, compare } from "bcryptjs"

export const dynamic = 'force-dynamic'

// GET /api/profile - Get current user's profile
export async function GET() {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const userId = (session.user as any).id

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                profilePhoto: true,
                createdAt: true
            }
        })

        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 })
        }

        return NextResponse.json(user)
    } catch {
        console.error('Failed to get profile')
        return NextResponse.json({ error: "Failed to get profile" }, { status: 500 })
    }
}

// PUT /api/profile - Update profile (name, photo, password)
export async function PUT(request: NextRequest) {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const json = await request.json()
        const { name, profilePhoto, currentPassword, newPassword } = json
        const userId = (session.user as any).id

        // If changing password, verify current password first
        if (newPassword && newPassword.trim() !== '') {
            if (!currentPassword) {
                return NextResponse.json({ error: "Current password is required" }, { status: 400 })
            }

            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { password: true }
            })

            if (!user) {
                return NextResponse.json({ error: "User not found" }, { status: 404 })
            }

            const isValid = await compare(currentPassword, user.password)
            if (!isValid) {
                return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 })
            }
        }

        const data: any = {}
        if (name !== undefined) data.name = name
        if (profilePhoto !== undefined) data.profilePhoto = profilePhoto
        if (newPassword && newPassword.trim() !== '') {
            data.password = await hash(newPassword, 10)
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                profilePhoto: true
            }
        })

        return NextResponse.json(updatedUser)
    } catch {
        console.error('Failed to update profile')
        return NextResponse.json({ error: "Failed to update profile" }, { status: 500 })
    }
}
