import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { hash } from "bcrypt"

export async function PUT(request: Request) {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const json = await request.json()
        const { name, email, password } = json
        const userId = (session.user as any).id

        const data: any = { name, email }

        if (password && password.trim() !== '') {
            data.password = await hash(password, 10)
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data,
            select: {
                id: true,
                name: true,
                email: true,
                role: true
            }
        })

        return NextResponse.json(updatedUser)
    } catch (error) {
        return NextResponse.json({ error: "Failed to update profile" }, { status: 500 })
    }
}
