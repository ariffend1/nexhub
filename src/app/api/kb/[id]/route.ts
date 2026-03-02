import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

export async function GET(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const article = await prisma.article.findUnique({
            where: { id: params.id },
            include: {
                author: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        })

        if (!article) {
            return NextResponse.json({ error: 'Article not found' }, { status: 404 })
        }

        // Check permission: EMPLOYEE can only view public articles
        if (session.user?.role === 'EMPLOYEE' && !article.isPublic) {
            return NextResponse.json({ error: 'Access denied' }, { status: 403 })
        }

        return NextResponse.json(article)
    } catch (error) {
        console.error('Failed to fetch article:', error)
        return NextResponse.json({ error: 'Failed to fetch article' }, { status: 500 })
    }
}

export async function PATCH(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || session.user?.role === 'EMPLOYEE') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { title, content, category, isPublic } = body

        const article = await prisma.article.update({
            where: { id: params.id },
            data: {
                title,
                content,
                category,
                isPublic: isPublic === 'on' || isPublic === true
            },
            include: {
                author: {
                    select: {
                        name: true
                    }
                }
            }
        })

        return NextResponse.json(article)
    } catch (error) {
        console.error('Failed to update article:', error)
        return NextResponse.json({ error: 'Failed to update article' }, { status: 500 })
    }
}

export async function DELETE(
    req: Request,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session || session.user?.role === 'EMPLOYEE') {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        await prisma.article.delete({
            where: { id: params.id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Failed to delete article:', error)
        return NextResponse.json({ error: 'Failed to delete article' }, { status: 500 })
    }
}
