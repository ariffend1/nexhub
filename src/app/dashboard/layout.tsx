import { Sidebar } from '@/components/Sidebar'
import { Header } from '@/components/Header'
import MaintenanceGuard from '@/components/MaintenanceGuard'
import MobileBottomNav from '@/components/MobileBottomNav'
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister'
import PWAInstallPrompt from '@/components/PWAInstallPrompt'
import { ChatWidget } from '@/components/chat/ChatWidget'

import CommandPalette from '@/components/CommandPalette'

import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic'

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const session = await getServerSession(authOptions)

    if (!session) {
        redirect('/login')
    }

    try {
        const setting = await prisma.systemSetting.findUnique({
            where: { key: 'MAINTENANCE_MODE' }
        })

        if (setting?.value === 'true') {
            const role = session.user?.role
            const BYPASS_ROLES = ['ROOT', 'SUPER_ADMIN', 'ADMIN', 'MANAGER']
            if (!role || !BYPASS_ROLES.includes(role)) {
                redirect('/maintenance')
            }
        }
    } catch {
        // Fail open if database is unreachable to prevent layout crash
        console.error('Maintenance layout check failed')
    }

    return (
        <MaintenanceGuard>
            <CommandPalette />
            <ServiceWorkerRegister />
            <div className="flex h-screen bg-slate-100 print:bg-white">
                {/* Sidebar - hidden on mobile */}
                <div className="hidden md:block print:hidden">
                    <Sidebar />
                </div>
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="print:hidden">
                        <Header />
                    </div>
                    <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-4 md:pb-8">
                        {children}
                    </main>
                </div>
            </div>
            {/* Mobile Bottom Navigation */}
            <MobileBottomNav />
            {/* PWA Install Prompt */}
            <PWAInstallPrompt />
            {/* Chat Widget */}
            <ChatWidget />
        </MaintenanceGuard>
    )
}


