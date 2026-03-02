'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { Activity, Server, Ticket, Loader2, Trophy } from 'lucide-react'

// Lazy load Recharts components (saves ~200KB initial bundle)
const PieChart = dynamic(() => import('recharts').then(mod => mod.PieChart), { ssr: false })
const Pie = dynamic(() => import('recharts').then(mod => mod.Pie), { ssr: false })
const Cell = dynamic(() => import('recharts').then(mod => mod.Cell), { ssr: false })
const BarChart = dynamic(() => import('recharts').then(mod => mod.BarChart), { ssr: false })
const Bar = dynamic(() => import('recharts').then(mod => mod.Bar), { ssr: false })
const AreaChart = dynamic(() => import('recharts').then(mod => mod.AreaChart), { ssr: false })
const Area = dynamic(() => import('recharts').then(mod => mod.Area), { ssr: false })
const XAxis = dynamic(() => import('recharts').then(mod => mod.XAxis), { ssr: false })
const YAxis = dynamic(() => import('recharts').then(mod => mod.YAxis), { ssr: false })
const CartesianGrid = dynamic(() => import('recharts').then(mod => mod.CartesianGrid), { ssr: false })
const Tooltip = dynamic(() => import('recharts').then(mod => mod.Tooltip), { ssr: false })
const Legend = dynamic(() => import('recharts').then(mod => mod.Legend), { ssr: false })
const ResponsiveContainer = dynamic(() => import('recharts').then(mod => mod.ResponsiveContainer), { ssr: false })

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8']
const PRIORITY_COLORS: Record<string, string> = {
    'CRITICAL': '#ef4444',
    'HIGH': '#f97316',
    'MEDIUM': '#3b82f6',
    'LOW': '#22c55e'
}

interface AnalyticsData {
    ticketStatus: { name: string; value: number }[]
    assetStatus: { name: string; value: number }[]
    ticketTrend: { date: string; count: number }[]
    // New enhanced data
    ticketTrends?: { name: string; tickets: number; resolved: number }[]
    priorityDistribution?: { name: string; value: number }[]
    techPerformance?: { name: string; resolved: number }[]
    summary?: {
        totalOpen: number
        totalResolved: number
        totalToday: number
        avgResponseTime: number
        avgResolutionTime: number
        slaAchievementRate: number
    }
}

interface AssetAnalyticsData {
    totalAssets: number
    totalValue: number
    statusDistribution: { name: string; value: number }[]
    categoryDistribution: { name: string; value: number }[]
    upcomingMaintenance: { id: string; title: string; date: string; assetName: string; assetSerial: string }[]
}

