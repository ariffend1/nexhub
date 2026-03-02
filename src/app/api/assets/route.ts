import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'
import { pusherServer, PUSHER_CHANNELS } from '@/lib/pusher'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')
        const serial = searchParams.get('serial')

        const isManager = session?.user?.role === 'MANAGER' || session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN'

        // Lookup by ID
        if (id) {
            const asset = await prisma.asset.findUnique({
                where: { id }
            })
            if (!asset) return NextResponse.json({ error: 'Asset not found' }, { status: 404 })

            // Security: Unverified assets only visible to Managers or Creator
            if (!asset.isVerified && !isManager && asset.createdById !== (session?.user as any)?.id) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
            }

            return NextResponse.json(asset)
        }

        // Lookup by serial number
        if (serial) {
            const assets = await prisma.asset.findMany({
                where: {
                    AND: [
                        { OR: [{ serialNumber: { contains: serial, mode: 'insensitive' } }, { id: serial }] },
                        // Filter unverified unless Manager or Creator
                        isManager ? {} : { OR: [{ isVerified: true }, { createdById: (session?.user as any)?.id }] }
                    ]
                }
            })
            return NextResponse.json(assets)
        }

        const assets = await prisma.asset.findMany({
            where: isManager ? {} : {
                OR: [
                    { isVerified: true },
                    { createdById: (session?.user as any)?.id }
                ]
            },
            orderBy: { createdAt: 'desc' }
        })
        return cachedResponse(assets, { revalidate: 0 })
    } catch (error: any) {
        console.error('API Assets GET Error:', error)
        return NextResponse.json({ error: `Failed to fetch assets: ${error.message}` }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const json = await request.json()
        const user = session.user as any

        // Technicians create unverified assets
        const isTechnician = user.role === 'TECHNICIAN'
        const data = {
            ...json,
            isVerified: !isTechnician, // Auto-verify if not technician (Admin/Manager)
            createdById: user.id
        }

        const asset = await prisma.asset.create({ data })

        await logActivity(user.id, 'CREATE_ASSET',
            `Created asset ${asset.name} (Verified: ${asset.isVerified})`)

        // Real-time Dashboard Update
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'ASSET_CREATED',
            name: asset.name
        }).catch(err => console.error('Pusher trigger error:', err))

        return NextResponse.json(asset)
    } catch (error: any) {
        console.error('Asset Create Error:', error)
        return NextResponse.json({ error: `Failed to create asset: ${error.message}` }, { status: 500 })
    }
}

export async function PUT(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

        const json = await request.json()
        const { id, ...data } = json

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        const user = session.user as any
        const isManager = user.role === 'MANAGER' || user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'

        // If trying to verify, check permissions
        if (data.isVerified === true) {
            if (!isManager) {
                return NextResponse.json({ error: 'Only managers can verify assets' }, { status: 403 })
            }
            data.verifiedById = user.id
            data.verifiedAt = new Date()
        }

        const asset = await prisma.asset.update({
            where: { id },
            data
        })

        // Log activity
        await logActivity(user.id, data.isVerified === true ? 'VERIFY_ASSET' : 'UPDATE_ASSET',
            `${data.isVerified === true ? 'Verified' : 'Updated'} asset ${asset.name}`)

        // Real-time Dashboard Update
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'ASSET_UPDATED',
            name: asset.name
        }).catch(err => console.error('Pusher trigger error:', err))

        return NextResponse.json(asset)
    } catch (error: any) {
        console.error('Asset Update Error:', error)
        return NextResponse.json({ error: `Failed to update asset: ${error.message}` }, { status: 500 })
    }
}


export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 })

        const session = await getServerSession(authOptions)
        const user = session?.user as any
        const isManager = user?.role === 'MANAGER' || user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'

        if (!isManager) {
            return NextResponse.json({ error: 'Only managers can delete assets' }, { status: 403 })
        }

        const asset = await prisma.asset.delete({
            where: { id }
        })

        // Log activity
        await logActivity(user.id, 'DELETE_ASSET', `Deleted asset ${asset.name}`)

        // Real-time Dashboard Update
        await pusherServer.trigger(PUSHER_CHANNELS.DASHBOARD, 'dashboard-update', {
            type: 'ASSET_DELETED'
        }).catch(err => console.error('Pusher trigger error:', err))

        return NextResponse.json({ success: true })
    } catch {
        return NextResponse.json({ error: 'Failed to delete asset' }, { status: 500 })
    }
}
