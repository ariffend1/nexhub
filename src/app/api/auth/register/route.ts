import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: Request) {
    return NextResponse.json(
        { error: 'Registrasi publik dinonaktifkan. Silakan hubungi Administrator untuk pembuatan akun.' },
        { status: 403 }
    )
}
