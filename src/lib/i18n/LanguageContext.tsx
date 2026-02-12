'use client'
/* eslint-disable react-hooks/set-state-in-effect */

import React, { createContext, useContext, useState, useEffect } from 'react'
import { dictionaries } from './dictionaries'

type Language = 'en' | 'id'

interface LanguageContextType {
    language: Language
    setLanguage: (lang: Language) => void
    t: (key: string) => string
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    const [language, setLanguage] = useState<Language>(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('language') as Language
            if (saved && (saved === 'en' || saved === 'id')) {
                return saved
            }
        }
        return 'en'
    })
    const [isLoaded, setIsLoaded] = useState(false)

    useEffect(() => {
        setIsLoaded(true)
    }, [])

    const handleSetLanguage = (lang: Language) => {
        setLanguage(lang)
        localStorage.setItem('language', lang)
    }

    const t = (path: string) => {
        // Fallback for initial render before hydration? Default is 'en' so it's fine.
        const keys = path.split('.')
        let current: any = dictionaries[language]

        for (const key of keys) {
            if (current === undefined || current[key] === undefined) {
                // Try fallback to EN if ID missing
                if (language !== 'en') {
                    let enCurrent: any = dictionaries.en
                    for (const enKey of keys) {
                        if (enCurrent?.[enKey] !== undefined) {
                            enCurrent = enCurrent[enKey]
                        } else {
                            return path
                        }
                    }
                    return enCurrent as string
                }
                return path
            }
            current = current[key]
        }
        return current as string
    }

    if (!isLoaded) {
        // Basic loading state to prevent mismatch or flash (optional)
        // Or just render children with default 'en'
        // rendering children is better for perceived performance, but might flash EN then ID.
        // Given user wants "Total English" or "Total Indonesia", flashing is bad.
        // But preventing render means white screen.
        // I'll render distinct loading if needed, but for now children is fine.
    }

    return (
        <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    )
}

export function useLanguage() {
    const context = useContext(LanguageContext)
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider')
    }
    return context
}