export default function AnalyticsPage() {
    const [data, setData] = useState<AnalyticsData | null>(null)
    const [assetData, setAssetData] = useState<AssetAnalyticsData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchAnalytics()
    }, [])

    async function fetchAnalytics() {
        try {
            // Try new enhanced analytics API first
            const [oldRes, newRes, assetRes] = await Promise.all([
                fetch('/api/analytics'),
                fetch('/api/dashboard/analytics'),
                fetch('/api/analytics/assets')
            ])

            const oldJson = await oldRes.json()
            const newJson = newRes.ok ? await newRes.json() : {}

            // Merge old and new data
            setData({
                ...oldJson,
                ticketTrends: newJson.ticketTrends,
                priorityDistribution: newJson.priorityDistribution,
                techPerformance: newJson.techPerformance,
                summary: newJson.summary
            })

            if (assetRes.ok) {
                setAssetData(await assetRes.json())
            }
        } catch {
            console.error('Failed to fetch analytics')
        } finally {
            setLoading(false)
        }
    }

    if (loading) return (
        <div className="p-8 text-center flex flex-col items-center justify-center min-h-[400px]">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-4" />
            <p className="text-slate-500">Loading analytics...</p>
        </div>
    )
    if (!data) return <div className="p-8 text-center text-red-500">Failed to load data</div>

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-slate-900">Analytics Dashboard</h1>
                <p className="text-slate-500 mt-1">Real-time insights into IT operations.</p>
            </div>

            {/* Asset Analytics Section */}
            {assetData && (
                <div className="space-y-6">
                    <h2 className="text-xl font-bold text-slate-800">Asset Overview</h2>

                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-500 text-sm mb-1">Total Asset Value</p>
                            <p className="text-2xl font-bold text-emerald-600">
                                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(assetData.totalValue)}
                            </p>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-500 text-sm mb-1">Total Active Assets</p>
                            <p className="text-2xl font-bold text-blue-600">{assetData.totalAssets}</p>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-500 text-sm mb-1">Maintenance Upcoming</p>
                            <p className="text-2xl font-bold text-amber-600">{assetData.upcomingMaintenance.length}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Asset Category Distribution */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <h3 className="text-lg font-bold text-slate-900 mb-4">Asset Categories</h3>
                            <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={assetData.categoryDistribution} layout="vertical" margin={{ left: 20 }}>
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                        <XAxis type="number" hide />
                                        <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 12 }} />
                                        <Tooltip />
                                        <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Count" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Upcoming Maintenance List */}
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <h3 className="text-lg font-bold text-slate-900 mb-4">Upcoming Maintenance</h3>
                            <div className="space-y-3">
                                {assetData.upcomingMaintenance.length === 0 ? (
                                    <p className="text-slate-500 text-center py-4">No working maintenance scheduled.</p>
                                ) : (
                                    assetData.upcomingMaintenance.map(m => (
                                        <div key={m.id} className="flex items-center justify-between p-3 bg-amber-50 rounded-lg border border-amber-100">
                                            <div>
                                                <p className="font-medium text-slate-800 text-sm">{m.title}</p>
                                                <p className="text-xs text-slate-500">{m.assetName} ({m.assetSerial})</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs font-bold text-amber-700">
                                                    {new Date(m.date).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' })}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Efficiency Metrics Section */}
            {data.summary && (
                <div className="space-y-6">
                    <h2 className="text-xl font-bold text-slate-800">Support Efficiency</h2>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-500 text-sm mb-1">Avg Response Time</p>
                            <p className="text-2xl font-bold text-indigo-600">{data.summary.avgResponseTime} hrs</p>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-500 text-sm mb-1">Avg Resolution Time</p>
                            <p className="text-2xl font-bold text-purple-600">{data.summary.avgResolutionTime} hrs</p>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-500 text-sm mb-1">Tickets Open</p>
                            <p className="text-2xl font-bold text-blue-600">{data.summary.totalOpen}</p>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-500 text-sm mb-1">Tickets Resolved (Today)</p>
                            <p className="text-2xl font-bold text-emerald-600">{data.summary.totalToday}</p>
                        </div>
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                            <p className="text-slate-500 text-sm mb-1">SLA Achievement Rate</p>
                            <p className="text-2xl font-bold text-orange-600">{data.summary.slaAchievementRate}%</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Resolution Performance Trend */}
                {data.ticketTrends && data.ticketTrends.length > 0 && (
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 md:col-span-2">
                        <div className="flex items-center mb-6">
                            <div className="p-2 bg-emerald-50 rounded-lg mr-3">
                                <Activity className="w-5 h-5 text-emerald-600" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">Support Velocity (Created vs Resolved)</h3>
                        </div>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={data.ticketTrends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend verticalAlign="top" height={36} />
                                    <Area type="monotone" dataKey="tickets" stroke="#3b82f6" fillOpacity={1} fill="url(#colorTickets)" name="New Tickets" />
                                    <Area type="monotone" dataKey="resolved" stroke="#10b981" fillOpacity={1} fill="url(#colorResolved)" name="Resolved Tickets" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}
                {/* Ticket Status */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <div className="flex items-center mb-6">
                        <div className="p-2 bg-blue-50 rounded-lg mr-3">
                            <Ticket className="w-5 h-5 text-blue-600" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">Ticket Status Distribution</h3>
                    </div>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data.ticketStatus}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {data.ticketStatus.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Asset Status */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <div className="flex items-center mb-6">
                        <div className="p-2 bg-green-50 rounded-lg mr-3">
                            <Server className="w-5 h-5 text-green-600" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">Asset Health</h3>
                    </div>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data.assetStatus}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    fill="#82ca9d"
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {data.assetStatus.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Ticket Trend */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 md:col-span-2">
                    <div className="flex items-center mb-6">
                        <div className="p-2 bg-purple-50 rounded-lg mr-3">
                            <Activity className="w-5 h-5 text-purple-600" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">Ticket Volume (Last 7 Days)</h3>
                    </div>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={data.ticketTrend}
                                margin={{
                                    top: 5,
                                    right: 30,
                                    left: 20,
                                    bottom: 5,
                                }}
                            >
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="date" />
                                <YAxis allowDecimals={false} />
                                <Tooltip cursor={{ fill: '#f8fafc' }} />
                                <Bar dataKey="count" fill="#8884d8" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Ticket Trend Line Chart */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 md:col-span-2">
                    <div className="flex items-center mb-6">
                        <div className="p-2 bg-indigo-50 rounded-lg mr-3">
                            <Activity className="w-5 h-5 text-indigo-600" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">Ticket Trend (Area View)</h3>
                    </div>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={data.ticketTrend}
                                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                            >
                                <defs>
                                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="date" />
                                <YAxis allowDecimals={false} />
                                <Tooltip />
                                <Area type="monotone" dataKey="count" stroke="#8b5cf6" fill="url(#colorCount)" strokeWidth={2} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Technician Performance */}
                {data.techPerformance && data.techPerformance.length > 0 && (
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 md:col-span-2">
                        <div className="flex items-center mb-6">
                            <div className="p-2 bg-yellow-50 rounded-lg mr-3">
                                <Trophy className="w-5 h-5 text-yellow-600" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">Technician Performance (Tickets Resolved)</h3>
                        </div>
                        <div className="h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={data.techPerformance}
                                    layout="vertical"
                                    margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
                                >
                                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                                    <XAxis type="number" allowDecimals={false} />
                                    <YAxis type="category" dataKey="name" width={75} tick={{ fontSize: 12 }} />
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
                        </div>
                    </div>
                )}

                {/* Priority Distribution (Enhanced) */}
                {data.priorityDistribution && data.priorityDistribution.length > 0 && (
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 md:col-span-2">
                        <div className="flex items-center mb-6">
                            <div className="p-2 bg-red-50 rounded-lg mr-3">
                                <Ticket className="w-5 h-5 text-red-600" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-900">Active Tickets by Priority</h3>
                        </div>
                        <div className="flex items-center gap-8">
                            <div className="w-1/2 h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={data.priorityDistribution}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={90}
                                            fill="#8884d8"
                                            paddingAngle={3}
                                            dataKey="value"
                                        >
                                            {data.priorityDistribution.map((entry, index) => (
                                                <Cell
                                                    key={`cell-${index}`}
                                                    fill={PRIORITY_COLORS[entry.name] || COLORS[index % COLORS.length]}
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex-1 space-y-3">
                                {data.priorityDistribution.map((item, index) => (
                                    <div key={index} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className="w-4 h-4 rounded-full"
                                                style={{ backgroundColor: PRIORITY_COLORS[item.name] || COLORS[index % COLORS.length] }}
                                            />
                                            <span className="font-medium text-slate-700">{item.name}</span>
                                        </div>
                                        <span className="font-bold text-slate-900 text-lg">{item.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

