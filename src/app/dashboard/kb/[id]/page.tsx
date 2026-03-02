'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Calendar, User, Globe, Lock, Edit2, Trash2 } from 'lucide-react'
import { useSession } from 'next-auth/react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface Article {
    id: string
    title: string
    content: string
    category: string
    isPublic: boolean
    createdAt: string
    updatedAt: string
    author: {
        id: string
        name: string
    }
}

export default function ArticleDetailPage() {
    const params = useParams()
    const router = useRouter()
    const { data: session } = useSession()
    const [article, setArticle] = useState<Article | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchArticle()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    async function fetchArticle() {
        try {
            const res = await fetch(`/api/kb/${params.id}`)
            if (!res.ok) {
                router.push('/dashboard/kb')
                return
            }
            const data = await res.json()
            setArticle(data)
        } catch {
            console.error('Failed to fetch article')
            router.push('/dashboard/kb')
        } finally {
            setLoading(false)
        }
    }

    async function handleDelete() {
        if (!confirm('Are you sure you want to delete this article?')) return

        try {
            await fetch(`/api/kb/${params.id}`, {
                method: 'DELETE'
            })
            router.push('/dashboard/kb')
        } catch {
            alert('Failed to delete article')
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    if (!article) {
        return (
            <div className="text-center py-12">
                <p className="text-slate-500">Article not found</p>
                <button onClick={() => router.push('/dashboard/kb')} className="mt-4 text-blue-600 hover:text-blue-700">
                    Back to Knowledge Base
                </button>
            </div>
        )
    }

    const canEdit = session?.user?.role !== 'EMPLOYEE'

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <button
                    onClick={() => router.push('/dashboard/kb')}
                    className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                    <span className="font-medium">Back to Knowledge Base</span>
                </button>
                {canEdit && (
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => router.push(`/dashboard/kb/${article.id}/edit`)}
                            className="flex items-center gap-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                            <Edit2 className="w-4 h-4" />
                            Edit
                        </button>
                        <button
                            onClick={handleDelete}
                            className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            <Trash2 className="w-4 h-4" />
                            Delete
                        </button>
                    </div>
                )}
            </div>

            {/* Article Card */}
            <div className="bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden">
                {/* Article Header */}
                <div className="p-8 border-b border-slate-100 bg-slate-50">
                    <div className="flex items-center gap-3 mb-4">
                        <span className="px-4 py-1.5 rounded-full bg-blue-600 text-white text-sm font-bold uppercase tracking-wider">
                            {article.category}
                        </span>
                        {article.isPublic ? (
                            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-100 text-green-700 text-sm font-medium">
                                <Globe className="w-4 h-4" />
                                Public
                            </span>
                        ) : (
                            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-sm font-medium">
                                <Lock className="w-4 h-4" />
                                Internal
                            </span>
                        )}
                    </div>
                    <h1 className="text-4xl font-bold text-slate-900 mb-6 leading-tight">
                        {article.title}
                    </h1>
                    <div className="flex items-center gap-6 text-sm text-slate-500">
                        <div className="flex items-center gap-2">
                            <User className="w-4 h-4" />
                            <span>By {article.author?.name || 'Unknown'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>
                                Published {new Date(article.createdAt).toLocaleDateString('id-ID', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                })}
                            </span>
                        </div>
                        {article.updatedAt !== article.createdAt && (
                            <span className="text-xs">
                                (Updated {new Date(article.updatedAt).toLocaleDateString('id-ID')})
                            </span>
                        )}
                    </div>
                </div>

                {/* Article Content */}
                <div className="p-8">
                    <div className="prose prose-slate max-w-none prose-headings:font-bold prose-a:text-blue-600 hover:prose-a:text-blue-500">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {article.content}
                        </ReactMarkdown>
                    </div>
                </div>

                {/* Article Footer */}
                <div className="px-8 py-6 bg-slate-50 border-t border-slate-100">
                    <div className="flex items-center justify-between text-sm text-slate-500">
                        <div>
                            <span className="font-medium">Need help with this article?</span>
                            <span className="ml-2">Contact the author or create a support ticket.</span>
                        </div>
                        <button
                            onClick={() => router.push('/dashboard/tickets/create')}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                        >
                            Create Ticket
                        </button>
                    </div>
                </div>
            </div>

            {/* Related Articles Placeholder */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                <h3 className="text-lg font-bold text-slate-900 mb-4">Related Articles</h3>
                <p className="text-slate-500 text-sm">
                    Related articles will be displayed here in future updates.
                </p>
            </div>
        </div>
    )
}
