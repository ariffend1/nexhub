import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { headers } from 'next/headers'

export default async function MaintenanceCheck({ children }: { children: React.ReactNode }) {
    // Skip static build execution to avoid breaking /_not-found which strictly requires static data collection
    if (process.env.npm_lifecycle_event === 'build') {
        return <>{children}</>
    }

    // Skip check for maintenance page itself to avoid infinite loop
    let pathname = ''
    try {
        const headersList = await headers()
        pathname = headersList.get('x-invoke-path') || ''
    } catch {
        // Fallback for missing headers context
    }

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
    } catch {
        // Fail open if DB is unreachable, or handle gracefully
        console.error('Maintenance check failed:')
    }

    return <>{children}</>
}
