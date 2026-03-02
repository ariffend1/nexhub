import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"
import { machineId } from "node-machine-id"

export const dynamic = 'force-dynamic'

export async function GET() {
    const session = await getServerSession(authOptions)

    // Only SUPER_ADMIN can see Machine ID security info
    if (session?.user?.role !== 'SUPER_ADMIN') {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    try {
        const id = await machineId()
        return NextResponse.json({ machineId: id })
    } catch {
        return NextResponse.json({ error: "Failed to get machine ID" }, { status: 500 })
    }
}
