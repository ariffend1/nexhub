'use client'

import { useState, useEffect } from 'react'
import { Plus, Ticket as TicketIcon, User, Clock, AlertCircle, CheckCircle } from 'lucide-react'

interface Ticket {
    id: string
    title: string
    description: string
    status: string
    priority: string
    reporter: { name: string }
    assignee?: { id: string, name: string }
    asset?: { name: string }
    createdAt: string
    assignedAt?: string
    resolvedAt?: string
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
    const [tickets, setTickets] = useState<Ticket[]>([])
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingTicket, setEditingTicket] = useState<Ticket | null>(null)

    // Comments State
    const [comments, setComments] = useState<Comment[]>([])
    const [newComment, setNewComment] = useState('')
    const [loadingComments, setLoadingComments] = useState(false)

    useEffect(() => {
        fetchTickets()
        fetchUsers()
    }, [])

    async function fetchTickets() {
        try {
            const res = await fetch('/api/tickets')
            const data = await res.json()
            setTickets(data)
        } catch (error) {
            console.error('Failed to fetch tickets', error)
        } finally {
            setLoading(false)
        }
    }

    async function fetchUsers() {
        try {
            const res = await fetch('/api/users')
            const data = await res.json()
            setUsers(data)
        } catch (error) {
            console.error('Failed to fetch users', error)
        }
    }

    async function fetchComments(ticketId: string) {
        setLoadingComments(true)
        try {
            const res = await fetch(`/api/tickets/comments?ticketId=${ticketId}`)
            const data = await res.json()
            setComments(data)
        } catch (error) {
            console.error('Failed to fetch comments', error)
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
            }
        } catch (error) {
            console.error('Failed to add comment', error)
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Are you sure you want to delete this ticket?')) return
        await fetch(`/api/tickets?id=${id}`, { method: 'DELETE' })
        fetchTickets()
    }

    function handleEdit(ticket: Ticket) {
        setEditingTicket(ticket)
        setIsModalOpen(true)
        fetchComments(ticket.id)
    }

    function openCreateModal() {
        setEditingTicket(null)
        setComments([])
        setIsModalOpen(true)
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'OPEN': return 'bg-blue-600 text-white border-blue-600'
            case 'IN_PROGRESS': return 'bg-yellow-500 text-white border-yellow-500'
            case 'WAITING_FOR_PART': return 'bg-orange-500 text-white border-orange-500'
            case 'RESOLVED': return 'bg-green-600 text-white border-green-600'
            case 'CLOSED': return 'bg-red-600 text-white border-red-600'
            default: return 'bg-slate-100 text-slate-800 border-slate-200'
        }
    }

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'CRITICAL': return 'text-red-600 font-bold'
            case 'HIGH': return 'text-orange-600 font-semibold'
            case 'MEDIUM': return 'text-blue-600'
            default: return 'text-gray-600'
        }
    }

    async function handleQuickUpdate(id: string, field: string, value: string) {
        // Optimistic update
        setTickets(tickets.map(t => t.id === id ? { ...t, [field]: value } : t))

        await fetch('/api/tickets', {
            method: 'PUT',
            body: JSON.stringify({ id, [field]: value }),
        })
        fetchTickets() // Refresh to get updated timestamps
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-slate-900">Tickets</h1>
                <button
                    onClick={openCreateModal}
                    className="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Ticket
                </button>
            </div>

            {/* Kanban-like Grid for MVP */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    <p>Loading tickets...</p>
                ) : tickets.length === 0 ? (
                    <p className="text-slate-500">No tickets found.</p>
                ) : (
                    tickets.map((ticket) => (
                        <div key={ticket.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-all flex flex-col h-full">
                            <div className="flex justify-between items-start mb-3">
                                <div className="relative">
                                    <select
                                        value={ticket.status}
                                        onChange={(e) => handleQuickUpdate(ticket.id, 'status', e.target.value)}
                                        className={`appearance-none pl-3 pr-8 py-1 rounded-full text-xs font-bold uppercase tracking-wide cursor-pointer outline-none transition-colors border ${getStatusColor(ticket.status)}`}
                                    >
                                        <option value="OPEN" className="bg-white text-slate-900">Open</option>
                                        <option value="IN_PROGRESS" className="bg-white text-slate-900">In Progress</option>
                                        <option value="WAITING_FOR_PART" className="bg-white text-slate-900">Waiting Part</option>
                                        <option value="RESOLVED" className="bg-white text-slate-900">Resolved</option>
                                        <option value="CLOSED" className="bg-white text-slate-900">Closed (Batal)</option>
                                    </select>
                                </div>
                                <span className={`text-xs ${getPriorityColor(ticket.priority)} flex items-center`}>
                                    <AlertCircle className="w-3 h-3 mr-1" />
                                    {ticket.priority}
                                </span>
                            </div>

                            <h3 className="text-lg font-bold text-slate-900 mb-2">{ticket.title}</h3>
                            <p className="text-slate-600 text-sm mb-4 line-clamp-2 leading-relaxed flex-grow">{ticket.description}</p>

                            <div className="border-t border-slate-100 pt-3 space-y-2 mt-auto">
                                <div className="flex items-center text-xs text-slate-500">
                                    <User className="w-3 h-3 mr-2 text-slate-400" />
                                    Reporter: <span className="font-medium text-slate-700 ml-1">{ticket.reporter?.name || 'Unknown'}</span>
                                </div>
                                <div className="flex items-center text-xs text-slate-500">
                                    <TicketIcon className="w-3 h-3 mr-2 text-slate-400" />
                                    Assignee:
                                    <select
                                        value={ticket.assignee?.id || ''} // Assuming ticket.assignee has ID, if not we might need to adjust fetch
                                        onChange={(e) => handleQuickUpdate(ticket.id, 'assigneeId', e.target.value)}
                                        className="ml-1 bg-transparent text-blue-600 font-medium outline-none cursor-pointer max-w-[150px]"
                                    >
                                        <option value="">Unassigned</option>
                                        {users.map(u => (
                                            <option key={u.id} value={u.id}>{u.name}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Timestamps */}
                                <div className="grid grid-cols-2 gap-x-2 gap-y-1 mt-2 pt-2 border-t border-slate-50 text-[10px] text-slate-400">
                                    <div className="flex items-center" title="Created At">
                                        <Clock className="w-3 h-3 mr-1" />
                                        Created: {new Date(ticket.createdAt).toLocaleDateString()} {new Date(ticket.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    {ticket.assignedAt && (
                                        <div className="flex items-center text-blue-400" title="Assigned At">
                                            <User className="w-3 h-3 mr-1" />
                                            Assigned: {new Date(ticket.assignedAt).toLocaleDateString()}
                                        </div>
                                    )}
                                    {ticket.resolvedAt && (
                                        <div className="flex items-center text-green-500 col-span-2" title="Resolved At">
                                            <CheckCircle className="w-3 h-3 mr-1" />
                                            Resolved: {new Date(ticket.resolvedAt).toLocaleDateString()} {new Date(ticket.resolvedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 flex gap-2">
                                <button onClick={() => handleEdit(ticket)} className="flex-1 px-3 py-2 bg-slate-50 text-slate-600 text-sm font-medium rounded-xl hover:bg-blue-50 hover:text-blue-600 border border-slate-200 transition-colors">
                                    Edit
                                </button>
                                <button onClick={() => handleDelete(ticket.id)} className="flex-1 px-3 py-2 bg-red-50 text-red-600 text-sm font-medium rounded-xl hover:bg-red-100 border border-red-200 transition-colors">
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Create/Edit Ticket Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all flex flex-col max-h-[90vh]">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center sticky top-0 backdrop-blur-md z-10">
                            <h2 className="text-xl font-bold text-slate-900">{editingTicket ? 'Edit Ticket' : 'Create New Ticket'}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                <Plus className="w-6 h-6 rotate-45" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            <form id="ticketForm" onSubmit={async (e) => {
                                e.preventDefault()
                                const formData = new FormData(e.currentTarget)
                                const data = Object.fromEntries(formData)

                                if (editingTicket) {
                                    await fetch('/api/tickets', {
                                        method: 'PUT',
                                        body: JSON.stringify({ ...data, id: editingTicket.id }),
                                    })
                                } else {
                                    await fetch('/api/tickets', {
                                        method: 'POST',
                                        body: JSON.stringify(data),
                                    })
                                }

                                setIsModalOpen(false)
                                fetchTickets()
                            }} className="space-y-5">
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Issue Title</label>
                                        <input
                                            name="title"
                                            defaultValue={editingTicket?.title}
                                            placeholder="E.g., Printer not working"
                                            required
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                                        <textarea
                                            name="description"
                                            defaultValue={editingTicket?.description}
                                            placeholder="Describe the issue in detail..."
                                            required
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none h-32 resize-none"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
                                            <div className="relative">
                                                <select
                                                    name="priority"
                                                    defaultValue={editingTicket?.priority}
                                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none"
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
                                                    defaultValue={editingTicket?.status || 'OPEN'}
                                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none"
                                                >
                                                    <option value="OPEN">Open</option>
                                                    <option value="IN_PROGRESS">In Progress</option>
                                                    <option value="RESOLVED">Resolved</option>
                                                    <option value="CLOSED">Closed</option>
                                                </select>
                                                <Clock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                            </div>
                                        </div>
                                    </div>

                                    {editingTicket && (
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1.5">Assign To</label>
                                            <div className="relative">
                                                <select
                                                    name="assigneeId"
                                                    defaultValue={editingTicket.assignee?.id || ''}
                                                    className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none"
                                                >
                                                    <option value="">Unassigned</option>
                                                    {users.map(user => (
                                                        <option key={user.id} value={user.id}>
                                                            {user.name} ({user.role})
                                                        </option>
                                                    ))}
                                                </select>
                                                <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </form>

                            {/* Comments Section */}
                            {editingTicket && (
                                <div className="border-t border-slate-100 pt-6">
                                    <h3 className="text-lg font-bold text-slate-900 mb-4">Comments</h3>

                                    <div className="space-y-4 mb-6 max-h-60 overflow-y-auto">
                                        {loadingComments ? (
                                            <p className="text-sm text-slate-500">Loading comments...</p>
                                        ) : comments.length === 0 ? (
                                            <p className="text-sm text-slate-400 italic">No comments yet.</p>
                                        ) : (
                                            comments.map(comment => (
                                                <div key={comment.id} className="bg-slate-50 rounded-xl p-3 text-sm">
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
                                            className="flex-1 rounded-xl border-slate-200 bg-slate-50 px-4 py-2 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none"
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
                                            className="px-4 py-2 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        >
                                            Send
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3 sticky bottom-0 backdrop-blur-md z-10">
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="ticketForm"
                                className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition-all shadow-lg shadow-blue-500/30"
                            >
                                {editingTicket ? 'Save Changes' : 'Submit Ticket'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
