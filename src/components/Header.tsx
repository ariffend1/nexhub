'use client'

import NotificationBell from './NotificationBell'
import { useKeyboardShortcuts } from './KeyboardShortcuts'
import { useTheme } from 'next-themes'
import { Sun, Moon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useLanguage } from '@/lib/i18n/LanguageContext'

export function Header() {
    const { language, setLanguage } = useLanguage()
    const { theme, setTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(() => setMounted(true), [])

    // Enable global keyboard shortcuts
    useKeyboardShortcuts()

    return (
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 h-16 flex items-center justify-end px-8 sticky top-0 z-20">
            {/* Right: Theme Toggle, Language Toggle & Notification */}
            <div className="flex items-center gap-4">
                {/* Dark Mode Toggle */}
                {mounted && (
                    <button
                        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        className="relative p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-all duration-300 group"
                        aria-label="Toggle dark mode"
                    >
                        <Sun className={`w-4 h-4 text-amber-500 transition-all duration-300 ${theme === 'dark' ? 'scale-0 rotate-90 opacity-0 absolute' : 'scale-100 rotate-0 opacity-100'}`} />
                        <Moon className={`w-4 h-4 text-blue-400 transition-all duration-300 ${theme === 'dark' ? 'scale-100 rotate-0 opacity-100' : 'scale-0 -rotate-90 opacity-0 absolute'}`} />
                    </button>
                )}

                {/* Language Toggle */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900/50 p-1 rounded-lg">
                    <button
                        onClick={() => setLanguage('en')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${language === 'en'
                            ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                            }`}
                    >
                        🇺🇸 EN
                    </button>
                    <button
                        onClick={() => setLanguage('id')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${language === 'id'
                            ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                            }`}
                    >
                        🇮🇩 ID
                    </button>
                </div>
                <NotificationBell />
            </div>
        </header >
    )
}
