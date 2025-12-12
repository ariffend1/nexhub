'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Calendar, ChevronRight, CheckCircle, Clock, FileText } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'

interface Opname {
    id: string
    date: string
    status: string
    notes: string
    createdBy: { name: string }
    _count: { items: number }
}

export default function OpnameListPage() {
    const { data: session } = useSession()
    const router = useRouter()
    const [opnames, setOpnames] = useState<Opname[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchOpnames()
    }, [])

    async function fetchOpnames() {
        try {
            const res = await fetch('/api/inventory/opname')
            const data = await res.json()
            if (Array.isArray(data)) setOpnames(data)
        } catch (error) {
            console.error('Failed to fetch opnames', error)
        } finally {
            setLoading(false)
        }
    }

    async function handleStartOpname() {
        // 1. Check for existing active opname
        const activeOpname = opnames.find(o => o.status === 'IN_PROGRESS')
        if (activeOpname) {
            if (confirm(`There is already an active Stock Opname (${new Date(activeOpname.date).toLocaleDateString()}). Do you want to continue that one instead?`)) {
                router.push(`/dashboard/inventory/opname/${activeOpname.id}`)
                return
            }
            // If they say No, we allow creating a new one (or we could block it)
            if (!confirm('Are you sure you want to start a NEW opname session? This might cause confusion.')) return
        }

        const notes = prompt('Enter notes for this Stock Opname (optional):')
        if (notes === null) return

        try {
            const res = await fetch('/api/inventory/opname', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ notes })
            })
            const data = await res.json()
            if (res.ok) {
                console.log('Opname created, redirecting to:', `/dashboard/inventory/opname/${data.id}`)
                router.push(`/dashboard/inventory/opname/${data.id}`)
            } else {
                alert('Failed to start opname: ' + (data.error || 'Unknown error'))
            }
        } catch (error) {
            console.error('Failed to start opname', error)
            alert('Failed to start opname. Check console for details.')
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Stock Opname</h1>
                    <p className="text-slate-500 mt-1">Audit and reconcile physical inventory.</p>
                </div>
                {(session?.user?.role === 'MANAGER' || session?.user?.role === 'SUPER_ADMIN') && (
                    <button
                        onClick={handleStartOpname}
                        className="flex items-center rounded-xl bg-blue-600 px-5 py-2.5 text-white font-medium hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/30 hover:-translate-y-0.5"
                    >
                        <Plus className="mr-2 h-5 w-5" />
                        Start New Opname
                    </button>
                )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                    <h2 className="font-bold text-lg text-slate-900">Opname History</h2>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-slate-500">Loading history...</div>
                ) : opnames.length === 0 ? (
                    <div className="p-12 text-center flex flex-col items-center">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                            <FileText className="w-8 h-8 text-slate-300" />
                        </div>
                        <h3 className="text-lg font-medium text-slate-900">No Opname Sessions</h3>
                        <p className="text-slate-500 max-w-sm mt-1">Start a new stock opname session to audit your inventory.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {opnames.map(opname => (
                            <div
                                key={opname.id}
                                onClick={() => router.push(`/dashboard/inventory/opname/${opname.id}`)}
                                className="p-4 hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-between group"
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${opname.status === 'COMPLETED' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                                        }`}>
                                        {opname.status === 'COMPLETED' ? <CheckCircle className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-slate-900">
                                                {new Date(opname.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                                            </span>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${opname.status === 'COMPLETED' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                                                }`}>
                                                {opname.status}
                                            </span>
                                        </div>
                                        <div className="text-sm text-slate-500 mt-0.5 flex items-center gap-2">
                                            <span>By {opname.createdBy.name}</span>
                                            <span>•</span>
                                            <span>{opname._count.items} Items Scanned</span>
                                            {opname.notes && (
                                                <>
                                                    <span>•</span>
                                                    <span className="italic">"{opname.notes}"</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500 transition-colors" />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
