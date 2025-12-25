export async function sendTelegramMessage(chatId: string | number, text: string) {
    const token = process.env.TELEGRAM_BOT_TOKEN
    if (!token) {
        console.error('TELEGRAM_BOT_TOKEN is not set')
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
