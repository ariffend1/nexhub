import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { logActivity } from '@/lib/audit'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'MANAGER') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
        const tickets = await prisma.ticket.findMany({
            include: {
                reporter: { select: { name: true, email: true } },
                assignee: { select: { name: true, email: true } },
                asset: { select: { name: true, serialNumber: true } }
            },
            orderBy: { createdAt: 'desc' }
        })

        const { searchParams } = new URL(request.url)
        const format = searchParams.get('format')

        if (format === 'json') {
            return NextResponse.json(tickets)
        }

        // Define CSV headers
        const headers = [
            'ID',
            'Title',
            'Description',
            'Status',
            'Priority',
            'Reporter',
            'Assignee',
            'Asset',
            'Created At',
            'Updated At'
        ].join(',')

        // Map data to CSV rows
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const rows = tickets.map((t: any) => [
            t.id,
            `"${t.title.replace(/"/g, '""')}"`, // Escape quotes
            `"${t.description.replace(/"/g, '""')}"`,
            t.status,
            t.priority,
            t.reporter.name,
            t.assignee?.name || 'Unassigned',
            t.asset ? `${t.asset.name} (${t.asset.serialNumber})` : 'N/A',
            t.createdAt.toISOString(),
            t.updatedAt.toISOString()
        ].join(','))

        const csvContent = [headers, ...rows].join('\n')

        return new NextResponse(csvContent, {
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': `attachment; filename="tickets_report_${new Date().toISOString().split('T')[0]}.csv"`
            }
        })
    } catch {
        console.error('Export failed:')
        return NextResponse.json({ error: 'Failed to export data' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const allowedRoles = ['MANAGER', 'ADMIN', 'SUPER_ADMIN']
        if (!allowedRoles.includes(session.user.role as string)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        }

        const json = await request.json()
        const { reportType, format } = json

        if (!reportType || !format) {
            return NextResponse.json({ error: 'Report type and format are required' }, { status: 400 })
        }

        await logActivity(
            (session.user as any).id,
            'EXPORT_REPORT',
            `Exported ${reportType} report as ${format.toUpperCase()}`
        )

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Audit export log failed:', error)
        return NextResponse.json({ error: 'Failed to log export audit' }, { status: 500 })
    }
}
