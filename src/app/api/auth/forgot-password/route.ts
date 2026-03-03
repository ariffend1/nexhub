
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendEmail } from '@/lib/email'
import crypto from 'crypto'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
    try {
        const { email } = await request.json()

        if (!email) {
            return NextResponse.json({ error: 'Email is required' }, { status: 400 })
        }

        const user = await prisma.user.findUnique({ where: { email } })

        if (!user) {
            // Return success even if user not found to prevent enumeration attacks
            return NextResponse.json({ success: true, message: 'If that email exists, we sent a link.' })
        }

        // Generate Token
        const resetToken = crypto.randomBytes(32).toString('hex')
        const resetTokenExpiry = new Date(Date.now() + 3600000) // 1 hour from now

        // Save to DB
        await prisma.user.update({
            where: { id: user.id },
            data: {
                resetToken,
                resetTokenExpiry
            }
        })

        // Send Email
        const resetLink = `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/auth/reset-password?token=${resetToken}`

        await sendEmail({
            to: user.email,
            subject: '[NexHub] Reset Your Password',
            html: `
        <p>Hi ${user.name || 'User'},</p>
        <p>You requested a password reset. Click the link below to set a new password:</p>
        <p><a href="${resetLink}">${resetLink}</a></p>
        <p>This link expires in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
      `
        })

        return NextResponse.json({ success: true, message: 'Reset link sent' })

    } catch {
        console.error('Forgot Password Error')
        return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
    }
}
