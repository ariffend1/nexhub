'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, Area, AreaChart } from 'recharts'
import { useTheme } from 'next-themes'

interface TicketTrendData {
    name: string
    tickets: number
    resolved: number
}

interface PriorityData {
    name: string
    value: number
    color: string
}

interface TechPerformanceData {
    name: string
    resolved: number
}

interface DashboardChartsProps {
    ticketTrends?: TicketTrendData[]
    priorityDistribution?: PriorityData[]
    techPerformance?: TechPerformanceData[]
}

const PRIORITY_COLORS = {
    CRITICAL: '#ef4444',
    HIGH: '#f97316',
    MEDIUM: '#3b82f6',
    LOW: '#22c55e'
}

// Custom tooltip component with dark mode support
function CustomTooltip({ active, payload, label, theme }: { active?: boolean; payload?: Array<{ value: number; name: string; color: string }>; label?: string; theme?: string }) {
    if (!active || !payload) return null

    const isDark = theme === 'dark'

    return (
        <div className={`px-3 py-2 rounded-lg shadow-lg border ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <p className="text-xs font-bold mb-1">{label}</p>
            {payload.map((entry, index) => (
                <p key={index} className="text-xs" style={{ color: entry.color }}>
                    {entry.name}: <span className="font-bold">{entry.value}</span>
                </p>
            ))}
        </div>
    )
}

export function TicketTrendChart({ data }: { data: TicketTrendData[] }) {
    const { theme } = useTheme()
    const isDark = theme === 'dark'

    if (!data || data.length === 0) {
        return (
            <div className="h-64 flex items-center justify-center text-slate-400">
                No trend data available
            </div>
        )
    }

    return (
        <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <defs>
                    <linearGradient id="ticketGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="resolvedGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                </defs>
                <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }}
                    axisLine={{ stroke: isDark ? '#334155' : '#e2e8f0' }}
                    tickLine={false}
                />
                <YAxis
                    tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                />
                <Tooltip content={<CustomTooltip theme={theme} />} />
                <Legend />
                <Area
                    type="monotone"
                    dataKey="tickets"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    fill="url(#ticketGradient)"
                    name="Created"
                    animationDuration={1000}
                    animationEasing="ease-out"
                />
                <Area
                    type="monotone"
                    dataKey="resolved"
                    stroke="#22c55e"
                    strokeWidth={2}
                    fill="url(#resolvedGradient)"
                    name="Resolved"
                    animationDuration={1200}
                    animationEasing="ease-out"
                />
            </AreaChart>
        </ResponsiveContainer>
    )
}

export function PriorityPieChart({ data }: { data: PriorityData[] }) {
    const { theme } = useTheme()
    const isDark = theme === 'dark'

    if (!data || data.length === 0) {
        return (
            <div className="h-64 flex items-center justify-center text-slate-400">
                No priority data available
            </div>
        )
    }

    const chartData = data.map(item => ({
        ...item,
        color: PRIORITY_COLORS[item.name as keyof typeof PRIORITY_COLORS] || '#94a3b8'
    }))

    const total = chartData.reduce((sum, item) => sum + item.value, 0)

    return (
        <div className="flex items-center gap-4">
            <ResponsiveContainer width="60%" height={200}>
                <PieChart>
                    <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        dataKey="value"
                        paddingAngle={2}
                        animationDuration={1000}
                        animationEasing="ease-out"
                    >
                        {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip theme={theme} />} />
                </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2">
                {chartData.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                            <div
                                className="w-3 h-3 rounded-full"
                                style={{ backgroundColor: item.color }}
                            />
                            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>{item.name}</span>
                        </div>
                        <span className={`font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                            {item.value} ({Math.round((item.value / total) * 100)}%)
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}

export function TechPerformanceChart({ data }: { data: TechPerformanceData[] }) {
    const { theme } = useTheme()
    const isDark = theme === 'dark'

    if (!data || data.length === 0) {
        return (
            <div className="h-64 flex items-center justify-center text-slate-400">
                No performance data available
            </div>
        )
    }

    return (
        <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 80, bottom: 5 }}>
                <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#a78bfa" />
                    </linearGradient>
                </defs>
                <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }}
                    axisLine={{ stroke: isDark ? '#334155' : '#e2e8f0' }}
                    tickLine={false}
                />
                <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11, fill: isDark ? '#94a3b8' : '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={75}
                />
                <Tooltip content={<CustomTooltip theme={theme} />} />
                <Bar
                    dataKey="resolved"
                    fill="url(#barGradient)"
                    radius={[0, 6, 6, 0]}
                    name="Tickets Resolved"
                    animationDuration={1000}
                    animationEasing="ease-out"
                />
            </BarChart>
        </ResponsiveContainer>
    )
}

export default function DashboardCharts({
    ticketTrends,
    priorityDistribution,
    techPerformance
}: DashboardChartsProps) {
    const { theme } = useTheme()
    const isDark = theme === 'dark'

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Ticket Trends */}
            <div className={`rounded-2xl shadow-sm border p-6 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Ticket Trends (Last 7 Days)</h3>
                <TicketTrendChart data={ticketTrends || []} />
            </div>

            {/* Priority Distribution */}
            <div className={`rounded-2xl shadow-sm border p-6 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Priority Distribution</h3>
                <PriorityPieChart data={priorityDistribution || []} />
            </div>

            {/* Technician Performance */}
            <div className={`lg:col-span-2 rounded-2xl shadow-sm border p-6 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <h3 className={`text-lg font-bold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Technician Performance</h3>
                <TechPerformanceChart data={techPerformance || []} />
            </div>
        </div>
    )
}

