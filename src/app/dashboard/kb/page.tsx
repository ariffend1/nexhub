'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Book, User as UserIcon, Calendar, Globe, Lock } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { HelpButton } from '@/components/HelpButton'

interface Article {
    id: string
    title: string
    content: string
    category: string
    isPublic: boolean
    createdAt: string
    author: {
        name: string
    }
}

export default function KnowledgeBasePage() {
    const { data: session } = useSession()
    const router = useRouter()
    const [articles, setArticles] = useState<Article[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [isModalOpen, setIsModalOpen] = useState(false)

    useEffect(() => {
        if (session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard')
            return
        }
        fetchArticles()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [search, session, router])

    async function fetchArticles() {
        try {
            const params = new URLSearchParams()
            if (search) params.append('search', search)
            const res = await fetch(`/api/kb?${params}`)
            const data = await res.json()
            // Ensure we always set an array, even if API returns error object
            setArticles(Array.isArray(data) ? data : [])
        } catch {
            console.error('Failed to fetch articles')
            setArticles([])
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Knowledge Base</h1>
                        <p className="text-slate-500 mt-1">Share solutions and guides with the team.</p>
                    </div>
                    <HelpButton pageKey="kb" />
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/30"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Write Article
                </button>
            </div>

            {/* Search */}
            <div className="relative">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                    type="text"
                    placeholder="Search for solutions, error codes, or guides..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-2xl border-0 bg-white py-4 pl-12 pr-4 text-slate-900 shadow-sm ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-blue-600 sm:text-sm sm:leading-6"
                />
            </div>

            {/* Articles Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    [...Array(3)].map((_, i) => (
                        <div key={i} className="bg-white rounded-2xl p-6 shadow-sm animate-pulse h-48"></div>
                    ))
                ) : articles.length === 0 ? (
                    <div className="col-span-full text-center py-12 text-slate-500">
                        <Book className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                        <p>No articles found. Be the first to write one!</p>
                    </div>
                ) : (
                    articles.map((article) => (
                        <div
                            key={article.id}
                            onClick={() => router.push(`/dashboard/kb/${article.id}`)}
                            className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all border border-slate-100 flex flex-col cursor-pointer group"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${article.category === 'Hardware' ? 'bg-orange-50 text-orange-600 group-hover:bg-orange-100' :
                                    article.category === 'Software' ? 'bg-blue-50 text-blue-600 group-hover:bg-blue-100' :
                                        article.category === 'Network' ? 'bg-purple-50 text-purple-600 group-hover:bg-purple-100' :
                                            article.category === 'Security' ? 'bg-red-50 text-red-600 group-hover:bg-red-100' :
                                                'bg-slate-50 text-slate-600 group-hover:bg-slate-100'
                                    }`}>
                                    {article.category}
                                </span>
                                {article.isPublic ? (
                                    <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-green-50 text-green-600 text-xs font-medium">
                                        <Globe className="w-3 h-3" />
                                        Public
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-medium">
                                        <Lock className="w-3 h-3" />
                                        Internal
                                    </span>
                                )}
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">{article.title}</h3>
                            <p className="text-slate-500 text-sm mb-6 line-clamp-3 flex-1">
                                {article.content}
                            </p>
                            <div className="flex items-center justify-between text-xs text-slate-400 pt-4 border-t border-slate-50">
                                <div className="flex items-center">
                                    <UserIcon className="w-3 h-3 mr-1.5" />
                                    {article.author?.name || 'Unknown'}
                                </div>
                                <div className="flex items-center">
                                    <Calendar className="w-3 h-3 mr-1.5" />
                                    {new Date(article.createdAt).toLocaleDateString()}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Create Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-slate-900">New Article</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                Close
                            </button>
                        </div>
                        <form onSubmit={async (e) => {
                            e.preventDefault()
                            const formData = new FormData(e.currentTarget)
                            const data = Object.fromEntries(formData)

                            await fetch('/api/kb', {
                                method: 'POST',
                                body: JSON.stringify(data),
                            })

                            setIsModalOpen(false)
                            router.refresh()
                            fetchArticles()
                        }} className="flex-1 overflow-y-auto p-6 space-y-5">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">Title</label>
                                <input name="title" required placeholder="How to fix printer jam..." className="w-full rounded-xl border-slate-200 px-4 py-2.5 focus:ring-2 focus:ring-blue-500/20 outline-none border" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
                                <select name="category" className="w-full rounded-xl border-slate-200 px-4 py-2.5 focus:ring-2 focus:ring-blue-500/20 outline-none border bg-white">
                                    <option value="Hardware">Hardware</option>
                                    <option value="Software">Software</option>
                                    <option value="Network">Network</option>
                                    <option value="Security">Security</option>
                                    <option value="General">General</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex justify-between">
                                    <span>Content</span>
                                    <span className="text-xs text-slate-400 font-normal">Markdown supported</span>
                                </label>
                                <textarea name="content" required rows={10} placeholder="Write your guide here... You can use **bold**, *italic*, lists, etc." className="w-full rounded-xl border-slate-200 px-4 py-2.5 focus:ring-2 focus:ring-blue-500/20 outline-none border resize-none font-mono text-sm"></textarea>
                            </div>
                            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
                                <input type="checkbox" name="isPublic" id="isPublic" className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500" />
                                <div>
                                    <label htmlFor="isPublic" className="block text-sm font-medium text-slate-700">Make Article Public</label>
                                    <p className="text-xs text-slate-500">Public articles are visible to all employees including those with EMPLOYEE role.</p>
                                </div>
                            </div>
                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl">Cancel</button>
                                <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-500/30">Publish Article</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
