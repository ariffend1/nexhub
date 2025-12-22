'use client'

import { useState, useEffect } from 'react'
import { X, Wrench, Calendar } from 'lucide-react'

interface AddMaintenanceModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
    assetId?: string
    assetName?: string
}

const FREQUENCY_OPTIONS = [
    { value: 'WEEKLY', label: 'Weekly (Every Week)' },
    { value: 'MONTHLY', label: 'Monthly (Every Month)' },
    { value: 'QUARTERLY', label: 'Quarterly (Every 3 Months)' },
    { value: 'YEARLY', label: 'Yearly (Every Year)' },
    { value: 'ONCE', label: 'Once (One Time Only)' }
]

interface Asset {
    id: string
    name: string
    serialNumber: string
}

export function AddMaintenanceModal({ isOpen, onClose, onSuccess, assetId, assetName }: AddMaintenanceModalProps) {
    const [loading, setLoading] = useState(false)
    const [assets, setAssets] = useState<Asset[]>([])
    const [form, setForm] = useState({
        assetId: assetId || '',
        title: '',
        description: '',
        frequency: 'MONTHLY',
        scheduledDate: new Date().toISOString().split('T')[0],
        notifyDaysBefore: 7
    })

    useEffect(() => {
        if (isOpen && !assetId) {
            // Fetch assets for dropdown
            fetch('/api/assets?limit=100')
                .then(res => res.json())
                .then(data => {
                    if (data.assets) setAssets(data.assets)
                })
                .catch(console.error)
        }
    }, [isOpen, assetId])

    useEffect(() => {
        if (assetId) {
            setForm(f => ({ ...f, assetId }))
        }
    }, [assetId])

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (!form.assetId || !form.title || !form.scheduledDate) {
            alert('Please fill all required fields')
            return
        }

        setLoading(true)
        try {
            const res = await fetch('/api/maintenance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            })

            if (res.ok) {
                onSuccess()
                onClose()
                setForm({
                    assetId: assetId || '',
                    title: '',
                    description: '',
                    frequency: 'MONTHLY',
                    scheduledDate: new Date().toISOString().split('T')[0],
                    notifyDaysBefore: 7
                })
            } else {
                const error = await res.json()
                alert(error.error || 'Failed to create schedule')
            }
        } catch (error) {
            console.error('Failed to create maintenance:', error)
            alert('Failed to create schedule')
        } finally {
            setLoading(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-blue-50 to-indigo-50 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                            <Wrench className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="font-bold text-slate-900">New Maintenance Schedule</h2>
                            {assetName && <p className="text-xs text-slate-500">{assetName}</p>}
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg">
                        <X className="w-5 h-5 text-slate-400" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Asset Selection (if not already selected) */}
                    {!assetId && (
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Asset *
                            </label>
                            <select
                                value={form.assetId}
                                onChange={e => setForm({ ...form, assetId: e.target.value })}
                                required
                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                            >
                                <option value="">Select an asset...</option>
                                {assets.map(asset => (
                                    <option key={asset.id} value={asset.id}>
                                        {asset.name} ({asset.serialNumber})
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Title */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Maintenance Title *
                        </label>
                        <input
                            type="text"
                            value={form.title}
                            onChange={e => setForm({ ...form, title: e.target.value })}
                            required
                            placeholder="e.g., Firmware Update, Clean & Dust"
                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Description
                        </label>
                        <textarea
                            value={form.description}
                            onChange={e => setForm({ ...form, description: e.target.value })}
                            rows={2}
                            placeholder="Additional notes..."
                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none resize-none"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {/* Frequency */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Frequency *
                            </label>
                            <select
                                value={form.frequency}
                                onChange={e => setForm({ ...form, frequency: e.target.value })}
                                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                            >
                                {FREQUENCY_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </div>

                        {/* Scheduled Date */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                First Schedule Date *
                            </label>
                            <div className="relative">
                                <input
                                    type="date"
                                    value={form.scheduledDate}
                                    onChange={e => setForm({ ...form, scheduledDate: e.target.value })}
                                    required
                                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Notify Days Before */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Notify Days Before
                        </label>
                        <div className="flex items-center gap-2">
                            <input
                                type="number"
                                value={form.notifyDaysBefore}
                                onChange={e => setForm({ ...form, notifyDaysBefore: parseInt(e.target.value) || 7 })}
                                min={1}
                                max={30}
                                className="w-20 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                            />
                            <span className="text-sm text-slate-500">days before scheduled date</span>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                        >
                            <Calendar className="w-4 h-4" />
                            {loading ? 'Creating...' : 'Create Schedule'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
