import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { cachedResponse } from '@/lib/cache-response'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions)
        const userRole = session?.user?.role

        const { searchParams } = new URL(request.url)
        const search = searchParams.get('search')

        // Build where clause
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const where: Record<string, any> = {}

        // Search filter
        if (search) {
            where.OR = [
                { title: { contains: search, mode: 'insensitive' as const } },
                { content: { contains: search, mode: 'insensitive' as const } },
                { category: { contains: search, mode: 'insensitive' as const } }
            ]
        }

        // EMPLOYEE can only see public articles
        if (userRole === 'EMPLOYEE') {
            where.isPublic = true
        }

        const articles = await prisma.article.findMany({
            where,
            include: {
                author: {
                    select: { name: true, email: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        })

        // Cache KB articles for 5 minutes
        return cachedResponse(articles, { revalidate: 300 })
    } catch {
        console.error('KB API Error:')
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
        const { title, content, category, isPublic } = json

        if (!title || !content || !category) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }

        const article = await prisma.article.create({
            data: {
                title,
                content,
                category,
                isPublic: isPublic === 'on' || isPublic === true,
                authorId: (session.user as { id?: string }).id || ''
            }
        })

        return NextResponse.json(article)
    } catch {
        return NextResponse.json({ error: 'Failed to create article' }, { status: 500 })
    }
}

