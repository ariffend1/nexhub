'use client'

import { Search } from 'lucide-react'
import NotificationBell from './NotificationBell'
import { useKeyboardShortcuts, ShortcutHint } from './KeyboardShortcuts'

export function Header() {
    // Enable global keyboard shortcuts
    useKeyboardShortcuts()

    return (
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 h-16 flex items-center justify-between px-8 sticky top-0 z-20">
            {/* Left: Search */}
            <div className="flex items-center w-96">
                <div className="relative w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search tickets, assets..."
                        className="w-full pl-10 pr-16 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all outline-none text-sm"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <ShortcutHint keys="Ctrl+K" />
                    </div>
                </div>
            </div>

            {/* Right: Notification Bell */}
            <div className="flex items-center gap-4">
                <NotificationBell />
            </div>
        </header>
    )
}
