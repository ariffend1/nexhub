import PusherServer from 'pusher'
import PusherClient from 'pusher-js'

/**
 * Server-side Pusher instance
 * HANYA DIGUNAKAN DI API ROUTES ATAU SERVER COMPONENTS
 */
export const pusherServer = new PusherServer({
    appId: process.env.PUSHER_APP_ID!,
    key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
    secret: process.env.PUSHER_SECRET!,
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    useTLS: true,
})

/**
 * Default channel names untuk aplikasi
 */
export const PUSHER_CHANNELS = {
    // Channel untuk pesan chat universal di IT Directory (sementara menggunakan 1 channel, nanti disesuaikan berdasarkan session)
    CHAT: 'nexhub-chat',
    // Channel untuk update dashboard real-time
    DASHBOARD: 'nexhub-dashboard',
}

/**
 * Setup pusher client khusus untuk components, tetapi agar aman
 * sebaiknya diinstansiasi di component saja karena butuh `use client`.
 * Helper file ini lebih ditujukan untuk penggunaan backend.
 */
