'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
    Plus,
    Search,
    Clock,
    AlertCircle,
    FileText,
    User,
    Ticket as TicketIcon,
    X,
    Loader2,
    FileSpreadsheet,
    Package,
    CheckSquare
} from 'lucide-react'
import { toast } from 'sonner'
import { generatePDFReport } from '@/utils/pdfGenerator'
import { SkeletonKanban } from '@/components/Skeleton'
import AttachmentUpload from '@/components/AttachmentUpload'
import SlaBadge from '@/components/SlaBadge'
import { exportToExcel, ExportConfigs, formatDateForExport } from '@/lib/excel-export'
import { HelpButton } from '@/components/HelpButton'
import TicketTemplates from '@/components/TicketTemplates'

interface Ticket {
    id: string
    ticketNumber?: string // Optional for backward compatibility
    title: string
    description: string
    status: string
    priority: string
    type: string
    createdAt: string
    resolvedAt?: string
    resolution?: string
    slaDeadline?: string
    assignee?: { id: string, name: string }
    reporter?: { id: string, name: string }
    tasks?: { id: string, title: string, status: string }[]
}

interface User {
    id: string
    name: string
    role: string
}

interface Comment {
    id: string
    content: string
    createdAt: string
    user: { name: string, role: string }
}

export default function TicketsPage() {
    const { data: session } = useSession()
    const router = useRouter()
    const [tickets, setTickets] = useState<Ticket[]>([])
    const [isConverting, setIsConverting] = useState(false)
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingTicket, setEditingTicket] = useState<Ticket | null>(null)
    const [isTicketCreationEnabled, setIsTicketCreationEnabled] = useState(true)
    const [isTemplatesEnabled, setIsTemplatesEnabled] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Return/Dispose State
    const [isReturnModalOpen, setIsReturnModalOpen] = useState(false)
    const [returnItemId, setReturnItemId] = useState('')
    const [returnQuantity, setReturnQuantity] = useState(1)
    const [returnCondition, setReturnCondition] = useState<'GOOD' | 'BAD' | 'REPAIR'>('GOOD')
    const [returnNotes, setReturnNotes] = useState('')
    const [isReturning, setIsReturning] = useState(false)

    // Part Request State
    const [isPartRequestModalOpen, setIsPartRequestModalOpen] = useState(false)
    const [inventoryItems, setInventoryItems] = useState<any[]>([])
    const [selectedPartId, setSelectedPartId] = useState('')
    const [partQuantity, setPartQuantity] = useState(1)
    const [requestingPart, setRequestingPart] = useState(false)
    const [usedParts, setUsedParts] = useState<any[]>([])

    // Comments State
    const [comments, setComments] = useState<Comment[]>([])
    const [newComment, setNewComment] = useState('')
    const [loadingComments, setLoadingComments] = useState(false)

    // Filter State
    const [filterStatus] = useState('ALL')
    const [filterPriority, setFilterPriority] = useState('ALL')
    const [filterType, setFilterType] = useState('ALL')
    const [filterAssignee] = useState('ALL')
    const [searchQuery, setSearchQuery] = useState('')

    useEffect(() => {
        fetchTickets()
        fetchUsers()
        fetchSettings()
    }, [])

    async function fetchSettings() {
        try {
            const res = await fetch('/api/settings/toggle')
            const data = await res.json()
            if (data.ENABLE_TICKET_CREATION !== undefined) {
                setIsTicketCreationEnabled(data.ENABLE_TICKET_CREATION)
            }
            if (data.ENABLE_TICKET_TEMPLATES !== undefined) {
                setIsTemplatesEnabled(data.ENABLE_TICKET_TEMPLATES)
            }
        } catch {
            console.error('Failed to fetch settings')
        }
    }

    async function fetchTickets() {
        try {
            const res = await fetch('/api/tickets')
            const data = await res.json()
            // Ensure we always set an array, even if API returns error object
            setTickets(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch tickets')
            setTickets([])
        } finally {
            setLoading(false)
        }
    }

    async function fetchUsers() {
        try {
            const res = await fetch('/api/users')
            const data = await res.json()
            // Ensure we always set an array
            setUsers(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch users')
            setUsers([])
        }
    }

    async function fetchComments(ticketId: string) {
        setLoadingComments(true)
        try {
            const res = await fetch(`/api/tickets/comments?ticketId=${ticketId}`)
            const data = await res.json()
            setComments(data)
        } catch {
            console.error('Failed to fetch comments')
        } finally {
            setLoadingComments(false)
        }
    }

    async function handleAddComment(e: React.FormEvent) {
        e.preventDefault()
        if (!newComment.trim() || !editingTicket) return

        try {
            const res = await fetch('/api/tickets/comments', {
                method: 'POST',
                body: JSON.stringify({ ticketId: editingTicket.id, content: newComment }),
            })
            if (res.ok) {
                setNewComment('')
                fetchComments(editingTicket.id)
                toast.success('Comment added')
            } else {
                toast.error('Failed to add comment')
            }
        } catch {
            console.error('Failed to add comment')
            toast.error('Failed to add comment')
        }
    }

    async function fetchInventory() {
        try {
            const res = await fetch('/api/inventory')
            const data = await res.json()
            setInventoryItems(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch inventory')
        }
    }

    async function fetchUsedParts(ticketId: string) {
        try {
            const res = await fetch(`/api/part-requests?ticketId=${ticketId}`)
            const data = await res.json()
            setUsedParts(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch used parts')
        }
    }

    async function handleRequestPart(e: React.FormEvent) {
        e.preventDefault()
        if (!selectedPartId || !editingTicket) return

        setRequestingPart(true)
        try {
            const res = await fetch('/api/part-requests', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ticketId: editingTicket.id,
                    inventoryId: selectedPartId,
                    quantity: partQuantity
                })
            })

            const result = await res.json()

            if (res.ok) {
                setIsPartRequestModalOpen(false)
                setSelectedPartId('')
                setPartQuantity(1)
                toast.success('Part allocated successfully')
                fetchComments(editingTicket.id) // Refresh comments to show system log
                fetchUsedParts(editingTicket.id) // Refresh parts list
            } else {
                toast.error(`Failed: ${result.error}`)
            }
        } catch {
            console.error('Failed to request part')
            toast.error('Failed to request part')
        } finally {
            setRequestingPart(false)
        }
    }

    function openPartRequestModal() {
        fetchInventory()
        setIsPartRequestModalOpen(true)
    }

    function openReturnModal() {
        fetchInventory()
        setIsReturnModalOpen(true)
    }

    async function handleReturnPart(e: React.FormEvent) {
        e.preventDefault()
        if (!returnItemId || !editingTicket) return

        setIsReturning(true)
        try {
            const res = await fetch('/api/inventory/return', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ticketId: editingTicket.id,
                    inventoryId: returnItemId,
                    quantity: returnQuantity,
                    condition: returnCondition,
                    notes: returnNotes
                })
            })

            const result = await res.json()

            if (res.ok) {
                setIsReturnModalOpen(false)
                setReturnItemId('')
                setReturnQuantity(1)
                setReturnNotes('')
                toast.success(returnCondition === 'GOOD' ? 'Item Restocked' : 'Item Disposed')
                fetchComments(editingTicket.id)
            } else {
                toast.error(`Failed: ${result.error}`)
            }
        } catch {
            console.error('Failed to process return')
            toast.error('Failed to process return')
        } finally {
            setIsReturning(false)
        }
    }

    function handleEdit(ticket: Ticket) {
        setEditingTicket(ticket)
        setIsModalOpen(true)
        fetchComments(ticket.id)
        fetchUsedParts(ticket.id)
    }

    async function handleConvertToTask(ticket: Ticket) {
        if (isConverting) return
        setIsConverting(true)
        try {
            const ticketNo = ticket.ticketNumber || `#${ticket.id.slice(0, 8).toUpperCase()}`
            const res = await fetch('/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: `[${ticketNo}] ${ticket.title}`,
                    description: ticket.description,
                    status: 'TODO',
                    type: 'TODO',
                    priority: ticket.priority,
                    spaceId: 'space-it-default',
                    listId: 'list-it-default',
                    ticketId: ticket.id,
                    assigneeId: ticket.assignee?.id || null
                })
            })

            if (res.ok) {
                toast.success('Ticket successfully converted to task')
                fetchTickets()
                const updatedRes = await fetch(`/api/tickets?id=${ticket.id}`)
                if (updatedRes.ok) {
                    const updatedTicket = await updatedRes.json()
                    setEditingTicket(updatedTicket)
                } else {
                    setIsModalOpen(false)
                }
            } else {
                const err = await res.json()
                toast.error(err.error || 'Failed to convert ticket to task')
            }
        } catch (err) {
            console.error('Conversion failed:', err)
            toast.error('Failed to convert ticket to task')
        } finally {
            setIsConverting(false)
        }
    }

    function openCreateModal() {
        setEditingTicket({
            id: '',
            title: '',
            description: '',
            status: 'OPEN',
            priority: 'MEDIUM',
            type: 'Incident',
            createdAt: new Date().toISOString(),
            assignee: undefined,
            reporter: undefined
        })
        setComments([])
        setIsModalOpen(true)
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'OPEN': return 'bg-blue-100 text-blue-700 border-blue-200'
            case 'IN_PROGRESS': return 'bg-amber-100 text-amber-700 border-amber-200'
            case 'WAITING_FOR_PART': return 'bg-orange-100 text-orange-700 border-orange-200'
            case 'RESOLVED': return 'bg-emerald-100 text-emerald-700 border-emerald-200'
            case 'CLOSED': return 'bg-slate-100 text-slate-700 border-slate-200'
            default: return 'bg-slate-50 text-slate-600 border-slate-100'
        }
    }

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'CRITICAL': return 'bg-red-50 text-red-700 border-red-100 ring-1 ring-red-600/10'
            case 'HIGH': return 'bg-orange-50 text-orange-700 border-orange-100 ring-1 ring-orange-600/10'
            case 'MEDIUM': return 'bg-blue-50 text-blue-700 border-blue-100 ring-1 ring-blue-600/10'
            case 'LOW': return 'bg-slate-50 text-slate-600 border-slate-100 ring-1 ring-slate-600/10'
            default: return 'bg-slate-50 text-slate-600'
        }
    }

    async function handleQuickUpdate(id: string, field: string, value: string) {
        const currentTicket = tickets.find(t => t.id === id)

        // If resolving/closing from quick dropdown without a resolution note, open edit modal first
        if (field === 'status' && (value === 'RESOLVED' || value === 'CLOSED') && currentTicket && !currentTicket.resolution?.trim()) {
            handleEdit({ ...currentTicket, status: value })
            toast.info('Silakan isi Catatan Resolusi (Solution) terlebih dahulu sebelum menyelesaikan tiket.')
            return
        }

        // Optimistic update
        setTickets(tickets.map(t => t.id === id ? { ...t, [field]: value } : t))

        try {
            const res = await fetch('/api/tickets', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, [field]: value }),
            })

            if (!res.ok) {
                let errMsg = 'Gagal memperbarui status tiket'
                try {
                    const errorData = await res.json()
                    if (errorData?.error) errMsg = errorData.error
                } catch {
                    // ignore json parse error
                }
                toast.error(errMsg)
            } else {
                toast.success('Status tiket diperbarui')
            }
        } catch {
            toast.error('Koneksi gagal saat memperbarui tiket')
        } finally {
            fetchTickets() // Always sync with server state & updated timestamps
        }
    }

    // Filter Logic
    const filteredTickets = tickets.filter(ticket => {
        const matchesStatus = filterStatus === 'ALL' || ticket.status === filterStatus
        const matchesPriority = filterPriority === 'ALL' || ticket.priority === filterPriority
        const matchesType = filterType === 'ALL' || ticket.type === filterType
        const matchesAssignee = filterAssignee === 'ALL' ||
            (filterAssignee === 'UNASSIGNED' ? !ticket.assignee : ticket.assignee?.id === filterAssignee)

        const matchesSearch = searchQuery === '' ||
            ticket.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            ticket.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            ticket.id.toLowerCase().includes(searchQuery.toLowerCase())

        return matchesStatus && matchesPriority && matchesType && matchesAssignee && matchesSearch
    })

    // Helper to sort by priority
    const getPriorityScore = (p: string) => {
        switch (p) {
            case 'CRITICAL': return 4
            case 'HIGH': return 3
            case 'MEDIUM': return 2
            case 'LOW': return 1
            default: return 0
        }
    }

    // Group and Sort Tickets
    const kanbanColumns = {
        open: filteredTickets
            .filter(t => t.status === 'OPEN')
            .sort((a, b) => getPriorityScore(b.priority) - getPriorityScore(a.priority)),
        inProgress: filteredTickets
            .filter(t => ['IN_PROGRESS', 'WAITING_FOR_PART'].includes(t.status))
            .sort((a, b) => getPriorityScore(b.priority) - getPriorityScore(a.priority)),
        completed: filteredTickets
            .filter(t => ['RESOLVED', 'CLOSED'].includes(t.status))
            .sort((a, b) => new Date(b.resolvedAt || b.createdAt).getTime() - new Date(a.resolvedAt || a.createdAt).getTime())
    }

    function TicketCard({ ticket }: { ticket: Ticket }) {
        const priorityColor = getPriorityColor(ticket.priority)

        return (
            <div
                className="bg-white dark:bg-slate-800/80 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700/50 p-4 hover:shadow-md hover:-translate-y-1 transition-all duration-200 group cursor-pointer hover:border-blue-400 dark:hover:border-blue-500/50 flex flex-col relative overflow-hidden backdrop-blur-sm"
                onClick={() => handleEdit(ticket)}
            >
                {/* Priority Strip */}
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${priorityColor.replace('bg-', 'bg-').split(' ')[0].replace('50', '500')}`}></div>

                <div className="flex justify-between items-start mb-3 pl-2">
                    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${priorityColor}`}>
                        {ticket.priority}
                    </span>

                    {/* Status Dropdown for Non-Employees */}
                    {session?.user?.role !== 'EMPLOYEE' && (
                        <div className="relative z-10">
                            <select
                                value={ticket.status}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => handleQuickUpdate(ticket.id, 'status', e.target.value)}
                                className={`text-[10px] font-bold uppercase bg-transparent outline-none cursor-pointer hover:text-blue-600 ${getStatusColor(ticket.status).split(' ')[1]}`}
                            >
                                <option value="OPEN">Open</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="WAITING_FOR_PART">Waiting</option>
                                <option value="RESOLVED">Resolved</option>
                                {/* Only Manager/Admin/Super Admin can select Closed directly here, Technician cannot */}
                                {['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(session?.user?.role || '') && <option value="CLOSED">Closed</option>}
                            </select>
                        </div>
                    )}

                    {/* Close Button for Employee (Reporter) */}
                    {session?.user?.role === 'EMPLOYEE' && ticket.status === 'RESOLVED' && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation()
                                if (confirm('Are you sure you want to close this ticket?')) {
                                    handleQuickUpdate(ticket.id, 'status', 'CLOSED')
                                }
                            }}
                            className="text-[10px] font-bold px-2 py-1 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-colors z-10"
                        >
                            Close Ticket
                        </button>
                    )}
                </div>

                <div className="mb-2 pl-2">
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-mono text-slate-400">
                            {ticket.ticketNumber || `#${ticket.id.slice(0, 8).toUpperCase()}`}
                        </span>
                        <span className={`text-[9px] px-2 py-0.5 rounded font-semibold ${ticket.type === 'Incident' ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'bg-sky-50 text-sky-700 border border-sky-100'}`}>
                            {ticket.type || 'Incident'}
                        </span>
                        {ticket.slaDeadline && (
                            <SlaBadge
                                deadline={ticket.slaDeadline}
                                createdAt={ticket.createdAt}
                                status={ticket.status}
                            />
                        )}
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm line-clamp-2 leading-snug group-hover:text-blue-600 transition-colors">{ticket.title}</h4>
                </div>
                <p className="text-xs text-slate-500 line-clamp-3 mb-4 leading-relaxed flex-1 pl-2">{ticket.description}</p>

                <div className="flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-100 pt-3 mt-auto pl-2">
                    <div className="flex items-center gap-2">
                        {ticket.assignee ? (
                            <div className="flex items-center gap-1.5 bg-slate-50 pr-2 rounded-full border border-slate-100">
                                <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-[9px]">
                                    {ticket.assignee.name.charAt(0)}
                                </div>
                                <span className="font-medium text-slate-600 truncate max-w-[80px]">{ticket.assignee.name.split(' ')[0]}</span>
                            </div>
                        ) : (
                            <div className="flex items-center gap-1.5 text-slate-400 italic">
                                <User className="w-3.5 h-3.5" />
                                <span>Unassigned</span>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center text-slate-400">
                        <Clock className="w-3 h-3 mr-1" />
                        {new Date(ticket.createdAt).toLocaleDateString()}
                    </div>
                </div>
            </div>
        )
    }

    function EmptyState() {
        return (
            <div className="text-center py-12 border-2 border-dashed border-slate-300/30 dark:border-slate-600/30 rounded-lg">
                <div className="w-12 h-12 bg-slate-100/50 dark:bg-slate-700/30 rounded-full flex items-center justify-center mx-auto mb-3">
                    <TicketIcon className="w-6 h-6 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-sm font-medium text-slate-400 dark:text-slate-500">No tickets found</p>
            </div>
        )
    }

    if (loading) {
        return (
            <div className="h-[calc(100vh-100px)] flex flex-col">
                <div className="mb-8 flex items-center justify-between">
                    <div className="space-y-2">
                        <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
                        <div className="h-4 w-64 bg-slate-200 rounded animate-pulse" />
                    </div>
                </div>
                <div className="flex-1">
                    <SkeletonKanban />
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-8 animate-in fade-in duration-500 h-[calc(100vh-100px)] flex flex-col">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 flex-shrink-0">
                <div className="flex items-center gap-2">
                    <h1 className="text-3xl font-bold tracking-tight">
                        <span className="text-slate-900 dark:text-slate-100">Tickets Board</span>
                    </h1>
                    <HelpButton pageKey="tickets" />
                </div>
                <p className="text-slate-500 dark:text-slate-400">Manage support requests by status.</p>
                <div className="flex gap-3">
                    <button
                        onClick={async () => {
                            try {
                                const exportData = filteredTickets.map(t => ({
                                    ticketNumber: t.ticketNumber || `#${t.id.slice(0, 8).toUpperCase()}`,
                                    title: t.title,
                                    status: t.status,
                                    priority: t.priority,
                                    reporterName: t.reporter?.name || 'Unknown',
                                    assigneeName: t.assignee?.name || 'Unassigned',
                                    createdAt: formatDateForExport(t.createdAt),
                                    resolvedAt: formatDateForExport(t.resolvedAt),
                                }))
                                await exportToExcel(exportData, ExportConfigs.tickets)
                                toast.success('Excel exported')
                            } catch (e) {
                                console.error(e)
                                toast.error('Failed to export Excel')
                            }
                        }}
                        className="flex items-center rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shadow-sm font-medium"
                    >
                        <FileSpreadsheet className="mr-2 h-4 w-4" />
                        Export Excel
                    </button>
                    <button
                        onClick={async () => {
                            try {
                                await generatePDFReport(filteredTickets.map(t => ({ ...t, assignee: t.assignee || null })))
                                toast.success('PDF exported')
                            } catch (e) {
                                console.error(e)
                                toast.error('Failed to export PDF')
                            }
                        }}
                        className="flex items-center rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shadow-sm font-medium"
                    >
                        <FileText className="mr-2 h-4 w-4" />
                        Export PDF
                    </button>
                    <button
                        onClick={openCreateModal}
                        disabled={!isTicketCreationEnabled}
                        className={`flex items-center rounded-md px-5 py-2.5 text-white transition-all shadow-sm font-medium hover:-translate-y-0.5 ${isTicketCreationEnabled ? 'bg-blue-600 hover:bg-blue-700' : 'bg-slate-400 cursor-not-allowed shadow-none hover:translate-y-0'}`}
                        title={!isTicketCreationEnabled ? "Ticket creation is disabled" : "Create new ticket"}
                    >
                        <Plus className="mr-2 h-4 w-4" />
                        {isTicketCreationEnabled ? 'Create Ticket' : 'Disabled'}
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="p-4 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 flex-shrink-0">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 relative">
                        <input
                            type="text"
                            placeholder="Search tickets..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                        />
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                    </div>

                    <div className="relative">
                        <select
                            value={filterPriority}
                            onChange={(e) => setFilterPriority(e.target.value)}
                            className="appearance-none pl-4 pr-10 py-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 font-medium outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer min-w-[140px]"
                        >
                            <option value="ALL">All Priorities</option>
                            <option value="CRITICAL">Critical</option>
                            <option value="HIGH">High</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="LOW">Low</option>
                        </select>
                        <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
                    </div>

                    <div className="relative">
                        <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className="appearance-none pl-4 pr-10 py-2.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-sm text-slate-900 dark:text-slate-100 font-medium outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer min-w-[140px]"
                        >
                            <option value="ALL">All Types</option>
                            <option value="Incident">Incident</option>
                            <option value="Service Request">Service Request</option>
                        </select>
                        <FileText className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 pointer-events-none" />
                    </div>

                    {(filterPriority !== 'ALL' || filterType !== 'ALL' || searchQuery) && (
                        <button
                            onClick={() => { setFilterPriority('ALL'); setFilterType('ALL'); setSearchQuery('') }}
                            className="px-4 py-2.5 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/40 rounded-md transition-colors"
                        >
                            Reset
                        </button>
                    )}
                </div>
            </div>

            {/* Kanban Board */}
            <div className="flex-1 overflow-x-auto overflow-y-hidden pb-4">
                <div className="flex h-full gap-6 min-w-[1000px] px-1">
                    {/* Column 1: Open */}
                    <div className="flex-1 flex flex-col rounded-2xl border border-slate-200/50 dark:border-slate-700/50 h-full">
                        <div className="p-4 border-b border-slate-200/50 dark:border-slate-700/50 flex justify-between items-center rounded-t-2xl">
                            <div className="flex items-center gap-3">
                                <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                                <h3 className="font-semibold text-slate-700 dark:text-slate-100">Open</h3>
                                <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full text-xs font-medium">{kanbanColumns.open.length}</span>
                            </div>
                        </div>
                        <div className="p-3 space-y-3 overflow-y-auto flex-1 custom-scrollbar">
                            {kanbanColumns.open.map(ticket => (
                                <TicketCard key={ticket.id} ticket={ticket} />
                            ))}
                            {kanbanColumns.open.length === 0 && <EmptyState />}
                        </div>
                    </div>

                    {/* Column 2: In Progress */}
                    <div className="flex-1 flex flex-col rounded-2xl border border-slate-200/50 dark:border-slate-700/50 h-full">
                        <div className="p-4 border-b border-slate-200/50 dark:border-slate-700/50 flex justify-between items-center rounded-t-2xl">
                            <div className="flex items-center gap-3">
                                <div className="w-2.5 h-2.5 rounded-full bg-amber-500"></div>
                                <h3 className="font-semibold text-slate-700 dark:text-slate-100">In Progress</h3>
                                <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full text-xs font-medium">{kanbanColumns.inProgress.length}</span>
                            </div>
                        </div>
                        <div className="p-3 space-y-3 overflow-y-auto flex-1 custom-scrollbar">
                            {kanbanColumns.inProgress.map(ticket => (
                                <TicketCard key={ticket.id} ticket={ticket} />
                            ))}
                            {kanbanColumns.inProgress.length === 0 && <EmptyState />}
                        </div>
                    </div>

                    {/* Column 3: Completed */}
                    <div className="flex-1 flex flex-col rounded-2xl border border-slate-200/50 dark:border-slate-700/50 h-full">
                        <div className="p-4 border-b border-slate-200/50 dark:border-slate-700/50 flex justify-between items-center rounded-t-2xl">
                            <div className="flex items-center gap-3">
                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                                <h3 className="font-semibold text-slate-700 dark:text-slate-100">Completed</h3>
                                <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full text-xs font-medium">{kanbanColumns.completed.length}</span>
                            </div>
                        </div>
                        <div className="p-3 space-y-3 overflow-y-auto flex-1 custom-scrollbar">
                            {kanbanColumns.completed.map(ticket => (
                                <TicketCard key={ticket.id} ticket={ticket} />
                            ))}
                            {kanbanColumns.completed.length === 0 && <EmptyState />}
                        </div>
                    </div>
                </div>
            </div>

            {/* Create/Edit Ticket Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all flex flex-col max-h-[90vh]">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center sticky top-0 backdrop-blur-md z-10">
                            <h2 className="text-xl font-bold text-slate-900">
                                <h2 className="text-xl font-bold text-slate-900">
                                    {editingTicket?.id ? `Edit Ticket ${editingTicket.ticketNumber || '#' + editingTicket.id.slice(0, 8).toUpperCase()}` : 'Create New Ticket'}
                                </h2>
                            </h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            <form
                                id="ticketForm"
                                onSubmit={async (e) => {
                                    e.preventDefault()
                                    if (!editingTicket || isSubmitting) return

                                    // EMPLOYEE cannot save edits to existing tickets
                                    const isEmployee = session?.user?.role === 'EMPLOYEE'
                                    const isEditing = !!editingTicket.id
                                    if (isEmployee && isEditing) return

                                        const needsResolution = isEditing && (editingTicket.status === 'RESOLVED' || editingTicket.status === 'CLOSED')
                                        if (needsResolution && !editingTicket.resolution?.trim()) {
                                            toast.error('Catatan Resolusi (Solution) wajib diisi sebelum tiket diselesaikan.')
                                            return
                                        }

                                        setIsSubmitting(true)
                                        try {
                                            const data = {
                                                title: editingTicket.title,
                                                description: editingTicket.description,
                                                priority: editingTicket.priority,
                                                status: editingTicket.status,
                                                type: editingTicket.type || 'Incident',
                                                assigneeId: editingTicket.assignee?.id || null,
                                                ...(isEditing ? { resolution: editingTicket.resolution?.trim() || '' } : {})
                                            }

                                        let res
                                        if (editingTicket.id) {
                                            res = await fetch('/api/tickets', {
                                                method: 'PUT',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify({ ...data, id: editingTicket.id }),
                                            })
                                        } else {
                                            res = await fetch('/api/tickets', {
                                                method: 'POST',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify(data),
                                            })
                                        }

                                        if (!res.ok) {
                                            const errorData = await res.json()
                                            throw new Error(errorData.error || 'Failed to save ticket')
                                        }

                                        setIsModalOpen(false)
                                        fetchTickets()
                                        toast.success(editingTicket.id ? 'Ticket updated' : 'Ticket created')
                                    } catch (error: any) {
                                        console.error('Error saving ticket:', error)
                                        toast.error(`Error: ${error.message}`)
                                    } finally {
                                        setIsSubmitting(false)
                                    }
                                }} className="space-y-5">
                                <div className="space-y-4">
                                    {/* Templates Section */}
                                    {!editingTicket?.id && isTemplatesEnabled && (
                                        <div className="mb-6">
                                            <h3 className="text-sm font-medium text-slate-700 mb-3">Quick Templates</h3>
                                            <TicketTemplates onSelect={(template) => {
                                                setEditingTicket(prev => prev ? ({
                                                    ...prev,
                                                    title: template.title,
                                                    description: template.description,
                                                    priority: template.priority
                                                }) : null)
                                            }} />
                                            <div className="relative my-6">
                                                <div className="absolute inset-0 flex items-center">
                                                    <span className="w-full border-t border-slate-200" />
                                                </div>
                                                <div className="relative flex justify-center text-xs uppercase">
                                                    <span className="bg-white px-2 text-slate-500">Or Create Manually</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {(() => {
                                        // Title & Description are IMMUTABLE after creation for ALL roles
                                        const isEditing = !!editingTicket?.id
                                        const isContentReadOnly = isEditing // Always read-only when editing

                                        // Priority & Status editable by TECHNICIAN/MANAGER only
                                        const isEmployee = session?.user?.role === 'EMPLOYEE'
                                        const canEditControls = !isEmployee

                                        return (
                                            <>
                                                <div>
                                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                                        Issue Title
                                                        {isContentReadOnly && <span className="ml-2 text-xs text-slate-400 font-normal">(Original report - cannot be edited)</span>}
                                                    </label>
                                                    <input
                                                        name="title"
                                                        value={editingTicket?.title || ''}
                                                        onChange={(e) => setEditingTicket(prev => prev ? ({ ...prev, title: e.target.value }) : null)}
                                                        placeholder="E.g., Printer not working"
                                                        required
                                                        readOnly={isContentReadOnly}
                                                        className={`w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none ${isContentReadOnly ? 'cursor-not-allowed opacity-70 bg-slate-100' : ''}`}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                                        Description
                                                        {isContentReadOnly && <span className="ml-2 text-xs text-slate-400 font-normal">(Original report)</span>}
                                                    </label>
                                                    <textarea
                                                        name="description"
                                                        value={editingTicket?.description || ''}
                                                        onChange={(e) => setEditingTicket(prev => prev ? ({ ...prev, description: e.target.value }) : null)}
                                                        placeholder="Describe the issue in detail..."
                                                        required
                                                        readOnly={isContentReadOnly}
                                                        className={`w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none h-32 resize-none ${isContentReadOnly ? 'cursor-not-allowed opacity-70 bg-slate-100' : ''}`}
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Ticket Type</label>
                                                    <div className="relative">
                                                        <select
                                                            name="type"
                                                            value={editingTicket?.type || 'Incident'}
                                                            onChange={(e) => setEditingTicket(prev => prev ? ({ ...prev, type: e.target.value }) : null)}
                                                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none"
                                                        >
                                                            <option value="Incident">Incident</option>
                                                            <option value="Service Request">Service Request</option>
                                                        </select>
                                                        <FileText className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
                                                        <div className="relative">
                                                            <select
                                                                name="priority"
                                                                value={editingTicket?.priority || 'MEDIUM'}
                                                                onChange={(e) => setEditingTicket(prev => prev ? ({ ...prev, priority: e.target.value }) : null)}
                                                                disabled={!canEditControls && isEditing}
                                                                className={`w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none ${(!canEditControls && isEditing) ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                            >
                                                                <option value="LOW">Low Priority</option>
                                                                <option value="MEDIUM">Medium Priority</option>
                                                                <option value="HIGH">High Priority</option>
                                                                <option value="CRITICAL">Critical</option>
                                                            </select>
                                                            <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                                                        <div className="relative">
                                                            <select
                                                                name="status"
                                                                value={editingTicket?.status || 'OPEN'}
                                                                onChange={(e) => setEditingTicket(prev => prev ? ({ ...prev, status: e.target.value }) : null)}
                                                                disabled={!canEditControls}
                                                                className={`w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none ${!canEditControls ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                            >
                                                                <option value="OPEN">Open</option>
                                                                <option value="IN_PROGRESS">In Progress</option>
                                                                <option value="WAITING_FOR_PART">Waiting for Part</option>
                                                                <option value="RESOLVED">Resolved</option>
                                                                {/* Only Manager/Admin/Super Admin can select Closed manually in modal, or if it's already closed */}
                                                                {(['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(session?.user?.role || '') || editingTicket?.status === 'CLOSED') && (
                                                                    <option value="CLOSED">Closed</option>
                                                                )}
                                                            </select>
                                                            <Clock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Resolution / Solution note (required for RESOLVED or CLOSED) */}
                                                {isEditing && (
                                                    <div>
                                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">
                                                            Catatan Resolusi (Solution)
                                                            {(editingTicket?.status === 'RESOLVED' || editingTicket?.status === 'CLOSED') && (
                                                                <span className="ml-1 text-rose-500">*</span>
                                                            )}
                                                        </label>
                                                        <textarea
                                                            name="resolution"
                                                            value={editingTicket?.resolution || ''}
                                                            onChange={(e) => setEditingTicket(prev => prev ? ({ ...prev, resolution: e.target.value }) : null)}
                                                            placeholder="Jelaskan tindakan perbaikan atau solusi yang dilakukan..."
                                                            required={editingTicket?.status === 'RESOLVED' || editingTicket?.status === 'CLOSED'}
                                                            readOnly={!canEditControls}
                                                            className={`w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all outline-none h-24 resize-none ${!canEditControls ? 'cursor-not-allowed opacity-70 bg-slate-100' : ''}`}
                                                        />
                                                        {(editingTicket?.status === 'RESOLVED' || editingTicket?.status === 'CLOSED') && !editingTicket?.resolution?.trim() && (
                                                            <p className="mt-1 text-xs text-rose-600">Wajib diisi sebelum tiket dapat diselesaikan.</p>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Only show Assign dropdown for non-EMPLOYEE roles */}
                                                {editingTicket && session?.user?.role !== 'EMPLOYEE' && (
                                                    <div>
                                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Assign To</label>
                                                        <div className="relative">
                                                            <select
                                                                name="assigneeId"
                                                                value={editingTicket.assignee?.id || ''}
                                                                onChange={(e) => setEditingTicket(prev => prev ? ({ ...prev, assignee: { ...prev.assignee, id: e.target.value, name: '' } }) : null)}
                                                                className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none"
                                                            >
                                                                <option value="">Unassigned</option>
                                                                {/* Filter users based on role hierarchy:
                                                                    - TECHNICIAN can only assign to TECHNICIAN
                                                                    - MANAGER/ADMIN/SUPER_ADMIN can assign to TECHNICIAN or MANAGER */}
                                                                {users
                                                                    .filter(user => {
                                                                        const currentRole = session?.user?.role

                                                                        // Explicit Role Checks
                                                                        if (currentRole === 'TECHNICIAN') {
                                                                            return user.role === 'TECHNICIAN'
                                                                        }

                                                                        if (['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(currentRole || '')) {
                                                                            return ['TECHNICIAN', 'MANAGER'].includes(user.role)
                                                                        }

                                                                        // Default: Show no one if role is unknown or not authorized to assign
                                                                        return false
                                                                    })
                                                                    .map(user => (
                                                                        <option key={user.id} value={user.id}>
                                                                            {user.name} ({user.role})
                                                                        </option>
                                                                    ))}
                                                            </select>
                                                            <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                                        </div>
                                                    </div>
                                                )}
                                            </>
                                        )
                                    })()}
                                </div>

                            </form>

                            {/* Spare Parts Section */}
                            {editingTicket && editingTicket.id && (
                                <div className="border-t border-slate-100 pt-6">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-lg font-bold text-slate-900">Spare Parts & Consumables</h3>
                                        {session?.user?.role !== 'EMPLOYEE' && (
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={openReturnModal}
                                                    className="text-xs font-bold px-3 py-1.5 bg-amber-50 text-amber-600 rounded-md hover:bg-amber-100 transition-colors flex items-center"
                                                >
                                                    <Clock className="w-3 h-3 mr-1" /> Return/Swap
                                                </button>
                                                <button
                                                    onClick={openPartRequestModal}
                                                    className="text-xs font-bold px-3 py-1.5 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition-colors flex items-center"
                                                >
                                                    <Plus className="w-3 h-3 mr-1" /> Add Part
                                                </button>
                                            </div>
                                        )}
                                    </div>

                                    {usedParts.length === 0 ? (
                                        <p className="text-sm text-slate-400 italic mb-4">No parts used yet.</p>
                                    ) : (
                                        <div className="space-y-2 mb-4">
                                            {usedParts.map((part: any) => (
                                                <div key={part.id} className="flex justify-between items-center bg-slate-50 p-2 rounded-md text-sm border border-slate-100">
                                                    <div className="flex items-center gap-2">
                                                        <Package className="w-4 h-4 text-slate-400" />
                                                        <span className="font-medium text-slate-700">{part.Inventory.name}</span>
                                                        <span className="text-slate-400 text-xs">({part.Inventory.sku})</span>
                                                    </div>
                                                    <div className="font-bold text-slate-900">
                                                        {part.quantity} {part.Inventory.unit}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}

                            {editingTicket && (
                                <div className="border-t border-slate-100 pt-6">
                                    <AttachmentUpload ticketId={editingTicket.id} />
                                </div>
                            )}

                            {/* Comments Section - Only show for existing tickets */}
                            {editingTicket && editingTicket.id && (
                                <div className="border-t border-slate-100 pt-6">
                                    <h3 className="text-lg font-bold text-slate-900 mb-4">Comments</h3>

                                    <div className="space-y-4 mb-6 max-h-60 overflow-y-auto">
                                        {loadingComments ? (
                                            <p className="text-sm text-slate-500">Loading comments...</p>
                                        ) : comments.length === 0 ? (
                                            <p className="text-sm text-slate-400 italic">No comments yet.</p>
                                        ) : (
                                            comments.map(comment => (
                                                <div key={comment.id} className="bg-slate-50 rounded-lg p-3 text-sm">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="font-semibold text-slate-700">{comment.user.name}</span>
                                                        <span className="text-xs text-slate-400">{new Date(comment.createdAt).toLocaleString()}</span>
                                                    </div>
                                                    <p className="text-slate-600">{comment.content}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>

                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={newComment}
                                            onChange={(e) => setNewComment(e.target.value)}
                                            placeholder="Write a comment..."
                                            className="flex-1 rounded-md border-slate-200 bg-slate-50 px-4 py-2 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault()
                                                    handleAddComment(e)
                                                }
                                            }}
                                        />
                                        <button
                                            type="button"
                                            onClick={handleAddComment}
                                            disabled={!newComment.trim()}
                                            className="px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            Send
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center sticky bottom-0 backdrop-blur-md z-10">
                            <div className="flex items-center">
                                {/* Convert to Task button */}
                                {editingTicket?.id && session?.user?.role !== 'EMPLOYEE' && (!editingTicket.tasks || editingTicket.tasks.length === 0) && (
                                    <button
                                        type="button"
                                        onClick={() => handleConvertToTask(editingTicket)}
                                        disabled={isConverting}
                                        className={`flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-md transition-all shadow-sm text-sm ${isConverting ? 'opacity-50 cursor-wait' : ''}`}
                                    >
                                        {isConverting ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Converting...
                                            </>
                                        ) : (
                                            <>
                                                <CheckSquare className="w-4 h-4" />
                                                Convert to Task
                                            </>
                                        )}
                                    </button>
                                )}

                                {/* Converted status */}
                                {editingTicket?.id && editingTicket.tasks && editingTicket.tasks.length > 0 && (
                                    <div className="flex items-center gap-2 text-emerald-650 dark:text-emerald-500 text-sm font-semibold">
                                        <CheckSquare className="w-4 h-4 text-emerald-500" />
                                        <span>Converted to Task</span>
                                        {['MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(session?.user?.role || '') && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setIsModalOpen(false)
                                                    router.push('/dashboard/tasks')
                                                }}
                                                className="ml-2 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center"
                                            >
                                                View Task
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-md transition-colors"
                                >
                                    Cancel
                                </button>
                                {/* Hide Save button for EMPLOYEE editing existing tickets */}
                                {!(session?.user?.role === 'EMPLOYEE' && editingTicket?.id) && (
                                    <button
                                        type="submit"
                                        form="ticketForm"
                                        disabled={isSubmitting}
                                        className={`px-5 py-2.5 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition-all shadow-sm ${isSubmitting ? 'opacity-50 cursor-wait' : ''}`}
                                    >
                                        {isSubmitting ? 'Submitting...' : (editingTicket?.id ? 'Save Changes' : 'Submit Ticket')}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div >
            )
            }


            {/* Part Request Modal */}
            {isPartRequestModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-900">Request Part</h3>
                            <button onClick={() => setIsPartRequestModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleRequestPart} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Select Item</label>
                                <select
                                    value={selectedPartId}
                                    onChange={(e) => setSelectedPartId(e.target.value)}
                                    required
                                    className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                >
                                    <option value="">-- Select Item --</option>
                                    {inventoryItems.map(item => (
                                        <option key={item.id} value={item.id} disabled={item.quantity <= 0}>
                                            {item.name} (Stock: {item.quantity} {item.unit})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={partQuantity}
                                    onChange={(e) => setPartQuantity(parseInt(e.target.value))}
                                    required
                                    className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                />
                            </div>
                            <div className="pt-2 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsPartRequestModalOpen(false)}
                                    className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-md transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={requestingPart}
                                    className="px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 disabled:opacity-50 transition-all flex items-center"
                                >
                                    {requestingPart ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                    Confirm Request
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Return/Disposal Modal */}
            {isReturnModalOpen && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[70] p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                            <h3 className="font-bold text-lg text-slate-900">Return / Dispose Item</h3>
                            <button onClick={() => setIsReturnModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleReturnPart} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Select Item used previously</label>
                                <select
                                    value={returnItemId}
                                    onChange={(e) => setReturnItemId(e.target.value)}
                                    required
                                    className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                >
                                    <option value="">-- Select Item to Return --</option>
                                    {inventoryItems.map(item => (
                                        <option key={item.id} value={item.id}>
                                            {item.name} ({item.sku})
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs text-slate-500 mt-1">Select the broken part you are replacing.</p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Condition</label>
                                <div className="grid grid-cols-3 gap-3">
                                    <label className={`cursor-pointer border rounded-lg p-3 text-center transition-all ${returnCondition === 'GOOD' ? 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500' : 'border-slate-200 hover:border-emerald-200'}`}>
                                        <input
                                            type="radio"
                                            name="condition"
                                            value="GOOD"
                                            checked={returnCondition === 'GOOD'}
                                            onChange={() => setReturnCondition('GOOD')}
                                            className="hidden"
                                        />
                                        <span className="block font-bold text-sm">GOOD (Restock)</span>
                                        <span className="text-[10px] text-slate-500">Add back to inventory</span>
                                    </label>
                                    <label className={`cursor-pointer border rounded-lg p-3 text-center transition-all ${returnCondition === 'REPAIR' ? 'border-orange-500 bg-orange-50 text-orange-700 ring-1 ring-orange-500' : 'border-slate-200 hover:border-orange-200'}`}>
                                        <input
                                            type="radio"
                                            name="condition"
                                            value="REPAIR"
                                            checked={returnCondition === 'REPAIR'}
                                            onChange={() => setReturnCondition('REPAIR')}
                                            className="hidden"
                                        />
                                        <span className="block font-bold text-sm">REPAIR (Service)</span>
                                        <span className="text-[10px] text-slate-500">Send to repair queue</span>
                                    </label>
                                    <label className={`cursor-pointer border rounded-lg p-3 text-center transition-all ${returnCondition === 'BAD' ? 'border-red-500 bg-red-50 text-red-700 ring-1 ring-red-500' : 'border-slate-200 hover:border-red-200'}`}>
                                        <input
                                            type="radio"
                                            name="condition"
                                            value="BAD"
                                            checked={returnCondition === 'BAD'}
                                            onChange={() => setReturnCondition('BAD')}
                                            className="hidden"
                                        />
                                        <span className="block font-bold text-sm">BAD (Dispose)</span>
                                        <span className="text-[10px] text-slate-500">Log as waste</span>
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={returnQuantity}
                                        onChange={(e) => setReturnQuantity(parseInt(e.target.value))}
                                        required
                                        className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Notes (Optional)</label>
                                <textarea
                                    value={returnNotes}
                                    onChange={(e) => setReturnNotes(e.target.value)}
                                    placeholder="Serial number, damage details, etc."
                                    className="w-full rounded-md border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none h-20 resize-none"
                                />
                            </div>

                            <div className="pt-2 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsReturnModalOpen(false)}
                                    className="px-4 py-2 text-slate-600 font-medium hover:bg-slate-100 rounded-md transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isReturning}
                                    className={`px-4 py-2 text-white font-medium rounded-md transition-all flex items-center ${returnCondition === 'GOOD' ? 'bg-emerald-600 hover:bg-emerald-700' : returnCondition === 'REPAIR' ? 'bg-orange-600 hover:bg-orange-700' : 'bg-red-600 hover:bg-red-700'}`}
                                >
                                    {isReturning ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                    Confirm {returnCondition === 'GOOD' ? 'Restock' : returnCondition === 'REPAIR' ? 'Service' : 'Disposal'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div >
    )
}
