import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { headers } from 'next/headers'

export default async function MaintenanceCheck({ children }: { children: React.ReactNode }) {
    // Skip check for maintenance page itself to avoid infinite loop
    const headersList = await headers()
    const pathname = headersList.get('x-invoke-path') || ''

    if (pathname === '/maintenance' || pathname.startsWith('/api') || pathname === '/login') {
        return <>{children}</>
    }

    try {
        const setting = await prisma.systemSetting.findUnique({
            where: { key: 'MAINTENANCE_MODE' }
        })

        if (setting?.value === 'true') {
            const session = await getServerSession(authOptions)
            // Allow Manager to bypass maintenance
            if (session?.user?.role !== 'MANAGER') {
                redirect('/maintenance')
            }
        }
    } catch (error) {
        // Fail open if DB is unreachable, or handle gracefully
        console.error('Maintenance check failed:', error)
    }

    return <>{children}</>
}
