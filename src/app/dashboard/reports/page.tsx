'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'
import {
    FileSpreadsheet, FileText, Loader2, Search, Filter,
    LayoutDashboard, Package, Ticket, ClipboardList, Wrench, Box,
    AlertTriangle, CheckCircle2, TrendingUp, BarChart3
} from 'lucide-react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'
// ─── Print Styles ────────────────────────────────────────────────
const printStyles = `
    @media print {
        html, body {
            overflow: visible !important;
            height: auto !important;
        }
        body * {
            visibility: hidden;
        }
        .print-modal-content, .print-modal-content * {
            visibility: visible;
        }
        .print-modal-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: auto !important;
            margin: 0;
            padding: 20px !important;
            background: white !important;
            overflow: visible !important;
        }
        /* Hide buttons definitively */
        .no-print {
            display: none !important;
        }
        /* Ensure no weird fixed positioning interferes */
        .fixed {
            position: static !important;
        }
        /* Hide scrollbars */
        ::-webkit-scrollbar {
            display: none;
        }
    }
`

// ─── Forensic Watermark: Unique per-user fingerprint pattern ──────
function generateUserFingerprint(email: string): boolean[][] {
    // Simple hash → deterministic 8×8 grid (mirrored for symmetry like identicon)
    let h = 0
    if (!email) email = 'user@nexhub'
    for (let i = 0; i < email.length; i++) {
        h = ((h << 5) - h + email.charCodeAt(i)) | 0
    }
    const grid: boolean[][] = []
    for (let row = 0; row < 8; row++) {
        const line: boolean[] = []
        for (let col = 0; col < 4; col++) {
            const bit = ((h >> ((row * 4 + col) % 31)) & 1) === 1
            line.push(bit)
        }
        // Mirror for symmetry
        grid.push([...line, ...line.slice().reverse()])
    }
    return grid
}

function getUserColor(email: string): string {
    if (!email) return '#cccccc'
    let h = 0
    for (let i = 0; i < email.length; i++) {
        h = ((h << 5) - h + email.charCodeAt(i)) | 0
    }
    const hue = Math.abs(h) % 360
    return `hsl(${hue}, 30%, 75%)`
}

// ─── Types ───────────────────────────────────────────────────────
interface SummaryData {
    totalAssets: number
    totalTickets: number
    openTickets: number
    resolvedThisMonth: number
    totalInventoryItems: number
    lowStockCount: number
    activeServiceItems: number
    totalTasks: number
    completedTasks: number
    taskCompletionRate: number
}

interface AssetRow {
    id: string; name: string; serialNumber: string; category: string
    location: string; status: string; assignee: string; purchaseDate: string
    price: number; parent: string
}

interface TicketRow {
    id: string; title: string; status: string; priority: string
    reporter: string; assignee: string; asset: string
    createdAt: string; updatedAt: string; resolvedAt: string
}

interface InventoryRow {
    id: string; name: string; sku: string; quantity: number
    quantityInService: number; minStock: number; unit: string; location: string; isLowStock: boolean
}

interface TaskRow {
    id: string; title: string; status: string; priority: string
    assignee: string; createdBy: string; createdAt: string; dueDate: string
    partRequestsCount: number
}

interface ServiceData {
    items: { id: string; name: string; sku: string; unit: string; quantity: number; quantityInService: number }[]
    transactions: { id: string; itemName: string; type: string; quantity: number; notes: string; performedBy: string; date: string }[]
    stats: { totalInService: number; recentFixed: number; recentSentToService: number; recentDisposed: number; successRate: number }
}

type TabId = 'summary' | 'assets' | 'tickets' | 'inventory' | 'tasks' | 'service'

// ─── Status/Priority Badges ──────────────────────────────────────
const statusColor: Record<string, string> = {
    OPEN: 'bg-yellow-100 text-yellow-700', IN_PROGRESS: 'bg-blue-100 text-blue-700',
    RESOLVED: 'bg-green-100 text-green-700', CLOSED: 'bg-slate-100 text-slate-600',
    DRAFT: 'bg-slate-100 text-slate-700', IN_STORAGE: 'bg-emerald-100 text-emerald-700',
    DEPLOYED: 'bg-blue-100 text-blue-700', MAINTENANCE: 'bg-amber-100 text-amber-700',
    RETIRED: 'bg-rose-100 text-rose-700', TODO: 'bg-slate-100 text-slate-600',
    DONE: 'bg-green-100 text-green-700',
}
const priorityColor: Record<string, string> = {
    LOW: 'bg-green-100 text-green-700', MEDIUM: 'bg-blue-100 text-blue-700',
    HIGH: 'bg-orange-100 text-orange-700', CRITICAL: 'bg-red-100 text-red-700',
}

function Badge({ value, map }: { value: string; map: Record<string, string> }) {
    return <span className={`px-2 py-0.5 rounded text-xs font-semibold ${map[value] || 'bg-slate-100 text-slate-600'}`}>{value}</span>
}

// ─── Tab Config ──────────────────────────────────────────────────
const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: 'summary', label: 'Summary', icon: LayoutDashboard },
    { id: 'assets', label: 'Assets', icon: Box },
    { id: 'tickets', label: 'Tickets', icon: Ticket },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'tasks', label: 'Tasks', icon: ClipboardList },
    { id: 'service', label: 'Service', icon: Wrench },
]

