import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendTelegramMessage } from '@/lib/telegram'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
    try {
        // Check if Telegram integration is enabled
        const enabledSetting = await prisma.systemSetting.findUnique({
            where: { key: 'TELEGRAM_ENABLED' }
        })

        if (enabledSetting?.value !== 'true') {
            return NextResponse.json({ status: 'disabled' })
        }

        const body = await req.json()

        // Handle Telegram verification or invalid payload
        if (!body.message) {
            return NextResponse.json({ status: 'ok' }) // Acknowledge to stop retry
        }

        const telegramId = String(body.message.chat.id)
        const text = body.message.text || ''
        const senderName = body.message.from.first_name || 'Unknown'

        // 1. Find User
        const user = await prisma.user.findUnique({
            where: { telegramId }
        })

        // 2. If User Not Found
        if (!user) {
            await sendTelegramMessage(telegramId, `🚫 *Akses Ditolak*\n\nAkun Telegram ini belum terhubung dengan NexHub.\n\nSilakan buka menu **Profile Settings** di NexHub dan masukkan Telegram ID Anda: \`${telegramId}\`\n\nAtau hubungi Admin IT untuk didaftarkan secara manual.`)
            return NextResponse.json({ status: 'ok' })
        }

        // 3. Find or Create Active Session
        let session = await prisma.chatSession.findFirst({
            where: {
                employeeId: user.id,
                status: {
                    in: ['OPEN', 'IN_PROGRESS']
                }
            }
        })

        const isNewSession = !session

        if (!session) {
            session = await prisma.chatSession.create({
                data: {
                    employeeId: user.id,
                    employeeName: user.name || senderName,
                    status: 'OPEN'
                }
            })
        }

        // 4. Create Message
        await prisma.chatMessage.create({
            data: {
                sessionId: session.id,
                senderId: user.id,
                senderName: user.name || senderName,
                senderRole: user.role,
                content: text
            }
        })

        // 5. Auto Reply for New Session
        if (isNewSession) {
            await sendTelegramMessage(telegramId, `✅ *Tiket Dibuat*\n\nPesan Anda telah diterima oleh Help Desk.\nKami akan segera merespons.\n\n_Ketik pesan tambahan untuk melengkapi laporan._`)
        }

        return NextResponse.json({ status: 'ok' })

    } catch (error) {
        console.error('Telegram Webhook Error:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
