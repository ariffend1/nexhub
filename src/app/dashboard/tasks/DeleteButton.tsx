'use client'

import { useSession } from 'next-auth/react'
import { Trash2 } from 'lucide-react'

export function DeleteButton({ id, onDelete }: { id: string, onDelete: (id: string) => void }) {
    const { data: session } = useSession()
    const canDelete = session?.user?.role === 'SUPER_ADMIN' || session?.user?.role === 'ADMIN' || session?.user?.role === 'MANAGER'

    if (!canDelete) return null

    return (
        <button
            onClick={(e) => { e.stopPropagation(); onDelete(id) }}
            className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded"
            title="Delete Task"
        >
            <Trash2 className="w-3.5 h-3.5" />
        </button>
    )
}
