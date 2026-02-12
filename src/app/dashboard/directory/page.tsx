
import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import DirectoryTable from "@/components/directory/DirectoryTable"

export const metadata: Metadata = {
    title: 'IT Directory | NexHub',
    description: 'Network Map & Phone Extensions',
}

export default async function DirectoryPage() {
    const session = await getServerSession(authOptions)
    const userRole = session?.user?.role || 'EMPLOYEE'

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-2">
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">IT Directory</h1>
                <p className="text-slate-500">
                    Quick lookup for IP Addresses, Phone Extensions, and Network Accounts.
                </p>
            </div>

            <DirectoryTable userRole={userRole} />
        </div>
    )
}
