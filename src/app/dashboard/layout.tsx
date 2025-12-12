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
            <div className="flex h-screen bg-slate-100 print:bg-white">
                <div className="print:hidden">
                    <Sidebar />
                </div>
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="print:hidden">
                        <Header />
                    </div>
                    <main className="flex-1 overflow-y-auto p-8">
                        {children}
                    </main>
                </div>
            </div>
        </MaintenanceGuard>
    )
}
