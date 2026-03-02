'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Save, Loader2 } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { toast } from 'sonner'

export default function EditArticlePage() {
    const params = useParams()
    const router = useRouter()
    const { data: session } = useSession()
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    const [form, setForm] = useState({
        title: '',
        category: 'General',
        content: '',
        isPublic: false
    })

    useEffect(() => {
        if (session?.user?.role === 'EMPLOYEE') {
            router.push('/dashboard/kb')
            return
        }
        fetchArticle()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, router])

    async function fetchArticle() {
        try {
            const res = await fetch(`/api/kb/${params.id}`)
            if (!res.ok) {
                toast.error('Article not found')
                router.push('/dashboard/kb')
                return
            }
            const data = await res.json()
            setForm({
                title: data.title,
                category: data.category,
                content: data.content,
                isPublic: data.isPublic
            })
        } catch {
            toast.error('Failed to fetch article details')
            router.push('/dashboard/kb')
        } finally {
            setLoading(false)
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setSaving(true)
        try {
            const res = await fetch(`/api/kb/${params.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(form)
            })

            if (!res.ok) throw new Error('Failed to update article')

            toast.success('Article updated successfully')
            router.push(`/dashboard/kb/${params.id}`)
        } catch (error) {
            toast.error('Failed to save changes')
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <button
                    onClick={() => router.push(`/dashboard/kb/${params.id}`)}
                    className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5" />
                    <span className="font-medium">Back to Article</span>
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-lg border border-slate-100 overflow-hidden">
                <div className="px-8 py-6 border-b border-slate-100 bg-slate-50">
                    <h1 className="text-2xl font-bold text-slate-900">Edit Article</h1>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Title</label>
                        <input
                            name="title"
                            required
                            value={form.title}
                            onChange={e => setForm({ ...form, title: e.target.value })}
                            className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Category</label>
                        <select
                            name="category"
                            value={form.category}
                            onChange={e => setForm({ ...form, category: e.target.value })}
                            className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:ring-2 focus:ring-blue-500/20 outline-none bg-white transition-all"
                        >
                            <option value="Hardware">Hardware</option>
                            <option value="Software">Software</option>
                            <option value="Network">Network</option>
                            <option value="Security">Security</option>
                            <option value="General">General</option>
                        </select>
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="block text-sm font-medium text-slate-700">Content</label>
                            <span className="text-xs text-slate-500">Markdown supported</span>
                        </div>
                        <textarea
                            name="content"
                            required
                            rows={15}
                            value={form.content}
                            onChange={e => setForm({ ...form, content: e.target.value })}
                            className="w-full rounded-xl border border-slate-300 px-4 py-3 focus:ring-2 focus:ring-blue-500/20 outline-none resize-y font-mono text-sm transition-all"
                        />
                    </div>

                    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <input
                            type="checkbox"
                            name="isPublic"
                            id="isPublic"
                            checked={form.isPublic}
                            onChange={e => setForm({ ...form, isPublic: e.target.checked })}
                            className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                        />
                        <div>
                            <label htmlFor="isPublic" className="block text-sm font-medium text-slate-700">Make Article Public</label>
                            <p className="text-xs text-slate-500 mt-0.5">Public articles are visible to all employees. Uncheck to make it internal only.</p>
                        </div>
                    </div>

                    <div className="pt-6 border-t border-slate-100 flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={() => router.push(`/dashboard/kb/${params.id}`)}
                            className="px-6 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-xl transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-500/30 transition-all disabled:opacity-70 flex items-center gap-2"
                        >
                            {saving ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                            ) : (
                                <><Save className="w-4 h-4" /> Save Changes</>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
