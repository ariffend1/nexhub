import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { cachedResponse } from '@/lib/cache-response'
import dayjs from 'dayjs'

export const dynamic = 'force-dynamic'

// GET: List maintenance schedules (with upcoming filter)
export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const assetId = searchParams.get('assetId')
        const upcoming = searchParams.get('upcoming') === 'true'
        const days = parseInt(searchParams.get('days') || '30')

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const where: Record<string, any> = {
            isActive: true
        }

        if (assetId) {
            where.assetId = assetId
        }

        if (upcoming) {
            where.scheduledDate = {
                // Include everything from the past (overdue) up to X days in the future
                lte: dayjs().add(days, 'day').toDate()
            }
            // Only show unperformed ones
            where.lastPerformed = null
        }

        const schedules = await prisma.maintenanceSchedule.findMany({
            where,
            include: {
                asset: {
                    select: { id: true, name: true, serialNumber: true, location: true }
                }
            },
            orderBy: { scheduledDate: 'asc' }
        })

        return cachedResponse(schedules, { revalidate: 60 })
    } catch (error) {
        console.error('Failed to fetch maintenance schedules:', error)
        return NextResponse.json({ error: 'Failed to fetch schedules' }, { status: 500 })
    }
}

// POST: Create maintenance schedule
export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Only TECHNICIAN, MANAGER, SUPER_ADMIN can create
        if (!['TECHNICIAN', 'MANAGER', 'SUPER_ADMIN'].includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
        }

        const body = await request.json()
        const { assetId, title, description, frequency, scheduledDate, notifyDaysBefore } = body

        if (!assetId || !title || !frequency || !scheduledDate) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const schedule = await prisma.maintenanceSchedule.create({
            data: {
                assetId,
                title,
                description: description || null,
                frequency,
                scheduledDate: new Date(scheduledDate),
                notifyDaysBefore: notifyDaysBefore || 7
            },
            include: {
                asset: {
                    select: { name: true }
                }
            }
        })

        return NextResponse.json(schedule)
    } catch (error) {
        console.error('Failed to create maintenance schedule:', error)
        return NextResponse.json({ error: 'Failed to create schedule' }, { status: 500 })
    }
}

// PATCH: Update or mark as performed
export async function PATCH(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { id, action, ...updateData } = body

        if (!id) {
            return NextResponse.json({ error: 'Schedule ID required' }, { status: 400 })
        }

        // Handle mark as performed
        if (action === 'PERFORM') {
            const schedule = await prisma.maintenanceSchedule.findUnique({
                where: { id }
            })

            if (!schedule) {
                return NextResponse.json({ error: 'Schedule not found' }, { status: 404 })
            }

            // Calculate next scheduled date based on frequency
            let nextDate = dayjs(schedule.scheduledDate)
            switch (schedule.frequency) {
                case 'WEEKLY':
                    nextDate = nextDate.add(1, 'week')
                    break
                case 'MONTHLY':
                    nextDate = nextDate.add(1, 'month')
                    break
                case 'QUARTERLY':
                    nextDate = nextDate.add(3, 'month')
                    break
                case 'YEARLY':
                    nextDate = nextDate.add(1, 'year')
                    break
                case 'ONCE':
                    // Deactivate one-time schedules
                    await prisma.maintenanceSchedule.update({
                        where: { id },
                        data: {
                            lastPerformed: new Date(),
                            isActive: false
                        }
                    })
                    return NextResponse.json({ success: true, message: 'Maintenance completed' })
            }

            // Update with new scheduled date
            const updated = await prisma.maintenanceSchedule.update({
                where: { id },
                data: {
                    lastPerformed: new Date(),
                    scheduledDate: nextDate.toDate()
                }
            })

            // Update asset's last maintenance date
            await prisma.asset.update({
                where: { id: schedule.assetId },
                data: {
                    lastMaintenanceDate: new Date(),
                    nextMaintenanceDate: nextDate.toDate()
                }
            })

            return NextResponse.json(updated)
        }

        // Regular update
        const updated = await prisma.maintenanceSchedule.update({
            where: { id },
            data: updateData
        })

        return NextResponse.json(updated)
    } catch (error) {
        console.error('Failed to update maintenance schedule:', error)
        return NextResponse.json({ error: 'Failed to update schedule' }, { status: 500 })
    }
}

// DELETE: Remove schedule
export async function DELETE(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const id = searchParams.get('id')

        if (!id) {
            return NextResponse.json({ error: 'Schedule ID required' }, { status: 400 })
        }

        await prisma.maintenanceSchedule.delete({
            where: { id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Failed to delete maintenance schedule:', error)
        return NextResponse.json({ error: 'Failed to delete schedule' }, { status: 500 })
    }
}
