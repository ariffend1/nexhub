"use client"

import { useState } from "react"
import { AlertTriangle, X } from "lucide-react"
import { toast } from "sonner"

interface DeleteConfirmModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
    entryId: string
    entryName: string
}

export default function DeleteConfirmModal({ isOpen, onClose, onSuccess, entryId, entryName }: DeleteConfirmModalProps) {
    const [loading, setLoading] = useState(false)

    const handleDelete = async () => {
        setLoading(true)
        try {
            const res = await fetch(`/api/directory/${entryId}`, {
                method: 'DELETE',
            })

            if (!res.ok) {
                const err = await res.json()
                throw new Error(err.error || 'Delete failed')
            }

            toast.success(`"${entryName}" berhasil dihapus`)
            onSuccess()
            onClose()
        } catch (error: any) {
            toast.error(error.message || 'Gagal menghapus data')
        } finally {
            setLoading(false)
        }
    }

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

            {/* Modal */}
            <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-red-100 bg-red-50">
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-red-500" />
                        <h2 className="text-lg font-semibold text-red-900">Hapus Entry</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-md hover:bg-red-100 transition-colors"
                    >
                        <X className="w-5 h-5 text-red-400" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-6">
                    <p className="text-slate-700">
                        Yakin ingin menghapus <span className="font-semibold text-slate-900">&quot;{entryName}&quot;</span>?
                    </p>
                    <p className="text-sm text-slate-500 mt-1">
                        Tindakan ini tidak dapat dibatalkan.
                    </p>
                </div>

                {/* Actions */}
                <div className="flex gap-3 px-6 pb-6">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={loading}
                        className="flex-1 px-4 py-2.5 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? 'Menghapus...' : 'Ya, Hapus'}
                    </button>
                </div>
            </div>
        </div>
    )
}
