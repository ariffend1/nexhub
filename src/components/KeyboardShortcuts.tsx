'use client'

import { useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

interface KeyboardShortcuts {
    onSearch?: () => void
    onNewTicket?: () => void
}

/**
 * Global keyboard shortcuts hook
 * - Ctrl+K / Cmd+K: Open search
 * - Ctrl+N / Cmd+N: New ticket (if callback provided)
 */
export function useKeyboardShortcuts({ onSearch, onNewTicket }: KeyboardShortcuts = {}) {
    const router = useRouter()

    const handleKeyDown = useCallback((event: KeyboardEvent) => {
        // Check for Ctrl (Windows) or Cmd (Mac)
        const isMod = event.ctrlKey || event.metaKey

        if (!isMod) return

        switch (event.key.toLowerCase()) {
            case 'k':
                // Ctrl+K: Open search
                event.preventDefault()
                if (onSearch) {
                    onSearch()
                } else {
                    // Focus the global search input
                    const searchInput = document.querySelector('input[placeholder*="Search"]') as HTMLInputElement
                    if (searchInput) {
                        searchInput.focus()
                        searchInput.select()
                    }
                }
                break

            case 'n':
                // Ctrl+N: New ticket
                event.preventDefault()
                if (onNewTicket) {
                    onNewTicket()
                } else {
                    // Navigate to tickets page
                    router.push('/dashboard/tickets')
                }
                break
        }
    }, [onSearch, onNewTicket, router])

    useEffect(() => {
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleKeyDown])
}

/**
 * Keyboard shortcut hint badge
 */
export function ShortcutHint({ keys, className = '' }: { keys: string; className?: string }) {
    return (
        <kbd className={`hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-400 bg-slate-100 dark:bg-slate-700 dark:text-slate-500 rounded border border-slate-200 dark:border-slate-600 ${className}`}>
            {keys}
        </kbd>
    )
}
