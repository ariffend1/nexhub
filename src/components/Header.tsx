'use client'

import NotificationBell from './NotificationBell'
import { useKeyboardShortcuts } from './KeyboardShortcuts'

import { useLanguage } from '@/lib/i18n/LanguageContext'

export function Header() {
    const { language, setLanguage } = useLanguage()
    // Enable global keyboard shortcuts
    useKeyboardShortcuts()

    return (
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 h-16 flex items-center justify-end px-8 sticky top-0 z-20">
            {/* Right: Language Toggle & Notification */}
            <div className="flex items-center gap-4">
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
