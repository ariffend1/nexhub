'use client'

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts'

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

export function TicketTrendChart({ data }: { data: TicketTrendData[] }) {
    if (!data || data.length === 0) {
        return (
            <div className="h-64 flex items-center justify-center text-slate-400">
                No trend data available
            </div>
        )
    }

    return (
        <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                />
                <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e2e8f0',
                        borderRadius: '12px',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                    }}
                />
                <Legend />
                <Line
                    type="monotone"
                    dataKey="tickets"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ fill: '#3b82f6', strokeWidth: 2 }}
                    name="Created"
                />
                <Line
                    type="monotone"
                    dataKey="resolved"
                    stroke="#22c55e"
                    strokeWidth={2}
                    dot={{ fill: '#22c55e', strokeWidth: 2 }}
                    name="Resolved"
                />
            </LineChart>
        </ResponsiveContainer>
    )
}

export function PriorityPieChart({ data }: { data: PriorityData[] }) {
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
                    >
                        {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip
                        contentStyle={{
                            backgroundColor: 'white',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px'
                        }}
                    />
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
                            <span className="text-slate-600">{item.name}</span>
                        </div>
                        <span className="font-bold text-slate-900">
                            {item.value} ({Math.round((item.value / total) * 100)}%)
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}

export function TechPerformanceChart({ data }: { data: TechPerformanceData[] }) {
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
                <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                />
                <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={75}
                />
                <Tooltip
                    contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #e2e8f0',
                        borderRadius: '8px'
                    }}
                />
                <Bar
                    dataKey="resolved"
                    fill="#8b5cf6"
                    radius={[0, 4, 4, 0]}
                    name="Tickets Resolved"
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
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Ticket Trends */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Ticket Trends (Last 7 Days)</h3>
                <TicketTrendChart data={ticketTrends || []} />
            </div>

            {/* Priority Distribution */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Priority Distribution</h3>
                <PriorityPieChart data={priorityDistribution || []} />
            </div>

            {/* Technician Performance */}
            <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Technician Performance</h3>
                <TechPerformanceChart data={techPerformance || []} />
            </div>
        </div>
    )
}
