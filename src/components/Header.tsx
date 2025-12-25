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
                <div className="flex items-center gap-2 mr-2">
                    <button
                        onClick={() => setLanguage('en')}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${language === 'en'
                            ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-sm'
                            : 'bg-transparent text-slate-500 border-transparent hover:bg-slate-50'
                            }`}
                    >
                        🇺🇸 EN
                    </button>
                    <div className="w-px h-4 bg-slate-200 mx-1" />
                    <button
                        onClick={() => setLanguage('id')}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${language === 'id'
                            ? 'bg-red-50 text-red-700 border-red-200 shadow-sm'
                            : 'bg-transparent text-slate-500 border-transparent hover:bg-slate-50'
                            }`}
                    >
                        🇮🇩 ID
                    </button>
                </div>
                <NotificationBell />
            </div>
        </header>
    )
}
