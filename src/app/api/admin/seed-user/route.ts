import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export const dynamic = 'force-dynamic'

// POST: Seed admin user for production
export async function POST() {
    try {
        const hashedPassword = await bcrypt.hash('admin123', 10)

        const admin = await prisma.user.upsert({
            where: { email: 'admin@nexhub.id' },
            update: {
                password: hashedPassword,
                isApproved: true,
                role: 'SUPER_ADMIN'
            },
            create: {
                email: 'admin@nexhub.id',
                name: 'System Administrator',
                password: hashedPassword,
                role: 'SUPER_ADMIN',
                isApproved: true,
                department: 'IT'
            }
        })

        return NextResponse.json({
            success: true,
            message: 'Admin user created/updated',
            user: {
                id: admin.id,
                email: admin.email,
                name: admin.name,
                role: admin.role
            }
        })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        console.error('Seed admin failed:', error)
        return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
    }
}

// GET: Check if admin exists
export async function GET() {
    try {
        const admin = await prisma.user.findUnique({
            where: { email: 'admin@nexhub.id' },
            select: { id: true, email: true, name: true, role: true, isApproved: true }
        })

        return NextResponse.json({
            exists: !!admin,
            user: admin
        })
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
    }
}
