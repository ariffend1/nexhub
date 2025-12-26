import { prisma } from '@/lib/prisma'

// Get Telegram bot token from database or environment
async function getTelegramToken(): Promise<string | null> {
    // Try database first
    try {
        const setting = await prisma.systemSetting.findUnique({
            where: { key: 'TELEGRAM_BOT_TOKEN' }
        })
        if (setting?.value) return setting.value
    } catch {
        // Database error, fallback to env
    }

    // Fallback to environment variable
    return process.env.TELEGRAM_BOT_TOKEN || null
}

export async function sendTelegramMessage(chatId: string | number, text: string) {
    const token = await getTelegramToken()
    if (!token) {
        console.error('TELEGRAM_BOT_TOKEN is not set in database or environment')
        return
    }

    try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: text,
                parse_mode: 'Markdown'
            })
        })

        if (!res.ok) {
            const error = await res.json()
            console.error('Failed to send Telegram message:', error)
        }
    } catch (error) {
        console.error('Error sending Telegram message:', error)
    }
}
