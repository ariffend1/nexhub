'use client'

import { useState, useEffect } from 'react'
import { Plus, Ticket as TicketIcon, User, Clock, AlertCircle } from 'lucide-react'

interface Ticket {
    id: string
    title: string
    description: string
    status: string
    priority: string
    reporter: { name: string }
    assignee?: { name: string }
    asset?: { name: string }
    createdAt: string
}

interface User {
    id: string
    name: string
    role: string
}

export default function TicketsPage() {
    const [tickets, setTickets] = useState<Ticket[]>([])
    const [users, setUsers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [editingTicket, setEditingTicket] = useState<Ticket | null>(null)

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

    async function handleDelete(id: string) {
        if (!confirm('Are you sure you want to delete this ticket?')) return
        await fetch(`/api/tickets?id=${id}`, { method: 'DELETE' })
        fetchTickets()
    }

    function handleEdit(ticket: Ticket) {
        setEditingTicket(ticket)
        setIsModalOpen(true)
    }

    function openCreateModal() {
        setEditingTicket(null)
        setIsModalOpen(true)
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'OPEN': return 'bg-blue-100 text-blue-800'
            case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800'
            case 'RESOLVED': return 'bg-green-100 text-green-800'
            case 'CLOSED': return 'bg-gray-100 text-gray-800'
            default: return 'bg-gray-100 text-gray-800'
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
                        <div key={ticket.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-3">
                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${getStatusColor(ticket.status)}`}>
                                    {ticket.status}
                                </span>
                                <span className={`text-xs ${getPriorityColor(ticket.priority)} flex items-center`}>
                                    <AlertCircle className="w-3 h-3 mr-1" />
                                    {ticket.priority}
                                </span>
                            </div>

                            <h3 className="text-lg font-bold text-slate-900 mb-2">{ticket.title}</h3>
                            <p className="text-slate-600 text-sm mb-4 line-clamp-2 leading-relaxed">{ticket.description}</p>

                            <div className="border-t border-slate-100 pt-3 space-y-2">
                                <div className="flex items-center text-xs text-slate-500">
                                    <User className="w-3 h-3 mr-2 text-slate-400" />
                                    Reporter: <span className="font-medium text-slate-700 ml-1">{ticket.reporter?.name || 'Unknown'}</span>
                                </div>
                                <div className="flex items-center text-xs text-slate-500">
                                    <TicketIcon className="w-3 h-3 mr-2 text-slate-400" />
                                    Assignee: <span className={`ml-1 font-medium ${ticket.assignee ? 'text-blue-600' : 'text-slate-400 italic'}`}>
                                        {ticket.assignee?.name || 'Unassigned'}
                                    </span>
                                </div>
                                {ticket.asset && (
                                    <div className="flex items-center text-xs text-slate-500">
                                        <Box className="w-3 h-3 mr-2 text-slate-400" />
                                        Asset: <span className="font-medium text-slate-700 ml-1">{ticket.asset.name}</span>
                                    </div>
                                )}
                                <div className="flex items-center text-xs text-slate-400">
                                    <Clock className="w-3 h-3 mr-2" />
                                    {new Date(ticket.createdAt).toLocaleDateString()}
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
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center sticky top-0 backdrop-blur-md z-10">
                            <h2 className="text-xl font-bold text-slate-900">{editingTicket ? 'Edit Ticket' : 'Create New Ticket'}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                <Plus className="w-6 h-6 rotate-45" />
                            </button>
                        </div>

                        <form onSubmit={async (e) => {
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
                        }} className="p-6 space-y-5">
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
                                                defaultValue={editingTicket.assignee?.name ? undefined : ''} // This is tricky with names, better to use ID if available in Ticket type
                                                className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all outline-none appearance-none"
                                            >
                                                <option value="">Unassigned</option>
                                                {users.map(user => (
                                                    <option key={user.id} value={user.id} selected={editingTicket.assignee?.name === user.name}>
                                                        {user.name} ({user.role})
                                                    </option>
                                                ))}
                                            </select>
                                            <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 focus:ring-4 focus:ring-blue-500/20 transition-all shadow-lg shadow-blue-500/30"
                                >
                                    {editingTicket ? 'Save Changes' : 'Submit Ticket'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

function Box(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5" />
            <path d="M12 22v-10" />
        </svg>
    )
}
