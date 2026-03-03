import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
    try {
        const { name, email, password } = await request.json()

        // Validate required fields
        if (!name || !email || !password) {
            return NextResponse.json(
                { error: 'Nama, email, dan password wajib diisi' },
                { status: 400 }
            )
        }

        // Validate password length
        if (password.length < 6) {
            return NextResponse.json(
                { error: 'Password minimal 6 karakter' },
                { status: 400 }
            )
        }

        // Check if email already exists
        const existingUser = await prisma.user.findUnique({
            where: { email }
        })

        if (existingUser) {
            return NextResponse.json(
                { error: 'Email sudah terdaftar' },
                { status: 400 }
            )
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10)

        // Create user with isApproved = false
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: 'EMPLOYEE', // Default role for new users
                isApproved: false, // Requires admin approval
            }
        })

        // Create notification for admins
        const admins = await prisma.user.findMany({
            where: {
                role: { in: ['ADMIN', 'SUPER_ADMIN'] },
                isApproved: true
            },
            select: { id: true }
        })

        // Notify all admins about new registration
        await prisma.notification.createMany({
            data: admins.map(admin => ({
                userId: admin.id,
                title: 'Pendaftaran User Baru',
                message: `${name} (${email}) telah mendaftar dan menunggu persetujuan.`,
                type: 'USER_REGISTERED',
                link: '/dashboard/settings?tab=users'
            }))
        })

        return NextResponse.json({
            message: 'Pendaftaran berhasil. Menunggu persetujuan Admin.',
            userId: user.id
        })

    } catch (error) {
        console.error('Registration error:', error)
        return NextResponse.json(
            { error: 'Terjadi kesalahan saat mendaftar' },
            { status: 500 }
        )
    }
}
