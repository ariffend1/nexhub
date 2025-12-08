import { prisma } from '@/lib/prisma'
import { Ticket, Users, Box, AlertTriangle, CheckCircle } from 'lucide-react'

async function getDashboardStats() {
    const totalTickets = await prisma.ticket.count()
    const openTickets = await prisma.ticket.count({ where: { status: 'OPEN' } })
    const totalAssets = await prisma.asset.count()
    const totalTasks = await prisma.task.count()

    const recentTickets = await prisma.ticket.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { reporter: true }
    })

    return { totalTickets, openTickets, totalAssets, totalTasks, recentTickets }
}

export default async function DashboardPage() {
    const stats = await getDashboardStats()

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
                <p className="text-slate-500">Overview of IT Operations</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Tickets"
                    value={stats.totalTickets}
                    icon={Ticket}
                    color="bg-blue-500"
                />
                <StatCard
                    title="Open Issues"
                    value={stats.openTickets}
                    icon={AlertTriangle}
                    color="bg-red-500"
                />
                <StatCard
                    title="Total Assets"
                    value={stats.totalAssets}
                    icon={Box}
                    color="bg-purple-500"
                />
                <StatCard
                    title="Active Tasks"
                    value={stats.totalTasks}
                    icon={CheckCircle}
                    color="bg-green-500"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Recent Tickets */}
                <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <h2 className="text-lg font-bold text-slate-900 mb-4">Recent Tickets</h2>
                    <div className="space-y-4">
                        {stats.recentTickets.length === 0 ? (
                            <p className="text-slate-500">No recent tickets.</p>
                        ) : (
                            stats.recentTickets.map((ticket) => (
                                <div key={ticket.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                                    <div className="flex items-center gap-4">
                                        <div className={`p-2 rounded-full ${ticket.priority === 'CRITICAL' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                                            <Ticket className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <h3 className="font-medium text-slate-900">{ticket.title}</h3>
                                            <p className="text-sm text-slate-500">Reported by {ticket.reporter.name}</p>
                                        </div>
                                    </div>
                                    <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white border border-slate-200 text-slate-600">
                                        {ticket.status}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Technician Status (Mockup) */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <h2 className="text-lg font-bold text-slate-900 mb-4">Technician Status</h2>
                    <div className="space-y-4">
                        {['John Doe', 'Jane Smith', 'Mike Johnson'].map((tech, i) => (
                            <div key={i} className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                                        {tech.charAt(0)}
                                    </div>
                                    <span className="text-sm font-medium text-slate-700">{tech}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className={`w-2 h-2 rounded-full ${i === 0 ? 'bg-red-500' : 'bg-green-500'}`} />
                                    <span className="text-xs text-slate-500">{i === 0 ? 'Busy' : 'Available'}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

function StatCard({ title, value, icon: Icon, color }: any) {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex items-center">
            <div className={`p-4 rounded-lg ${color} bg-opacity-10 mr-4`}>
                <Icon className={`w-6 h-6 ${color.replace('bg-', 'text-')}`} />
            </div>
            <div>
                <p className="text-sm text-slate-500 font-medium">{title}</p>
                <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
            </div>
        </div>
    )
}
