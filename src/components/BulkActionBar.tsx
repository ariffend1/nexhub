'use client'

import { useState } from 'react'
import { XCircle } from 'lucide-react'

interface BulkActionBarProps {
    selectedCount: number
    onSelectAll?: () => void
    onDeselectAll: () => void
    actions: {
        label: string
        icon?: React.ReactNode
        onClick: () => void
        variant?: 'default' | 'danger'
        requireConfirm?: boolean
    }[]
}

export default function BulkActionBar({
    selectedCount,
    onSelectAll,
    onDeselectAll,
    actions
}: BulkActionBarProps) {
    const [confirmAction, setConfirmAction] = useState<string | null>(null)

    if (selectedCount === 0) return null

    const handleAction = (action: BulkActionBarProps['actions'][0]) => {
        if (action.requireConfirm && confirmAction !== action.label) {
            setConfirmAction(action.label)
            return
        }
        action.onClick()
        setConfirmAction(null)
    }

    return (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
            <div className="bg-slate-900 text-white rounded-2xl shadow-2xl px-6 py-3 flex items-center gap-4 border border-slate-700">
                {/* Selected Count */}
                <div className="flex items-center gap-2">
                    <div className="bg-blue-500 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold">
                        {selectedCount}
                    </div>
                    <span className="text-sm font-medium">selected</span>
                </div>

                <div className="w-px h-6 bg-slate-700" />

                {/* Actions */}
                <div className="flex items-center gap-2">
                    {onSelectAll && (
                        <button
                            onClick={onSelectAll}
                            className="px-3 py-1.5 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                        >
                            Select All
                        </button>
                    )}

                    {actions.map((action) => (
                        <button
                            key={action.label}
                            onClick={() => handleAction(action)}
                            className={`px-3 py-1.5 text-sm rounded-lg transition-colors flex items-center gap-1.5 ${action.variant === 'danger'
                                ? confirmAction === action.label
                                    ? 'bg-red-600 text-white'
                                    : 'text-red-400 hover:text-red-300 hover:bg-red-500/10'
                                : 'text-slate-300 hover:text-white hover:bg-slate-800'
                                }`}
                        >
                            {action.icon}
                            {confirmAction === action.label ? 'Confirm?' : action.label}
                        </button>
                    ))}
                </div>

                <div className="w-px h-6 bg-slate-700" />

                {/* Cancel */}
                <button
                    onClick={() => {
                        setConfirmAction(null)
                        onDeselectAll()
                    }}
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                    title="Clear selection"
                >
                    <XCircle className="w-5 h-5" />
                </button>
            </div>
        </div>
    )
}

/**
 * Hook for managing bulk selection state
 */
export function useBulkSelection<T extends { id: string }>(items: T[]) {
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

    const toggleSelection = (id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev)
            if (next.has(id)) {
                next.delete(id)
            } else {
                next.add(id)
            }
            return next
        })
    }

    const selectAll = () => {
        setSelectedIds(new Set(items.map(item => item.id)))
    }

    const deselectAll = () => {
        setSelectedIds(new Set())
    }

    const isSelected = (id: string) => selectedIds.has(id)

    const selectedItems = items.filter(item => selectedIds.has(item.id))

    return {
        selectedIds,
        selectedCount: selectedIds.size,
        toggleSelection,
        selectAll,
        deselectAll,
        isSelected,
        selectedItems
    }
}
