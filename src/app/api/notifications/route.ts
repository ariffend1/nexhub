import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '50')
    const filter = searchParams.get('filter') // 'unread' or undefined

    try {
        const whereClause: { userId: string; isRead?: boolean } = { userId: session.user.id }
        if (filter === 'unread') {
            whereClause.isRead = false
        }

        const notifications = await prisma.notification.findMany({
            where: whereClause,
            orderBy: { createdAt: 'desc' },
            take: limit
        })
        return cachedResponse(notifications, { revalidate: 30 })
    } catch {
        return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const json = await request.json()
        const { id } = json

        if (id) {
            // Mark specific notification as read
            await prisma.notification.update({
                where: { id, userId: session.user.id },
                data: { isRead: true }
            })
        } else {
            // Mark all as read
            await prisma.notification.updateMany({
                where: { userId: session.user.id, isRead: false },
                data: { isRead: true }
            })
        }

        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: 'Failed to update notification' }, { status: 500 })
    }
}

export async function DELETE(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (id) {
            await prisma.notification.delete({
                where: { id, userId: session.user.id }
            })
        } else {
            // Clear all
            await prisma.notification.deleteMany({
                where: { userId: session.user.id }
            })
        }

        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: 'Failed to delete notification' }, { status: 500 })
    }
}
