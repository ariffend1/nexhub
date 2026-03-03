
import { NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: ticketId } = await params
        const formData = await request.formData()
        const file = formData.get('file') as File

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
        }

        // Validate ticket existence
        const ticket = await prisma.ticket.findUnique({
            where: { id: ticketId }
        })

        if (!ticket) {
            return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
        }

        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        // Create unique filename
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
        const filename = `${uniqueSuffix}-${file.name.replace(/\s+/g, '-')}`

        // Ensure upload directory exists
        const uploadDir = join(process.cwd(), 'public', 'uploads')
        await mkdir(uploadDir, { recursive: true })

        // Save file
        const filepath = join(uploadDir, filename)
        await writeFile(filepath, buffer)

        // Save attachment record to database
        const attachment = await prisma.attachment.create({
            data: {
                fileName: file.name,
                fileUrl: `/uploads/${filename}`,
                fileType: file.type,
                fileSize: file.size,
                ticketId: ticketId
            }
        })

        return NextResponse.json(attachment)

    } catch (error) {
        console.error('Upload failed:', error)
        return NextResponse.json({ error: 'Upload failed' }, { status: 500 })
    }
}

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: ticketId } = await params
        const attachments = await prisma.attachment.findMany({
            where: { ticketId },
            orderBy: { uploadedAt: 'desc' }
        })
        return NextResponse.json(attachments)
    } catch {
        return NextResponse.json({ error: 'Failed to fetch attachments' }, { status: 500 })
    }
}

