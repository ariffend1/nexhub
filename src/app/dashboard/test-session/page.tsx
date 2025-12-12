'use client'

import { useSession } from 'next-auth/react'

export default function TestSessionPage() {
    const { data: session, status } = useSession()

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-4">Session Debug</h1>
            <div className="bg-slate-100 p-4 rounded-lg font-mono text-sm whitespace-pre-wrap">
                {JSON.stringify({ status, session }, null, 2)}
            </div>
        </div>
    )
}
