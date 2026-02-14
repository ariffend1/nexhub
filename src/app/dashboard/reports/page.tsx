'use client'

import { useState, useEffect } from 'react'
import { FileSpreadsheet, FileText, Filter, Loader2, Download, Search } from 'lucide-react'
import { toast } from 'sonner'

interface ReportItem {
    id: string
    name: string
    serialNumber: string
    category: string
    location: string
    status: string
    assignee: string
    purchaseDate: string
    price: number
    parent: string
}

export default function ReportsPage() {
    const [data, setData] = useState<ReportItem[]>([])
    const [loading, setLoading] = useState(true)
    const [exporting, setExporting] = useState(false)
    const [filters, setFilters] = useState({
        location: '',
        status: '',
        category: ''
    })

    const fetchReports = async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (filters.location) params.append('location', filters.location)
            if (filters.status) params.append('status', filters.status)
            if (filters.category) params.append('category', filters.category)

            const res = await fetch(`/api/reports/assets?${params.toString()}`)
            if (res.ok) {
                const json = await res.json()
                setData(json)
            }
        } catch (error) {
            console.error('Failed to fetch reports', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchReports()
        }, 500) // Debounce
        return () => clearTimeout(timer)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filters])

    const exportExcel = async () => {
        setExporting(true)
        try {
            const XLSX = (await import('xlsx')).default
            const worksheet = XLSX.utils.json_to_sheet(data)
            const workbook = XLSX.utils.book_new()
            XLSX.utils.book_append_sheet(workbook, worksheet, "Assets Report")
            XLSX.writeFile(workbook, `NexHub_Asset_Report_${new Date().toISOString().split('T')[0]}.xlsx`)
            toast.success('Excel exported successfully')
        } catch (error) {
            console.error('Export Excel failed', error)
            toast.error('Failed to export Excel')
        } finally {
            setExporting(false)
        }
    }

    const exportPDF = async () => {
        setExporting(true)
        try {
            const jsPDF = (await import('jspdf')).default
            const autoTable = (await import('jspdf-autotable')).default

            const doc = new jsPDF('l', 'mm', 'a4') // Landscape
            doc.setFontSize(16)
            doc.text('NexHub IT Asset Report', 14, 15)
            doc.setFontSize(10)
            doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 22)

            const tableColumn = ["Asset Tag", "Name", "Category", "Location", "Status", "Assignee", "Price"]
            const tableRows = data.map(item => [
                item.serialNumber,
                item.name,
                item.category,
                item.location,
                item.status,
                item.assignee,
                new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(item.price)
            ])

            autoTable(doc, {
                head: [tableColumn],
                body: tableRows,
                startY: 25,
                theme: 'grid',
                styles: { fontSize: 8 },
                headStyles: { fillColor: [37, 99, 235] } // Blue
            })

            doc.save(`NexHub_Asset_Report_${new Date().toISOString().split('T')[0]}.pdf`)
            toast.success('PDF exported successfully')
        } catch (error) {
            console.error('Export PDF failed', error)
            toast.error('Failed to export PDF')
        } finally {
            setExporting(false)
        }
    }

    const totalValue = data.reduce((sum, item) => sum + item.price, 0)

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Reports & Audit</h1>
                    <p className="text-slate-500">Generate and export asset reports</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={exportExcel}
                        disabled={loading || exporting || data.length === 0}
                        className="px-4 py-2 bg-green-600 text-white rounded-xl hover:bg-green-700 flex items-center gap-2 disabled:opacity-50 transition-colors"
                    >
                        {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />} Export Excel
                    </button>
                    <button
                        onClick={exportPDF}
                        disabled={loading || exporting || data.length === 0}
                        className="px-4 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 flex items-center gap-2 disabled:opacity-50 transition-colors"
                    >
                        {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />} Export PDF
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                    <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase">Location</label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Filter Location..."
                            value={filters.location}
                            onChange={e => setFilters({ ...filters, location: e.target.value })}
                            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
                        />
                    </div>
                </div>
                <div className="flex-1">
                    <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase">Category</label>
                    <div className="relative">
                        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Filter Category..."
                            value={filters.category}
                            onChange={e => setFilters({ ...filters, category: e.target.value })}
                            className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
                        />
                    </div>
                </div>
                <div className="w-full md:w-48">
                    <label className="text-xs font-semibold text-slate-500 mb-1 block uppercase">Status</label>
                    <select
                        value={filters.status}
                        onChange={e => setFilters({ ...filters, status: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
                    >
                        <option value="">All Status</option>
                        <option value="AVAILABLE">Available</option>
                        <option value="IN_USE">In Use</option>
                        <option value="MAINTENANCE">Maintenance</option>
                        <option value="BROKEN">Broken</option>
                        <option value="DISPOSED">Disposed</option>
                    </select>
                </div>
            </div>

            {/* Summary Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <p className="text-sm text-slate-500 mb-1">Total Assets Found</p>
                    <p className="text-3xl font-bold text-slate-900">{data.length}</p>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <p className="text-sm text-slate-500 mb-1">Total Value (Est.)</p>
                    <p className="text-3xl font-bold text-blue-600">
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(totalValue)}
                    </p>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-600 uppercase text-xs font-semibold">
                            <tr>
                                <th className="px-6 py-4">Asset Tag</th>
                                <th className="px-6 py-4">Name</th>
                                <th className="px-6 py-4">Category</th>
                                <th className="px-6 py-4">Location</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Assignee</th>
                                <th className="px-6 py-4 text-right">Price</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                                        Loading data...
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                                        No assets found matching filters.
                                    </td>
                                </tr>
                            ) : (
                                data.map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 font-mono text-slate-500">{item.serialNumber}</td>
                                        <td className="px-6 py-4 font-medium text-slate-900">
                                            {item.name}
                                            {item.parent !== '-' && <span className="block text-[10px] text-blue-500">Part of: {item.parent}</span>}
                                        </td>
                                        <td className="px-6 py-4 text-slate-600">{item.category}</td>
                                        <td className="px-6 py-4 text-slate-600">{item.location}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded text-xs font-medium 
                                                ${item.status === 'AVAILABLE' ? 'bg-green-100 text-green-700' :
                                                    item.status === 'IN_USE' ? 'bg-blue-100 text-blue-700' :
                                                        item.status === 'BROKEN' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-700'}`}>
                                                {item.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-slate-600">{item.assignee}</td>
                                        <td className="px-6 py-4 text-right font-mono text-slate-600">
                                            {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(item.price)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