// ─── Main Page ───────────────────────────────────────────────────
export default function ReportsPage() {
    const { data: session } = useSession()
    const [activeTab, setActiveTab] = useState<TabId>('summary')
    const [loading, setLoading] = useState(false)
    const [exporting, setExporting] = useState(false)
    const [showPreview, setShowPreview] = useState(false) // State for preview modal

    // Date filters
    const [startDate, setStartDate] = useState('')
    const [endDate, setEndDate] = useState('')



    // Data states
    const [summary, setSummary] = useState<SummaryData | null>(null)
    const [assets, setAssets] = useState<AssetRow[]>([])
    const [tickets, setTickets] = useState<TicketRow[]>([])
    const [inventory, setInventory] = useState<InventoryRow[]>([])
    const [tasks, setTasks] = useState<TaskRow[]>([])
    const [service, setService] = useState<ServiceData | null>(null)

    // Filters
    const [ticketFilters, setTicketFilters] = useState({ status: '', priority: '' })
    const [inventoryFilters, setInventoryFilters] = useState({ search: '', lowStock: false })
    const [taskFilters, setTaskFilters] = useState({ status: '', priority: '' })
    const [assetFilters, setAssetFilters] = useState({ location: '', status: '', category: '' })

    // ─── Fetch Functions ─────────────────────────────────────────
    const fetchTab = useCallback(async (tab: TabId) => {
        setLoading(true)
        try {
            const dateParams = new URLSearchParams()
            if (startDate) dateParams.append('dateFrom', startDate)
            if (endDate) dateParams.append('dateTo', endDate)

            switch (tab) {
                case 'summary': {
                    const res = await fetch(`/api/reports/summary?${dateParams}`)
                    if (res.ok) setSummary(await res.json())
                    break
                }
                case 'assets': {
                    const p = new URLSearchParams(dateParams)
                    if (assetFilters.location) p.append('location', assetFilters.location)
                    if (assetFilters.status) p.append('status', assetFilters.status)
                    if (assetFilters.category) p.append('category', assetFilters.category)
                    const res = await fetch(`/api/reports/assets?${p}`)
                    if (res.ok) setAssets(await res.json())
                    break
                }
                case 'tickets': {
                    const p = new URLSearchParams(dateParams)
                    if (ticketFilters.status) p.append('status', ticketFilters.status)
                    if (ticketFilters.priority) p.append('priority', ticketFilters.priority)
                    const res = await fetch(`/api/reports/tickets?${p}`)
                    if (res.ok) setTickets(await res.json())
                    break
                }
                case 'inventory': {
                    const p = new URLSearchParams(dateParams)
                    if (inventoryFilters.search) p.append('search', inventoryFilters.search)
                    if (inventoryFilters.lowStock) p.append('lowStock', 'true')
                    const res = await fetch(`/api/reports/inventory?${p}`)
                    if (res.ok) setInventory(await res.json())
                    break
                }
                case 'tasks': {
                    const p = new URLSearchParams(dateParams)
                    if (taskFilters.status) p.append('status', taskFilters.status)
                    if (taskFilters.priority) p.append('priority', taskFilters.priority)
                    const res = await fetch(`/api/reports/tasks?${p}`)
                    if (res.ok) setTasks(await res.json())
                    break
                }
                case 'service': {
                    const res = await fetch(`/api/reports/service?${dateParams}`)
                    if (res.ok) setService(await res.json())
                    break
                }
            }
        } catch { console.error('Failed to fetch report') }
        finally { setLoading(false) }
    }, [assetFilters, ticketFilters, inventoryFilters, taskFilters, startDate, endDate])

    useEffect(() => {
        // Fetch summary on mount or when date filters change to have KPI data
        const dateParams = new URLSearchParams()
        if (startDate) dateParams.append('dateFrom', startDate)
        if (endDate) dateParams.append('dateTo', endDate)
        fetch(`/api/reports/summary?${dateParams}`).then(res => res.json()).then(data => setSummary(data))
    }, [startDate, endDate])

    useEffect(() => { fetchTab(activeTab) }, [activeTab, fetchTab])

    // ─── Export Helpers ──────────────────────────────────────────
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const getExportData = (): { data: any[]; sheetName: string } => {
        switch (activeTab) {
            case 'assets': return { data: assets, sheetName: 'Assets Report' }
            case 'tickets': return { data: tickets, sheetName: 'Tickets Report' }
            case 'inventory': return { data: inventory, sheetName: 'Inventory Report' }
            case 'tasks': return { data: tasks, sheetName: 'Tasks Report' }
            case 'service': return { data: service?.transactions || [], sheetName: 'Service Report' }
            default: return { data: [], sheetName: 'Report' }
        }
    }

    const exportExcel = async () => {
        setExporting(true)
        try {
            // Validate data first
            const { data, sheetName } = getExportData()
            if (!data || data.length === 0) {
                toast.error('No data available to export')
                setExporting(false)
                return
            }

            const xlsxModule = await import('xlsx')
            const XLSX = xlsxModule.default || xlsxModule

            // Prepare metadata
            const metadata = [
                [`NexHub ${sheetName}`],
                [`Generated by: ${session?.user?.name || 'Unknown'} (${session?.user?.email || '-'})`],
                [`Date: ${new Date().toLocaleString('id-ID')}`],
                ['CONFIDENTIAL DOCUMENT'],
                ['']
            ]

            // Prepare headers and rows safely
            const sampleRow = data[0]
            const headers = sampleRow ? Object.keys(sampleRow) : []
            const rows = data.map(row => headers.map(key => {
                const val = (row as any)[key]
                return val === null || val === undefined ? '' : String(val)
            }))

            const aoa = [...metadata, headers, ...rows]
            const ws = XLSX.utils.aoa_to_sheet(aoa)
            const wb = XLSX.utils.book_new()
            XLSX.utils.book_append_sheet(wb, ws, 'Report')
            const fileName = `NexHub_${sheetName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.xlsx`

            XLSX.writeFile(wb, fileName)
            toast.success('Excel exported successfully')

            // Log export audit activity
            fetch('/api/reports/export', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reportType: activeTab, format: 'excel' })
            }).catch(err => console.error('Failed to log excel export audit:', err))
        } catch (e) {
            console.error('Excel Export Error:', e)
            toast.error('Failed to export Excel. See console for details.')
        } finally {
            setExporting(false)
        }
    }

    const exportPDF = async () => {
        setExporting(true)
        try {
            // Imports are now top-level or checked
            const { data, sheetName } = getExportData()
            if (!data || data.length === 0) {
                toast.error('No data to export')
                setExporting(false)
                return
            }

            const jsPDFModule = await import('jspdf')
            const jsPDF = jsPDFModule.default || (jsPDFModule as any).jsPDF || jsPDFModule
            const autoTableModule = await import('jspdf-autotable')
            const autoTable = autoTableModule.default || autoTableModule
            // @ts-ignore: jsPDF constructor check
            const doc = new jsPDF('l', 'mm', 'a4')

            // Header
            doc.setFontSize(16)
            doc.text(`NexHub ${sheetName}`, 14, 15)
            doc.setFontSize(10)
            doc.text(`Generated: ${new Date().toLocaleString('id-ID')}`, 14, 22)
            doc.text(`By: ${session?.user?.name || 'Unknown'} (${session?.user?.email || '-'})`, 14, 27)

            // ═══ FORENSIC WATERMARK ═══════════════════════════════
            const userEmail = session?.user?.email || 'user@nexhub'
            const userName = session?.user?.name || 'Unknown'
            const exportDate = new Date().toLocaleString('id-ID')
            const pageW = doc.internal.pageSize.getWidth()
            const pageH = doc.internal.pageSize.getHeight()

            // Layer 1: Sparse & Subtle diagonal text (Professional Look)
            doc.setTextColor(240, 240, 240) // Lighter gray for less intrusion
            doc.setFontSize(10)
            const wmLine = `CONFIDENTIAL \u2022 ${userEmail} \u2022 ${exportDate}`
            for (let y = -pageH; y < pageH * 2; y += 80) { // Increased gap from 18 to 80
                for (let x = -pageW; x < pageW * 2; x += 180) { // Increased gap from 120 to 180
                    doc.text(wmLine, x, y, { angle: 30 }) // Slightly lower angle
                }
            }

            // Layer 2: Unique per-user identicon in 4 corners (Subtle)
            const fp = generateUserFingerprint(userEmail)
            let hue = 0
            for (let i = 0; i < userEmail.length; i++) hue = ((hue << 5) - hue + userEmail.charCodeAt(i)) | 0
            hue = Math.abs(hue) % 360
            const r = Math.round(220 + 20 * Math.cos(hue * Math.PI / 180)) // Lighter colors
            const g = Math.round(220 + 20 * Math.cos((hue - 120) * Math.PI / 180))
            const b = Math.round(220 + 20 * Math.cos((hue - 240) * Math.PI / 180))
            const cellSize = 2
            const corners = [
                { x: 5, y: 5 },
                { x: pageW - 5 - cellSize * 8, y: 5 },
                { x: 5, y: pageH - 5 - cellSize * 8 },
                { x: pageW - 5 - cellSize * 8, y: pageH - 5 - cellSize * 8 },
            ]
            corners.forEach(corner => {
                for (let row = 0; row < 8; row++) {
                    for (let col = 0; col < 8; col++) {
                        if (fp[row][col]) {
                            doc.setFillColor(r, g, b)
                        } else {
                            doc.setFillColor(252, 252, 252)
                        }
                        doc.rect(corner.x + col * cellSize, corner.y + row * cellSize, cellSize, cellSize, 'F')
                    }
                }
            })

            // Layer 3: Micro-text border (Very subtle)
            doc.setTextColor(220, 220, 220)
            doc.setFontSize(5)
            const microText = `${userEmail} | ${userName} | ${exportDate} | NexHub Report | `
            const fullMicro = microText.repeat(8)
            doc.text(fullMicro, 5, 2)        // Top
            doc.text(fullMicro, 5, pageH - 1) // Bottom
            doc.setTextColor(0, 0, 0) // Reset

            // Table
            const headings = data.length > 0 ? Object.keys(data[0]) : []
            const body = data.map(row => headings.map(h => {
                const val = (row as any)[h]
                return val === null || val === undefined ? '' : String(val)
            }))

            autoTable(doc, {
                head: [headings],
                body: body,
                startY: 35,
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 2 },
                headStyles: { fillColor: [15, 23, 42], textColor: 255 }
            })

            const fileName = `NexHub_${sheetName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`
            doc.save(fileName)
            toast.success('PDF exported successfully')

            // Log export audit activity
            fetch('/api/reports/export', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reportType: activeTab, format: 'pdf' })
            }).catch(err => console.error('Failed to log pdf export audit:', err))
        } catch (error) {
            console.error('PDF Export Error:', error)
            toast.error('Export failed. Check console.')
        } finally {
            setExporting(false)
        }
    }

    const canAccessExport = session?.user?.role === 'ADMIN' || session?.user?.role === 'MANAGER'
    // const canAccessExport = true // UNCOMMENT FOR TESTING IF NOT ADMIN
    const canExport = activeTab !== 'summary' && !loading && canAccessExport

    // ─── Format helpers ──────────────────────────────────────────
    const fmtIDR = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n)

    // ─── Render ──────────────────────────────────────────────────
    return (
        <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Reports Center</h1>
                    <p className="text-slate-500">Generate, filter, and export reports across all modules</p>
                </div>
                {canExport && (
                    <div className="flex gap-2">
                        <button onClick={() => setShowPreview(true)}
                            className="px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-900 flex items-center gap-2 transition-colors text-sm">
                            <FileText className="w-4 h-4" /> Preview
                        </button>
                        <button onClick={exportExcel} disabled={exporting}
                            className="px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 flex items-center gap-2 disabled:opacity-50 transition-colors text-sm">
                            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />} Excel
                        </button>
                        <button onClick={exportPDF} disabled={exporting}
                            className="px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 flex items-center gap-2 disabled:opacity-50 transition-colors text-sm">
                            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />} PDF
                        </button>
                    </div>
                )}
            </div>

            {/* Global Date Filter */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
                <div className="flex items-center gap-2 text-slate-700 font-semibold text-sm">
                    <Filter className="w-4 h-4 text-blue-500" /> Filter Rentang Tanggal
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 font-medium">Mulai:</span>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 bg-slate-50"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 font-medium">Sampai:</span>
                        <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 bg-slate-50"
                        />
                    </div>
                    {(startDate || endDate) && (
                        <button
                            onClick={() => {
                                setStartDate('')
                                setEndDate('')
                            }}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-1 flex gap-1 overflow-x-auto no-print">
                {TABS.map(tab => {
                    const Icon = tab.icon
                    const active = activeTab === tab.id
                    return (
                        <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap
                            ${active ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-50'}`}>
                            <Icon className="w-4 h-4" /> {tab.label}
                        </button>
                    )
                })}
            </div>

            {/* Loading */}
            {loading && (
                <div className="flex items-center justify-center py-16">
                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                </div>
            )}

            {/* ─── SUMMARY TAB ──────────────────────────────────── */}
            {!loading && activeTab === 'summary' && summary && (
                <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        {[
                            { label: 'Total Assets', value: summary.totalAssets, icon: Box, color: 'text-blue-600' },
                            { label: 'Open Tickets', value: summary.openTickets, icon: Ticket, color: 'text-amber-600' },
                            { label: 'Resolved (Month)', value: summary.resolvedThisMonth, icon: CheckCircle2, color: 'text-green-600' },
                            { label: 'Low Stock Items', value: summary.lowStockCount, icon: AlertTriangle, color: 'text-red-600' },
                            { label: 'In Service', value: summary.activeServiceItems, icon: Wrench, color: 'text-purple-600' },
                        ].map((kpi, i) => (
                            <motion.div
                                key={i}
                                whileHover={{ scale: 1.03, y: -2 }}
                                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                                className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow cursor-pointer"
                            >
                                <div className="flex items-center gap-3 mb-2">
                                    <kpi.icon className={`w-5 h-5 ${kpi.color} animate-pulse`} />
                                    <p className="text-xs font-semibold text-slate-500 uppercase">{kpi.label}</p>
                                </div>
                                <p className={`text-3xl font-bold ${kpi.color}`}>{kpi.value}</p>
                            </motion.div>
                        ))}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <motion.div
                            whileHover={{ scale: 1.02, y: -2 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                            className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow cursor-pointer"
                        >
                            <div className="flex items-center gap-2 mb-2"><BarChart3 className="w-5 h-5 text-blue-500" /><p className="text-sm font-semibold text-slate-600">Inventory Items</p></div>
                            <p className="text-3xl font-bold text-slate-900">{summary.totalInventoryItems}</p>
                        </motion.div>
                        <motion.div
                            whileHover={{ scale: 1.02, y: -2 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                            className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow cursor-pointer"
                        >
                            <div className="flex items-center gap-2 mb-2"><ClipboardList className="w-5 h-5 text-indigo-500" /><p className="text-sm font-semibold text-slate-600">Tasks</p></div>
                            <p className="text-3xl font-bold text-slate-900">{summary.completedTasks} <span className="text-lg text-slate-400">/ {summary.totalTasks}</span></p>
                        </motion.div>
                        <motion.div
                            whileHover={{ scale: 1.02, y: -2 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                            className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow cursor-pointer"
                        >
                            <div className="flex items-center gap-2 mb-2"><TrendingUp className="w-5 h-5 text-green-500" /><p className="text-sm font-semibold text-slate-600">Task Completion</p></div>
                            <p className="text-3xl font-bold text-green-600">{summary.taskCompletionRate}%</p>
                            <div className="mt-2 w-full bg-slate-100 rounded-full h-2">
                                <div className="bg-green-500 h-2 rounded-full transition-all" style={{ width: `${summary.taskCompletionRate}%` }} />
                            </div>
                        </motion.div>
                    </div>
                </div>
            )}

            {/* ─── ASSETS TAB ───────────────────────────────────── */}
            {!loading && activeTab === 'assets' && (
                <div className="space-y-4">
                    {summary && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <Box className="w-4 h-4 text-blue-500" /> Total Assets
                                </p>
                                <p className="text-2xl font-bold text-slate-900">{summary.totalAssets}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <TrendingUp className="w-4 h-4 text-emerald-500" /> Total Value
                                </p>
                                <p className="text-2xl font-bold text-emerald-600 font-mono text-sm">{fmtIDR(assets.reduce((s, a) => s + a.price, 0))}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <CheckCircle2 className="w-4 h-4 text-green-500" /> Available
                                </p>
                                <p className="text-2xl font-bold text-slate-900">{assets.filter(a => a.status === 'AVAILABLE').length}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <AlertTriangle className="w-4 h-4 text-red-500" /> Broken
                                </p>
                                <p className="text-2xl font-bold text-slate-900">{assets.filter(a => a.status === 'BROKEN').length}</p>
                            </div>
                        </div>
                    )}
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-3">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input type="text" placeholder="Filter location..." value={assetFilters.location}
                                onChange={e => setAssetFilters({ ...assetFilters, location: e.target.value })}
                                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <div className="flex-1 relative">
                            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input type="text" placeholder="Filter category..." value={assetFilters.category}
                                onChange={e => setAssetFilters({ ...assetFilters, category: e.target.value })}
                                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <select value={assetFilters.status} onChange={e => setAssetFilters({ ...assetFilters, status: e.target.value })}
                            className="px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 w-full md:w-44">
                            <option value="">All Status</option>
                            <option value="DRAFT">Draft</option>
                            <option value="IN_STORAGE">In Storage</option>
                            <option value="DEPLOYED">Deployed</option>
                            <option value="MAINTENANCE">Maintenance</option>
                            <option value="RETIRED">Retired</option>
                        </select>
                    </div>
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <p className="px-6 py-3 text-xs text-slate-500 border-b">{assets.length} assets &middot; Total value: {fmtIDR(assets.reduce((s, a) => s + a.price, 0))}</p>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
                                    <tr>
                                        <th className="px-4 py-3">Tag</th><th className="px-4 py-3">Name</th>
                                        <th className="px-4 py-3">Category</th><th className="px-4 py-3">Location</th>
                                        <th className="px-4 py-3">Status</th><th className="px-4 py-3">Assignee</th>
                                        <th className="px-4 py-3 text-right">Price</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {assets.length === 0 ? (
                                        <tr><td colSpan={7} className="text-center py-8 text-slate-400">No assets found</td></tr>
                                    ) : assets.map(a => (
                                        <tr key={a.id} className="hover:bg-slate-50">
                                            <td className="px-4 py-3 font-mono text-xs text-slate-500">{a.serialNumber}</td>
                                            <td className="px-4 py-3 font-medium">{a.name}</td>
                                            <td className="px-4 py-3 text-slate-600">{a.category}</td>
                                            <td className="px-4 py-3 text-slate-600">{a.location}</td>
                                            <td className="px-4 py-3"><Badge value={a.status} map={statusColor} /></td>
                                            <td className="px-4 py-3 text-slate-600">{a.assignee}</td>
                                            <td className="px-4 py-3 text-right font-mono text-slate-600">{fmtIDR(a.price)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── TICKETS TAB ──────────────────────────────────── */}
            {!loading && activeTab === 'tickets' && (
                <div className="space-y-4">
                    {summary && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <Ticket className="w-4 h-4 text-amber-500" /> Total Tickets
                                </p>
                                <p className="text-2xl font-bold text-slate-900">{summary.totalTickets}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <AlertTriangle className="w-4 h-4 text-red-500" /> Open Tickets
                                </p>
                                <p className="text-2xl font-bold text-red-600">{summary.openTickets}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <CheckCircle2 className="w-4 h-4 text-green-500" /> Resolved (Month)
                                </p>
                                <p className="text-2xl font-bold text-green-600">{summary.resolvedThisMonth}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <TrendingUp className="w-4 h-4 text-blue-500" /> Success Rate
                                </p>
                                <p className="text-2xl font-bold text-slate-900">
                                    {Math.round((summary.resolvedThisMonth / (summary.totalTickets || 1)) * 100)}%
                                </p>
                            </div>
                        </div>
                    )}
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-3">
                        <select value={ticketFilters.status} onChange={e => setTicketFilters({ ...ticketFilters, status: e.target.value })}
                            className="px-3 py-2 border border-slate-200 rounded-xl text-sm w-full md:w-44">
                            <option value="">All Status</option>
                            <option value="OPEN">Open</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="RESOLVED">Resolved</option>
                            <option value="CLOSED">Closed</option>
                        </select>
                        <select value={ticketFilters.priority} onChange={e => setTicketFilters({ ...ticketFilters, priority: e.target.value })}
                            className="px-3 py-2 border border-slate-200 rounded-xl text-sm w-full md:w-44">
                            <option value="">All Priority</option>
                            <option value="LOW">Low</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HIGH">High</option>
                            <option value="CRITICAL">Critical</option>
                        </select>
                    </div>
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <p className="px-6 py-3 text-xs text-slate-500 border-b">{tickets.length} tickets</p>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
                                    <tr>
                                        <th className="px-4 py-3">Title</th><th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Priority</th><th className="px-4 py-3">Reporter</th>
                                        <th className="px-4 py-3">Assignee</th><th className="px-4 py-3">Created</th>
                                        <th className="px-4 py-3">Resolved</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {tickets.length === 0 ? (
                                        <tr><td colSpan={7} className="text-center py-8 text-slate-400">No tickets found</td></tr>
                                    ) : tickets.map(t => (
                                        <tr key={t.id} className="hover:bg-slate-50">
                                            <td className="px-4 py-3 font-medium max-w-[200px] truncate">{t.title}</td>
                                            <td className="px-4 py-3"><Badge value={t.status} map={statusColor} /></td>
                                            <td className="px-4 py-3"><Badge value={t.priority} map={priorityColor} /></td>
                                            <td className="px-4 py-3 text-slate-600">{t.reporter}</td>
                                            <td className="px-4 py-3 text-slate-600">{t.assignee}</td>
                                            <td className="px-4 py-3 text-slate-500 text-xs">{t.createdAt}</td>
                                            <td className="px-4 py-3 text-slate-500 text-xs">{t.resolvedAt}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── INVENTORY TAB ────────────────────────────────── */}
            {!loading && activeTab === 'inventory' && (
                <div className="space-y-4">
                    {summary && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <Package className="w-4 h-4 text-indigo-500" /> Total Items
                                </p>
                                <p className="text-2xl font-bold text-slate-900">{summary.totalInventoryItems}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <AlertTriangle className="w-4 h-4 text-red-500" /> Low Stock
                                </p>
                                <p className="text-2xl font-bold text-red-600">{summary.lowStockCount}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <Wrench className="w-4 h-4 text-purple-500" /> In Service
                                </p>
                                <p className="text-2xl font-bold text-slate-900">{summary.activeServiceItems}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <TrendingUp className="w-4 h-4 text-blue-500" /> Stock Health
                                </p>
                                <p className="text-2xl font-bold text-slate-900">
                                    {Math.round(((summary.totalInventoryItems - summary.lowStockCount) / (summary.totalInventoryItems || 1)) * 100)}%
                                </p>
                            </div>
                        </div>
                    )}
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4">
                        <div className="flex-1 relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input type="text" placeholder="Search item name..." value={inventoryFilters.search}
                                onChange={e => setInventoryFilters({ ...inventoryFilters, search: e.target.value })}
                                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                            <input type="checkbox" checked={inventoryFilters.lowStock}
                                onChange={e => setInventoryFilters({ ...inventoryFilters, lowStock: e.target.checked })}
                                className="rounded border-slate-300 text-red-600 focus:ring-red-500" />
                            <AlertTriangle className="w-4 h-4 text-red-500" /> Low Stock Only
                        </label>
                    </div>
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <p className="px-6 py-3 text-xs text-slate-500 border-b">{inventory.length} items</p>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
                                    <tr>
                                        <th className="px-4 py-3">Name</th><th className="px-4 py-3">SKU</th>
                                        <th className="px-4 py-3 text-center">Stock</th><th className="px-4 py-3 text-center">Min</th>
                                        <th className="px-4 py-3 text-center">In Service</th><th className="px-4 py-3">Unit</th>
                                        <th className="px-4 py-3 text-center">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {inventory.length === 0 ? (
                                        <tr><td colSpan={7} className="text-center py-8 text-slate-400">No items found</td></tr>
                                    ) : inventory.map(item => (
                                        <tr key={item.id} className={`hover:bg-slate-50 ${item.isLowStock ? 'bg-red-50/50' : ''}`}>
                                            <td className="px-4 py-3 font-medium">{item.name}</td>
                                            <td className="px-4 py-3 text-slate-500 font-mono text-xs">{item.sku}</td>
                                            <td className="px-4 py-3 text-center font-bold">{item.quantity}</td>
                                            <td className="px-4 py-3 text-center text-slate-400">{item.minStock}</td>
                                            <td className="px-4 py-3 text-center">{item.quantityInService > 0 ? <span className="text-purple-600 font-semibold">{item.quantityInService}</span> : '-'}</td>
                                            <td className="px-4 py-3 text-slate-500">{item.unit}</td>
                                            <td className="px-4 py-3 text-center">
                                                {item.isLowStock
                                                    ? <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-semibold rounded flex items-center gap-1 justify-center"><AlertTriangle className="w-3 h-3" /> LOW</span>
                                                    : <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-semibold rounded">OK</span>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── TASKS TAB ────────────────────────────────────── */}
            {!loading && activeTab === 'tasks' && (
                <div className="space-y-4">
                    {summary && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <ClipboardList className="w-4 h-4 text-blue-500" /> Total Tasks
                                </p>
                                <p className="text-2xl font-bold text-slate-900">{summary.totalTasks}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <CheckCircle2 className="w-4 h-4 text-green-500" /> Completed
                                </p>
                                <p className="text-2xl font-bold text-green-600">{summary.completedTasks}</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <TrendingUp className="w-4 h-4 text-emerald-500" /> Completion Rate
                                </p>
                                <p className="text-2xl font-bold text-slate-900">{summary.taskCompletionRate}%</p>
                            </div>
                            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
                                <p className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-2 mb-1">
                                    <Package className="w-4 h-4 text-amber-500" /> Part Requests
                                </p>
                                <p className="text-2xl font-bold text-slate-900">
                                    {tasks.reduce((sum, t) => sum + t.partRequestsCount, 0)}
                                </p>
                            </div>
                        </div>
                    )}
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-3">
                        <select value={taskFilters.status} onChange={e => setTaskFilters({ ...taskFilters, status: e.target.value })}
                            className="px-3 py-2 border border-slate-200 rounded-xl text-sm w-full md:w-44">
                            <option value="">All Status</option>
                            <option value="TODO">Todo</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="DONE">Done</option>
                        </select>
                        <select value={taskFilters.priority} onChange={e => setTaskFilters({ ...taskFilters, priority: e.target.value })}
                            className="px-3 py-2 border border-slate-200 rounded-xl text-sm w-full md:w-44">
                            <option value="">All Priority</option>
                            <option value="LOW">Low</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HIGH">High</option>
                            <option value="CRITICAL">Critical</option>
                        </select>
                    </div>
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <p className="px-6 py-3 text-xs text-slate-500 border-b">{tasks.length} tasks</p>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
                                    <tr>
                                        <th className="px-4 py-3">Title</th><th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Priority</th><th className="px-4 py-3">Assignee</th>
                                        <th className="px-4 py-3">Created</th><th className="px-4 py-3">Due</th>
                                        <th className="px-4 py-3 text-center">Parts Used</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {tasks.length === 0 ? (
                                        <tr><td colSpan={7} className="text-center py-8 text-slate-400">No tasks found</td></tr>
                                    ) : tasks.map(t => (
                                        <tr key={t.id} className="hover:bg-slate-50">
                                            <td className="px-4 py-3 font-medium max-w-[200px] truncate">{t.title}</td>
                                            <td className="px-4 py-3"><Badge value={t.status} map={statusColor} /></td>
                                            <td className="px-4 py-3"><Badge value={t.priority} map={priorityColor} /></td>
                                            <td className="px-4 py-3 text-slate-600">{t.assignee}</td>
                                            <td className="px-4 py-3 text-slate-500 text-xs">{t.createdAt}</td>
                                            <td className="px-4 py-3 text-slate-500 text-xs">{t.dueDate}</td>
                                            <td className="px-4 py-3 text-center">{t.partRequestsCount > 0 ? <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-bold rounded">{t.partRequestsCount}</span> : '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── SERVICE TAB ──────────────────────────────────── */}
            {!loading && activeTab === 'service' && service && (
                <div className="space-y-4">
                    {/* Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                            { label: 'In Service', value: service.stats.totalInService, color: 'text-purple-600', bg: 'bg-purple-50' },
                            { label: 'Sent to Service', value: service.stats.recentSentToService, color: 'text-amber-600', bg: 'bg-amber-50' },
                            { label: 'Fixed', value: service.stats.recentFixed, color: 'text-green-600', bg: 'bg-green-50' },
                            { label: 'Success Rate', value: `${service.stats.successRate}%`, color: 'text-blue-600', bg: 'bg-blue-50' },
                        ].map((s, i) => (
                            <div key={i} className={`${s.bg} p-4 rounded-2xl`}>
                                <p className="text-xs font-semibold text-slate-500 uppercase mb-1">{s.label}</p>
                                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                            </div>
                        ))}
                    </div>

                    {/* Items currently in service */}
                    {service.items.length > 0 && (
                        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                            <p className="px-6 py-3 text-xs text-slate-500 border-b font-semibold uppercase">Items Currently In Service</p>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-purple-50 text-xs text-purple-700 uppercase">
                                        <tr>
                                            <th className="px-4 py-3">Item</th><th className="px-4 py-3">SKU</th>
                                            <th className="px-4 py-3 text-center">In Service</th>
                                            <th className="px-4 py-3 text-center">Available</th><th className="px-4 py-3">Unit</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {service.items.map(it => (
                                            <tr key={it.id} className="hover:bg-slate-50">
                                                <td className="px-4 py-3 font-medium">{it.name}</td>
                                                <td className="px-4 py-3 text-slate-500 font-mono text-xs">{it.sku}</td>
                                                <td className="px-4 py-3 text-center font-bold text-purple-600">{it.quantityInService}</td>
                                                <td className="px-4 py-3 text-center">{it.quantity}</td>
                                                <td className="px-4 py-3 text-slate-500">{it.unit}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Recent Transactions */}
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                        <p className="px-6 py-3 text-xs text-slate-500 border-b font-semibold uppercase">Recent Service Transactions</p>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
                                    <tr>
                                        <th className="px-4 py-3">Item</th><th className="px-4 py-3">Type</th>
                                        <th className="px-4 py-3 text-center">Qty</th><th className="px-4 py-3">Notes</th>
                                        <th className="px-4 py-3">By</th><th className="px-4 py-3">Date</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {service.transactions.length === 0 ? (
                                        <tr><td colSpan={6} className="text-center py-8 text-slate-400">No service transactions yet</td></tr>
                                    ) : service.transactions.map(tx => (
                                        <tr key={tx.id} className="hover:bg-slate-50">
                                            <td className="px-4 py-3 font-medium">{tx.itemName}</td>
                                            <td className="px-4 py-3">
                                                <Badge value={tx.type} map={{
                                                    SERVICE_OUT: 'bg-amber-100 text-amber-700',
                                                    SERVICE_IN: 'bg-green-100 text-green-700',
                                                    DISPOSAL: 'bg-red-100 text-red-700',
                                                }} />
                                            </td>
                                            <td className="px-4 py-3 text-center font-bold">{tx.quantity}</td>
                                            <td className="px-4 py-3 text-slate-500 text-xs max-w-[200px] truncate">{tx.notes}</td>
                                            <td className="px-4 py-3 text-slate-600">{tx.performedBy}</td>
                                            <td className="px-4 py-3 text-slate-500 text-xs">{tx.date}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* ─── PREVIEW MODAL ────────────────────────────────── */}
            {showPreview && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden">
                        <div className="p-4 border-b flex justify-between items-center bg-slate-50">
                            <h3 className="font-bold text-lg">Report Preview (A4 Landscape)</h3>
                            <div className="flex gap-2 no-print">
                                <button onClick={() => window.print()} className="px-3 py-1.5 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 flex items-center gap-2">Print</button>
                                <button onClick={() => setShowPreview(false)} className="px-3 py-1.5 text-sm bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300">Close</button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-auto bg-slate-500/10 p-8">
                            <div className="print-modal-content bg-white shadow-xl mx-auto w-full max-w-[1123px] min-h-[794px] relative p-12 text-sm overflow-hidden" style={{ aspectRatio: '297/210' }}>
                                {/* ═══ FORENSIC WATERMARK ═══ */}
                                {(() => {
                                    const email = session?.user?.email || 'user@example.com'
                                    const name = session?.user?.name || 'User'
                                    const date = new Date().toLocaleDateString('id-ID')
                                    const fp = generateUserFingerprint(email)
                                    const color = getUserColor(email)
                                    return (
                                        <>
                                            {/* Layer 1: Sparse & Subtle diagonal text */}
                                            <div className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden">
                                                <div className="absolute -inset-[50%] flex flex-col gap-[120px] -rotate-[30deg]">
                                                    {Array.from({ length: 15 }).map((_, row) => (
                                                        <div key={row} className="flex gap-[100px] whitespace-nowrap" style={{ marginLeft: row % 2 === 0 ? 0 : 150 }}>
                                                            {Array.from({ length: 8 }).map((_, col) => (
                                                                <span key={col} className="text-[14px] font-normal text-slate-300/[0.15] tracking-wide">
                                                                    CONFIDENTIAL &bull; {email} &bull; {date}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Layer 2: Unique per-user identicon in 4 corners (Subtle) */}
                                            {[{ t: '5px', l: '5px' }, { t: '5px', r: '5px' }, { b: '5px', l: '5px' }, { b: '5px', r: '5px' }].map((pos, idx) => (
                                                <div key={idx} className="absolute z-[1] pointer-events-none select-none opacity-[0.2]" style={{ top: pos.t, bottom: pos.b, left: pos.l, right: pos.r }}>
                                                    <div className="grid grid-cols-8 gap-[0.5px]" style={{ width: 32, height: 32 }}>
                                                        {fp.flat().map((filled, i) => (
                                                            <div key={i} style={{
                                                                width: 3.5, height: 3.5, borderRadius: 0.5,
                                                                backgroundColor: filled ? color : '#f0f0f0',
                                                            }} />
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}

                                            {/* Layer 3: Micro-text border */}
                                            <div className="absolute top-0 left-0 right-0 z-[1] pointer-events-none select-none overflow-hidden h-2">
                                                <p className="text-[6px] text-slate-200/50 whitespace-nowrap tracking-[0.2em] font-mono text-center uppercase">
                                                    {(`${email} | ${name} | ${date} | NexHub Confidential Report`).repeat(5)}
                                                </p>
                                            </div>
                                            <div className="absolute bottom-0 left-0 right-0 z-[1] pointer-events-none select-none overflow-hidden h-2">
                                                <p className="text-[6px] text-slate-200/50 whitespace-nowrap tracking-[0.2em] font-mono text-center uppercase">
                                                    {(`${email} | ${name} | ${date} | NexHub Confidential Report`).repeat(5)}
                                                </p>
                                            </div>
                                        </>
                                    )
                                })()}

                                {/* Content Layer */}
                                <div className="relative z-10 space-y-6">
                                    <div className="border-b pb-4">
                                        <h1 className="text-3xl font-bold text-slate-900">NexHub {TABS.find(t => t.id === activeTab)?.label} Report</h1>
                                        <div className="mt-2 text-slate-500 flex justify-between">
                                            <p>Generated by: <strong>{session?.user?.name}</strong> ({session?.user?.email})</p>
                                            <p>Date: {new Date().toLocaleString('id-ID')}</p>
                                        </div>
                                    </div>

                                    {/* Data Table Preview */}
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-slate-800 text-white uppercase tracking-wider">
                                            <tr>
                                                {getExportData().data.length > 0 && Object.keys(getExportData().data[0]).map(key => (
                                                    <th key={key} className="px-2 py-2">{key}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-200">
                                            {getExportData().data.slice(0, 15).map((row, i) => (
                                                <tr key={i}>
                                                    {Object.values(row as Record<string, unknown>).map((val, j) => (
                                                        <td key={j} className="px-2 py-2">{String(val)}</td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                    {getExportData().data.length > 15 && (
                                        <p className="text-center text-slate-400 italic mt-4">... {getExportData().data.length - 15} more rows ...</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
