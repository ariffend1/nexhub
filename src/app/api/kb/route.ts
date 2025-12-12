import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (session?.user?.role === 'EMPLOYEE') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
        }

        const { searchParams } = new URL(request.url)
        const search = searchParams.get('search')

        const where = search ? {
            OR: [
                { title: { contains: search, mode: 'insensitive' as const } },
                { content: { contains: search, mode: 'insensitive' as const } },
                { category: { contains: search, mode: 'insensitive' as const } }
            ]
        } : {}

        const articles = await prisma.article.findMany({
            where,
            include: {
                author: {
                    select: { name: true, email: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        })

        return NextResponse.json(articles)
    } catch (error) {
        const fs = require('fs')
        fs.appendFileSync('debug_kb.log', `KB API Error: ${JSON.stringify(error, null, 2)}\n`)
        return NextResponse.json({ error: 'Failed to fetch articles' }, { status: 500 })
    }
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const json = await request.json()
        const { title, content, category } = json

        if (!title || !content || !category) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const article = await prisma.article.create({
            data: {
                title,
                content,
                category,
                authorId: (session.user as any).id
            }
        })

        return NextResponse.json(article)
    } catch (error) {
        return NextResponse.json({ error: 'Failed to create article' }, { status: 500 })
    }
}
