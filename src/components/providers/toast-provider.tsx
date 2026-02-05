'use client'

import { Toaster } from 'sonner'
import { useTheme } from 'next-themes'

export function ToastProvider() {
    const { theme = 'system' } = useTheme()

    return (
        <Toaster
            position="bottom-right"
            theme={theme as 'light' | 'dark' | 'system'}
            richColors
            closeButton
        />
    )
}
