import { Sidebar } from '@/components/Sidebar'
import { Header } from '@/components/Header'
import MaintenanceGuard from '@/components/MaintenanceGuard'

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <MaintenanceGuard>
            <div className="flex h-screen bg-slate-100">
                <Sidebar />
                <div className="flex-1 flex flex-col overflow-hidden">
                    <Header />
                    <main className="flex-1 overflow-y-auto p-8">
                        {children}
                    </main>
                </div>
            </div>
        </MaintenanceGuard>
    )
}
