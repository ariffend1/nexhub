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

export default function TicketsPage() {
    const [tickets, setTickets] = useState<Ticket[]>([])
    const [loading, setLoading] = useState(true)
    const [isModalOpen, setIsModalOpen] = useState(false)

    useEffect(() => {
        fetchTickets()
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
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition-colors"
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
                        <div key={ticket.id} className="bg-white rounded-lg shadow-sm border border-slate-200 p-5 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-3">
                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(ticket.status)}`}>
                                    {ticket.status}
                                </span>
                                <span className={`text-xs ${getPriorityColor(ticket.priority)} flex items-center`}>
                                    <AlertCircle className="w-3 h-3 mr-1" />
                                    {ticket.priority}
                                </span>
                            </div>

                            <h3 className="text-lg font-semibold text-slate-900 mb-2">{ticket.title}</h3>
                            <p className="text-slate-600 text-sm mb-4 line-clamp-2">{ticket.description}</p>

                            <div className="border-t border-slate-100 pt-3 space-y-2">
                                <div className="flex items-center text-xs text-slate-500">
                                    <User className="w-3 h-3 mr-2" />
                                    Reporter: {ticket.reporter?.name || 'Unknown'}
                                </div>
                                <div className="flex items-center text-xs text-slate-500">
                                    <TicketIcon className="w-3 h-3 mr-2" />
                                    Assignee: {ticket.assignee?.name || 'Unassigned'}
                                </div>
                                {ticket.asset && (
                                    <div className="flex items-center text-xs text-slate-500">
                                        <Box className="w-3 h-3 mr-2" />
                                        Asset: {ticket.asset.name}
                                    </div>
                                )}
                                <div className="flex items-center text-xs text-slate-400">
                                    <Clock className="w-3 h-3 mr-2" />
                                    {new Date(ticket.createdAt).toLocaleDateString()}
                                </div>
                            </div>

                            <div className="mt-4 flex gap-2">
                                <button className="flex-1 px-3 py-1.5 bg-slate-50 text-slate-600 text-sm rounded hover:bg-slate-100 border border-slate-200">
                                    View Details
                                </button>
                                {ticket.status === 'OPEN' && (
                                    <button className="flex-1 px-3 py-1.5 bg-blue-50 text-blue-600 text-sm rounded hover:bg-blue-100 border border-blue-200">
                                        Take Ticket
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Create Ticket Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md">
                        <h2 className="text-xl font-bold mb-4">Create New Ticket</h2>
                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            const data = Object.fromEntries(formData)
                            await fetch('/api/tickets', {
                                method: 'POST',
                                body: JSON.stringify(data),
                            })
                            setIsModalOpen(false)
                            fetchTickets()
                        }}>
                            <div className="space-y-4">
                                <input name="title" placeholder="Issue Title" required className="w-full border p-2 rounded text-slate-900" />
                                <textarea name="description" placeholder="Describe the issue..." required className="w-full border p-2 rounded h-24 text-slate-900" />
                                <select name="priority" className="w-full border p-2 rounded text-slate-900">
                                    <option value="LOW">Low Priority</option>
                                    <option value="MEDIUM">Medium Priority</option>
                                    <option value="HIGH">High Priority</option>
                                    <option value="CRITICAL">Critical</option>
                                </select>
                                {/* Asset Selection could go here */}
                            </div>
                            <div className="mt-6 flex justify-end gap-2">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-600">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Submit Ticket</button>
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
