import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.email) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const formData = await request.formData()
        const file = formData.get('file') as File | null

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 })
        }

        // Validate file type
        if (!file.type.startsWith('image/')) {
            return NextResponse.json({ error: 'File must be an image' }, { status: 400 })
        }

        // Validate file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            return NextResponse.json({ error: 'File size must be under 5MB' }, { status: 400 })
        }

        // Get user
        const user = await prisma.user.findUnique({
            where: { email: session.user.email }
        })

        if (!user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 })
        }

        // Create uploads directory if it doesn't exist
        const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'profiles')
        await mkdir(uploadsDir, { recursive: true })

        // Generate unique filename
        const ext = file.name.split('.').pop()
        const filename = `${user.id}-${Date.now()}.${ext}`
        const filepath = path.join(uploadsDir, filename)

        // Write file
        const bytes = await file.arrayBuffer()
        await writeFile(filepath, Buffer.from(bytes))

        // Update user profile photo URL
        const photoUrl = `/uploads/profiles/${filename}`
        await prisma.user.update({
            where: { id: user.id },
            data: { profilePhoto: photoUrl }
        })

        return NextResponse.json({
            success: true,
            photoUrl
        })

    } catch {
        console.error('Profile photo upload error:')
        return NextResponse.json({ error: 'Failed to upload photo' }, { status: 500 })
    }
}
