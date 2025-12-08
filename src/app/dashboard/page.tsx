import { prisma } from '@/lib/prisma'
import { Ticket, Box, AlertTriangle, CheckCircle, Activity, BarChart3, Trophy, Plus, ClipboardList, CheckSquare, Clock } from 'lucide-react'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'

// --- Data Fetching ---

// --- Types ---

interface DashboardTicket {
    id: string
    title: string
    description: string
    status: string
    priority: string
    createdAt: Date
    updatedAt: Date
    reporter: { name: string | null }
    assignee?: { name: string | null } | null
}

interface DashboardTask {
    id: string
    title: string
    status: string
    priority: string
    dueDate: Date | null
}

interface ManagerStats {
    totalTickets: number
    openTickets: number
    resolvedTickets: number
    totalAssets: number
    ticketsByPriority: { priority: string; _count: { priority: number } }[]
    recentTickets: DashboardTicket[]
    technicianPerformance: { name: string; count: number }[]
}

interface TechnicianData {
    myTickets: DashboardTicket[]
    myTasks: DashboardTask[]
}

interface EmployeeData {
    myTickets: DashboardTicket[]
}

// --- Data Fetching ---

async function getManagerStats(): Promise<ManagerStats> {
    // 1. Basic Counts
    const totalTickets = await prisma.ticket.count()
    const openTickets = await prisma.ticket.count({ where: { status: 'OPEN' } })
    const resolvedTickets = await prisma.ticket.count({ where: { status: 'RESOLVED' } })
    const totalAssets = await prisma.asset.count()

    // 2. Priority Distribution
    const ticketsByPriority = await prisma.ticket.groupBy({
        by: ['priority'],
        _count: { priority: true }
    })

    // 3. Recent Activity
    const recentTickets = await prisma.ticket.findMany({
        take: 5,
        orderBy: { updatedAt: 'desc' },
        include: {
            reporter: { select: { name: true } },
            assignee: { select: { name: true } }
        }
    })

    // 4. Technician Performance (Top 5 by Resolved Tickets)
    const techStats = await prisma.ticket.groupBy({
        by: ['assigneeId'],
        where: {
            status: 'RESOLVED',
            assigneeId: { not: null }
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 5
    })

    // Fetch technician names
    const techIds = techStats.map((s: { assigneeId: string | null }) => s.assigneeId).filter((id: string | null): id is string => id !== null)
    const technicians = await prisma.user.findMany({
        where: { id: { in: techIds } },
        select: { id: true, name: true }
    })

    const technicianPerformance = techStats.map((stat: { assigneeId: string | null; _count: { id: number } }) => {
        const tech = technicians.find((t: { id: string; name: string | null }) => t.id === stat.assigneeId)
        return {
            name: tech?.name || 'Unknown',
            count: stat._count.id
        }
    })

    return {
        totalTickets,
        openTickets,
        resolvedTickets,
        totalAssets,
        ticketsByPriority,
        recentTickets: recentTickets as DashboardTicket[],
        technicianPerformance
    }
}

async function getTechnicianData(userId: string): Promise<TechnicianData> {
    const myTickets = await prisma.ticket.findMany({
        where: {
            assigneeId: userId,
            status: { not: 'CLOSED' }
        },
        orderBy: { updatedAt: 'desc' },
        include: { reporter: { select: { name: true } } }
    })

    const myTasks = await prisma.task.findMany({
        where: {
            assigneeId: userId,
            status: { not: 'DONE' }
        },
        orderBy: { dueDate: 'asc' }
    })

    return {
        myTickets: myTickets as DashboardTicket[],
        myTasks: myTasks as DashboardTask[]
    }
}

async function getEmployeeData(userId: string): Promise<EmployeeData> {
    const myTickets = await prisma.ticket.findMany({
        where: { reporterId: userId },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { reporter: { select: { name: true } } }
    })

    return { myTickets: myTickets as DashboardTicket[] }
}

// --- Main Page Component ---

export default async function DashboardPage() {
    const session = await getServerSession(authOptions)

    if (!session) {
        redirect('/login')
    }

    const role = session.user.role

    if (role === 'MANAGER') {
        const stats = await getManagerStats()
        return <ManagerDashboard stats={stats} />
    } else if (role === 'TECHNICIAN') {
        const data = await getTechnicianData(session.user.id)
        return <TechnicianDashboard data={data} />
    } else {
        const data = await getEmployeeData(session.user.id)
        return <EmployeeDashboard data={data} />
    }
}

// --- Role-Based Views ---

function ManagerDashboard({ stats }: { stats: ManagerStats }) {
    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Dashboard Manajer</h1>
                <p className="text-lg text-slate-500 mt-2">Ringkasan operasional dan performa tim IT.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Total Tiket" value={stats.totalTickets} icon={Ticket} color="bg-blue-500" />
                <StatCard title="Masalah Terbuka" value={stats.openTickets} icon={AlertTriangle} color="bg-red-500" />
                <StatCard title="Diselesaikan" value={stats.resolvedTickets} icon={CheckCircle} color="bg-green-500" />
                <StatCard title="Total Aset" value={stats.totalAssets} icon={Box} color="bg-purple-500" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content Column */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Recent Activity */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center">
                                <Activity className="w-5 h-5 mr-2 text-slate-400" />
                                Aktivitas Terbaru
                            </h2>
                        </div>
                        <div className="space-y-4">
                            {stats.recentTickets.length === 0 ? (
                                <p className="text-slate-500">Belum ada aktivitas.</p>
                            ) : (
                                stats.recentTickets.map((ticket) => (
                                    <div key={ticket.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className={`p-2 rounded-full ${ticket.priority === 'CRITICAL' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                                                <Ticket className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h3 className="font-medium text-slate-900">{ticket.title}</h3>
                                                <p className="text-sm text-slate-500">
                                                    {ticket.assignee ? `Ditugaskan ke ${ticket.assignee.name}` : `Dilaporkan oleh ${ticket.reporter.name}`}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${ticket.status === 'OPEN' ? 'bg-blue-50 text-blue-600 border-blue-200' :
                                                ticket.status === 'RESOLVED' ? 'bg-green-50 text-green-600 border-green-200' :
                                                    'bg-slate-50 text-slate-600 border-slate-200'
                                                }`}>
                                                {ticket.status}
                                            </span>
                                            <p className="text-xs text-slate-400 mt-1">
                                                {new Date(ticket.updatedAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                {/* Sidebar Column */}
                <div className="space-y-8">
                    {/* Priority Distribution */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                            <BarChart3 className="w-5 h-5 mr-2 text-slate-400" />
                            Statistik Prioritas
                        </h2>
                        <div className="space-y-3">
                            {stats.ticketsByPriority.map((item) => (
                                <div key={item.priority} className="flex items-center justify-between">
                                    <span className={`text-sm font-medium ${item.priority === 'CRITICAL' ? 'text-red-600' :
                                        item.priority === 'HIGH' ? 'text-orange-600' :
                                            'text-slate-600'
                                        }`}>
                                        {item.priority}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${item.priority === 'CRITICAL' ? 'bg-red-500' :
                                                    item.priority === 'HIGH' ? 'bg-orange-500' :
                                                        'bg-blue-500'
                                                    }`}
                                                style={{ width: `${(item._count.priority / stats.totalTickets) * 100}%` }}
                                            />
                                        </div>
                                        <span className="text-sm font-bold text-slate-900">{item._count.priority}</span>
                                    </div>
                                </div>
                            ))}
                            {stats.ticketsByPriority.length === 0 && <p className="text-slate-500 text-sm">Tidak ada data.</p>}
                        </div>
                    </div>

                    {/* Technician Leaderboard */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
                            <Trophy className="w-5 h-5 mr-2 text-yellow-500" />
                            Teknisi Terbaik
                        </h2>
                        <div className="space-y-4">
                            {stats.technicianPerformance.length === 0 ? (
                                <p className="text-slate-500 text-sm">Belum ada tiket selesai.</p>
                            ) : (
                                stats.technicianPerformance.map((tech, index) => (
                                    <div key={index} className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${index === 0 ? 'bg-yellow-100 text-yellow-700' :
                                                index === 1 ? 'bg-slate-100 text-slate-700' :
                                                    'bg-orange-50 text-orange-700'
                                                }`}>
                                                {index + 1}
                                            </div>
                                            <span className="text-sm font-medium text-slate-700">{tech.name}</span>
                                        </div>
                                        <span className="text-sm font-bold text-green-600">{tech.count} Selesai</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

function TechnicianDashboard({ data }: { data: TechnicianData }) {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">Dashboard Teknisi</h1>
                <p className="text-slate-500">Tugas dan Tiket Anda hari ini</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Active Tickets */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center">
                            <Ticket className="w-5 h-5 mr-2 text-blue-500" />
                            Tiket Aktif ({data.myTickets.length})
                        </h2>
                        <Link href="/dashboard/tickets" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                            Lihat Semua
                        </Link>
                    </div>
                    <div className="space-y-4">
                        {data.myTickets.length === 0 ? (
                            <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                <p>Tidak ada tiket aktif.</p>
                            </div>
                        ) : (
                            data.myTickets.map((ticket) => (
                                <div key={ticket.id} className="p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-blue-200 transition-colors">
                                    <div className="flex justify-between items-start mb-2">
                                        <span className={`px-2 py-1 text-[10px] font-bold rounded uppercase ${ticket.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                                            {ticket.priority}
                                        </span>
                                        <span className="text-xs text-slate-400">{new Date(ticket.updatedAt).toLocaleDateString()}</span>
                                    </div>
                                    <h3 className="font-semibold text-slate-900 mb-1">{ticket.title}</h3>
                                    <p className="text-sm text-slate-500 mb-3 line-clamp-2">{ticket.description}</p>
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-slate-500">Pelapor: {ticket.reporter.name}</span>
                                        <span className="font-medium text-blue-600">{ticket.status}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* My Tasks */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center">
                            <ClipboardList className="w-5 h-5 mr-2 text-purple-500" />
                            Tugas Saya ({data.myTasks.length})
                        </h2>
                        <Link href="/dashboard/tasks" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                            Lihat Semua
                        </Link>
                    </div>
                    <div className="space-y-4">
                        {data.myTasks.length === 0 ? (
                            <div className="text-center py-8 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                <p>Tidak ada tugas pending.</p>
                            </div>
                        ) : (
                            data.myTasks.map((task) => (
                                <div key={task.id} className="flex items-start p-3 bg-slate-50 rounded-lg border border-slate-100">
                                    <div className={`mt-1 w-2 h-2 rounded-full mr-3 flex-shrink-0 ${task.priority === 'HIGH' ? 'bg-red-500' : 'bg-blue-500'}`} />
                                    <div className="flex-1">
                                        <h3 className="text-sm font-medium text-slate-900">{task.title}</h3>
                                        {task.dueDate && (
                                            <div className="flex items-center mt-1 text-xs text-slate-500">
                                                <Clock className="w-3 h-3 mr-1" />
                                                {new Date(task.dueDate).toLocaleDateString()}
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-xs font-medium px-2 py-1 bg-white border border-slate-200 rounded text-slate-600">
                                        {task.status}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

function EmployeeDashboard({ data }: { data: EmployeeData }) {
    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900">Halo, Apa kabar?</h1>
                    <p className="text-slate-500">Laporkan masalah IT atau cek status tiket Anda.</p>
                </div>
                <Link href="/dashboard/tickets" className="px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 flex items-center shadow-lg shadow-blue-500/30 transition-all">
                    <Plus className="w-5 h-5 mr-2" />
                    Buat Tiket Baru
                </Link>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
                <h2 className="text-xl font-bold text-slate-900 mb-6 flex items-center">
                    <Ticket className="w-6 h-6 mr-3 text-blue-500" />
                    Tiket Saya ({data.myTickets.length})
                </h2>

                {data.myTickets.length === 0 ? (
                    <div className="text-center py-12">
                        <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckSquare className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-medium text-slate-900">Tidak ada tiket</h3>
                        <p className="text-slate-500 mt-1">Anda belum melaporkan masalah apapun.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {data.myTickets.map((ticket) => (
                            <div key={ticket.id} className="group p-5 bg-slate-50 rounded-2xl border border-slate-100 hover:border-blue-200 hover:shadow-md transition-all">
                                <div className="flex justify-between items-start mb-4">
                                    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg uppercase tracking-wide ${ticket.status === 'RESOLVED' ? 'bg-green-100 text-green-700' :
                                        ticket.status === 'OPEN' ? 'bg-blue-100 text-blue-700' :
                                            'bg-slate-200 text-slate-700'
                                        }`}>
                                        {ticket.status}
                                    </span>
                                    <span className="text-xs text-slate-400 font-medium">{new Date(ticket.createdAt).toLocaleDateString()}</span>
                                </div>
                                <h3 className="font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">{ticket.title}</h3>
                                <p className="text-sm text-slate-500 line-clamp-2 mb-4">{ticket.description}</p>
                                <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
                                    <span className="text-xs text-slate-400">ID: #{ticket.id.slice(0, 8)}</span>
                                    <Link href={`/dashboard/tickets?id=${ticket.id}`} className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                                        Lihat Detail &rarr;
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}

function StatCard({ title, value, icon: Icon, color }: any) {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex items-center hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group">
            <div className={`p-4 rounded-2xl ${color} bg-opacity-10 group-hover:bg-opacity-20 transition-all mr-5`}>
                <Icon className={`w-7 h-7 ${color.replace('bg-', 'text-')}`} />
            </div>
            <div>
                <p className="text-sm text-slate-500 font-medium mb-1 tracking-wide uppercase">{title}</p>
                <h3 className="text-3xl font-bold text-slate-900 tracking-tight">{value}</h3>
            </div>
        </div>
    )
}
