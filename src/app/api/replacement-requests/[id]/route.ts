import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

// GET: Get single replacement request
export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const replacementRequest = await prisma.replacementRequest.findUnique({
            where: { id: params.id },
            include: {
                asset: true,
                ticket: { select: { id: true, ticketNumber: true, title: true } },
                requestedBy: { select: { id: true, name: true, email: true } },
                approvedBy: { select: { id: true, name: true } },
                newAsset: true,
            }
        })

        if (!replacementRequest) {
            return NextResponse.json({ error: 'Permintaan tidak ditemukan' }, { status: 404 })
        }

        return NextResponse.json(replacementRequest)
    } catch (error) {
        console.error('Error fetching replacement request:', error)
        return NextResponse.json({ error: 'Gagal memuat data' }, { status: 500 })
    }
}

// PATCH: Update replacement request (approve/reject/complete)
export async function PATCH(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const body = await request.json()
        const { action, rejectionReason, newAssetId, notes } = body

        const existingRequest = await prisma.replacementRequest.findUnique({
            where: { id: params.id },
            include: { asset: true, requestedBy: true }
        })

        if (!existingRequest) {
            return NextResponse.json({ error: 'Permintaan tidak ditemukan' }, { status: 404 })
        }

        // Manager+ actions
        const managerRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
        const isManager = managerRoles.includes(session.user.role)

        if (action === 'APPROVE') {
            if (!isManager) {
                return NextResponse.json({ error: 'Hanya Manager yang bisa approve' }, { status: 403 })
            }
            if (existingRequest.status !== 'PENDING') {
                return NextResponse.json({ error: 'Hanya permintaan PENDING yang bisa di-approve' }, { status: 400 })
            }

            const updated = await prisma.replacementRequest.update({
                where: { id: params.id },
                data: {
                    status: 'APPROVED',
                    approvedById: session.user.id,
                    approvedAt: new Date(),
                    notes: notes || null,
                }
            })

            // Update asset status to indicate it's being replaced
            await prisma.asset.update({
                where: { id: existingRequest.assetId },
                data: { status: 'MAINTENANCE' } // Mark as in maintenance while being replaced
            })

            // Notify requester
            await prisma.notification.create({
                data: {
                    userId: existingRequest.requestedById,
                    title: 'Permintaan Disetujui',
                    message: `Permintaan penggantian ${existingRequest.requestNumber} telah disetujui`,
                    type: 'STATUS_CHANGE',
                }
            })

            return NextResponse.json(updated)
        }

        if (action === 'REJECT') {
            if (!isManager) {
                return NextResponse.json({ error: 'Hanya Manager yang bisa reject' }, { status: 403 })
            }
            if (existingRequest.status !== 'PENDING') {
                return NextResponse.json({ error: 'Hanya permintaan PENDING yang bisa di-reject' }, { status: 400 })
            }

            const updated = await prisma.replacementRequest.update({
                where: { id: params.id },
                data: {
                    status: 'REJECTED',
                    approvedById: session.user.id,
                    approvedAt: new Date(),
                    rejectionReason: rejectionReason || 'Ditolak oleh manager',
                }
            })

            // Notify requester
            await prisma.notification.create({
                data: {
                    userId: existingRequest.requestedById,
                    title: 'Permintaan Ditolak',
                    message: `Permintaan penggantian ${existingRequest.requestNumber} ditolak: ${rejectionReason || 'Tidak ada alasan'}`,
                    type: 'STATUS_CHANGE',
                }
            })

            return NextResponse.json(updated)
        }

        if (action === 'COMPLETE') {
            if (!isManager && session.user.role !== 'TECHNICIAN') {
                return NextResponse.json({ error: 'Hanya Teknisi/Manager yang bisa complete' }, { status: 403 })
            }
            if (existingRequest.status !== 'APPROVED') {
                return NextResponse.json({ error: 'Hanya permintaan APPROVED yang bisa di-complete' }, { status: 400 })
            }

            // Old asset marked as RETIRED
            await prisma.asset.update({
                where: { id: existingRequest.assetId },
                data: { status: 'RETIRED' }
            })

            // If new asset provided, mark as DEPLOYED
            if (newAssetId) {
                await prisma.asset.update({
                    where: { id: newAssetId },
                    data: { status: 'DEPLOYED' }
                })
            }

            const updated = await prisma.replacementRequest.update({
                where: { id: params.id },
                data: {
                    status: 'COMPLETED',
                    newAssetId: newAssetId || null,
                    completedAt: new Date(),
                    notes: notes || null,
                }
            })

            // Notify requester
            await prisma.notification.create({
                data: {
                    userId: existingRequest.requestedById,
                    title: 'Penggantian Selesai',
                    message: `Proses penggantian ${existingRequest.requestNumber} telah selesai`,
                    type: 'STATUS_CHANGE',
                }
            })

            return NextResponse.json(updated)
        }

        return NextResponse.json({ error: 'Action tidak valid' }, { status: 400 })
    } catch (error) {
        console.error('Error updating replacement request:', error)
        return NextResponse.json({ error: 'Gagal memperbarui permintaan' }, { status: 500 })
    }
}
