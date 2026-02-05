'use client'

import { useState, useEffect } from 'react'
import { Calendar, ChevronLeft, ChevronRight, Info, ArrowLeft, Plus, Trash2, Edit2, Eye, EyeOff, X, Check } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import dayjs from 'dayjs'
import 'dayjs/locale/id'
import { HelpButton } from '@/components/HelpButton'

dayjs.locale('id')

interface Holiday {
    id: string
    name: string
    date: string
    year: number
    isNational: boolean
    isCutiBersama: boolean
    source: string
    isEnabled: boolean
}

interface FormData {
    name: string
    date: string
    isNational: boolean
    isCutiBersama: boolean
}

const defaultForm: FormData = {
    name: '',
    date: '',
    isNational: true,
    isCutiBersama: false
}

export default function HolidaysPage() {
    const router = useRouter()
    const [year, setYear] = useState(new Date().getFullYear())
    const [holidays, setHolidays] = useState<Holiday[]>([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [form, setForm] = useState<FormData>(defaultForm)
    const [saving, setSaving] = useState(false)
    const [showDisabled, setShowDisabled] = useState(false)

    useEffect(() => {
        fetchHolidays()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [year, showDisabled])

    async function fetchHolidays() {
        setLoading(true)
        try {
            const url = showDisabled
                ? `/api/holidays?year=${year}&all=true`
                : `/api/holidays?year=${year}`
            const res = await fetch(url)
            const data = await res.json()
            setHolidays(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch holidays')
        } finally {
            setLoading(false)
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setSaving(true)
        try {
            const method = editingId ? 'PATCH' : 'POST'
            const body = editingId ? { ...form, id: editingId } : form

            const res = await fetch('/api/holidays', {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            })

            if (res.ok) {
                setShowForm(false)
                setEditingId(null)
                setForm(defaultForm)
                fetchHolidays()
                toast.success(editingId ? 'Holiday updated successfully' : 'Holiday added successfully')
            } else {
                const data = await res.json()
                toast.error(data.error || 'Failed to save')
            }
        } catch {
            toast.error('Failed to save holiday')
        } finally {
            setSaving(false)
        }
    }

    async function handleToggle(holiday: Holiday) {
        try {
            await fetch('/api/holidays', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: holiday.id, isEnabled: !holiday.isEnabled })
            })
            fetchHolidays()
            toast.success(holiday.isEnabled ? 'Holiday disabled' : 'Holiday enabled')
        } catch {
            toast.error('Failed to toggle')
        }
    }

    async function handleDelete(holiday: Holiday) {
        if (!confirm(`Hapus "${holiday.name}"?`)) return
        try {
            const res = await fetch(`/api/holidays?id=${holiday.id}`, { method: 'DELETE' })
            if (res.ok) {
                fetchHolidays()
                toast.success('Holiday deleted')
            } else {
                const data = await res.json()
                toast.error(data.error || 'Failed to delete')
            }
        } catch {
            toast.error('Failed to delete')
        }
    }

    function startEdit(holiday: Holiday) {
        setForm({
            name: holiday.name,
            date: dayjs(holiday.date).format('YYYY-MM-DD'),
            isNational: holiday.isNational,
            isCutiBersama: holiday.isCutiBersama
        })
        setEditingId(holiday.id)
        setShowForm(true)
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.back()}
                        className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                        <ArrowLeft className="w-6 h-6 text-slate-600" />
                    </button>
                    <div className="flex items-center gap-2">
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Public Holidays</h1>
                        <HelpButton pageKey="holidays" />
                    </div>
                    <p className="text-slate-500">Manage holidays and office-specific days off.</p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={() => setShowDisabled(!showDisabled)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${showDisabled
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            }`}
                    >
                        {showDisabled ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        {showDisabled ? 'Show All' : 'Only Active'}
                    </button>
                    <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
                        <button
                            onClick={() => setYear(year - 1)}
                            className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <span className="px-4 font-bold text-slate-900">{year}</span>
                        <button
                            onClick={() => setYear(year + 1)}
                            className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-900 transition-colors"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                    <button
                        onClick={() => {
                            setForm({ ...defaultForm, date: `${year}-01-01` })
                            setEditingId(null)
                            setShowForm(true)
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        <Plus className="w-5 h-5" />
                        Add Holiday
                    </button>
                </div>
            </div>

            {/* Add/Edit Form Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative">
                        <button
                            onClick={() => { setShowForm(false); setEditingId(null); setForm(defaultForm) }}
                            className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-lg"
                        >
                            <X className="w-5 h-5 text-slate-400" />
                        </button>
                        <h2 className="text-xl font-bold text-slate-900 mb-4">
                            {editingId ? 'Edit Holiday' : 'Add New Holiday'}
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={e => setForm({ ...form, name: e.target.value })}
                                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    placeholder="e.g., Company Anniversary"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                                <input
                                    type="date"
                                    value={form.date}
                                    onChange={e => setForm({ ...form, date: e.target.value })}
                                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50">
                                    <input
                                        type="checkbox"
                                        checked={form.isNational}
                                        onChange={e => setForm({ ...form, isNational: e.target.checked, isCutiBersama: false })}
                                        className="w-5 h-5 rounded border-slate-300 text-blue-600"
                                    />
                                    <span className="text-sm font-medium text-slate-700">Libur Nasional</span>
                                </label>
                                <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50">
                                    <input
                                        type="checkbox"
                                        checked={form.isCutiBersama}
                                        onChange={e => setForm({ ...form, isCutiBersama: e.target.checked, isNational: false })}
                                        className="w-5 h-5 rounded border-slate-300 text-amber-600"
                                    />
                                    <span className="text-sm font-medium text-slate-700">Cuti Bersama</span>
                                </label>
                            </div>
                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {saving ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    <><Check className="w-5 h-5" /> {editingId ? 'Update' : 'Save'}</>
                                )}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-600 mt-0.5" />
                <div className="text-sm text-blue-800">
                    <p className="font-bold">SLA & Office Schedule</p>
                    <p className="opacity-80">Add office-specific holidays here. Synced national holidays can be disabled if your office doesn&apos;t observe them.</p>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="divide-y divide-slate-100">
                    {loading ? (
                        <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-3">
                            <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
                            <p>Loading holidays...</p>
                        </div>
                    ) : holidays.length === 0 ? (
                        <div className="p-12 text-center text-slate-400 flex flex-col items-center gap-3">
                            <Calendar className="w-12 h-12 opacity-20" />
                            <p>No holidays found for {year}.</p>
                            <button
                                onClick={() => setShowForm(true)}
                                className="text-blue-600 font-bold hover:underline"
                            >
                                Add your first holiday
                            </button>
                        </div>
                    ) : (
                        holidays.map((holiday) => (
                            <div
                                key={holiday.id}
                                className={`p-4 transition-colors flex items-center justify-between group ${holiday.isEnabled ? 'hover:bg-slate-50' : 'bg-slate-50 opacity-60'
                                    }`}
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center ${holiday.isCutiBersama
                                        ? 'bg-amber-100 text-amber-700'
                                        : holiday.source === 'manual'
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : 'bg-slate-100 text-slate-600'
                                        }`}>
                                        <span className="text-[10px] font-bold uppercase">{dayjs(holiday.date).format('MMM')}</span>
                                        <span className="text-lg font-bold leading-tight">{dayjs(holiday.date).format('DD')}</span>
                                    </div>
                                    <div>
                                        <div className="font-bold text-slate-900 flex items-center gap-2">
                                            {holiday.name}
                                            {holiday.source === 'manual' && (
                                                <span className="text-[10px] px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full font-medium">MANUAL</span>
                                            )}
                                            {!holiday.isEnabled && (
                                                <span className="text-[10px] px-2 py-0.5 bg-slate-200 text-slate-500 rounded-full font-medium">DISABLED</span>
                                            )}
                                        </div>
                                        <div className="text-xs text-slate-500 uppercase tracking-widest font-medium">
                                            {holiday.isCutiBersama ? 'Cuti Bersama' : 'Libur Nasional'} • {dayjs(holiday.date).format('dddd')}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => handleToggle(holiday)}
                                        className={`p-2 rounded-lg transition-colors ${holiday.isEnabled
                                            ? 'hover:bg-amber-100 text-amber-600'
                                            : 'hover:bg-emerald-100 text-emerald-600'
                                            }`}
                                        title={holiday.isEnabled ? 'Disable' : 'Enable'}
                                    >
                                        {holiday.isEnabled ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                    {holiday.source === 'manual' && (
                                        <>
                                            <button
                                                onClick={() => startEdit(holiday)}
                                                className="p-2 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors"
                                                title="Edit"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => handleDelete(holiday)}
                                                className="p-2 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                                                title="Delete"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    )
}
