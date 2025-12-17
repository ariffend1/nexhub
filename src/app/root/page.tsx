'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Lock, Mail, Shield, Terminal, AlertTriangle } from 'lucide-react'
import Link from 'next/link'

export default function RootPortalPage() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const res = await signIn('credentials', {
                email,
                password,
                portal: 'root',
                redirect: false,
            })

            if (res?.error) {
                setError('Access Denied: Invalid credentials or unauthorized access.')
            } else {
                router.push('/dashboard')
            }
        } catch {
            setError('System error occurred')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 relative overflow-hidden">
            {/* Animated background grid */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,0,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,0,0,0.03)_1px,transparent_1px)] bg-[size:50px_50px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_100%)]"></div>

            {/* Warning stripes */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-red-600 via-yellow-500 to-red-600"></div>
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-red-600 via-yellow-500 to-red-600"></div>

            <div className="relative z-10 w-full max-w-md p-8">
                <div className="bg-slate-900 border-2 border-red-900/50 rounded-2xl shadow-2xl shadow-red-900/20 p-8">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-red-950 border-2 border-red-600 mb-4 animate-pulse">
                            <Shield className="w-8 h-8 text-red-500" />
                        </div>
                        <div className="flex items-center justify-center gap-2 mb-2">
                            <Terminal className="w-5 h-5 text-red-500" />
                            <h1 className="text-2xl font-bold text-red-500 font-mono tracking-wider">
                                ROOT_ACCESS_PORTAL
                            </h1>
                        </div>
                        <p className="text-slate-400 text-sm font-mono">IDENTITY</p>
                    </div>

                    {/* Login Form */}
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2 font-mono">
                                IDENTITY
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Mail className="h-5 w-5 text-slate-500" />
                                </div>
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="block w-full pl-10 pr-3 py-3 bg-slate-950 border border-red-900/30 rounded-lg text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent font-mono"
                                    placeholder="support@nexhub.id"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300 mb-2 font-mono">
                                PASSPHRASE
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-slate-500" />
                                </div>
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full pl-10 pr-3 py-3 bg-slate-950 border border-red-900/30 rounded-lg text-slate-300 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent font-mono"
                                    placeholder="••••••••••••••••••••••••"
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-950/50 border-l-4 border-red-600 text-red-400 px-4 py-3 rounded flex items-start gap-2">
                                <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                                <span className="text-sm font-mono">{error}</span>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-red-600 rounded-lg shadow-lg shadow-red-900/30 text-sm font-bold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-600 focus:ring-offset-slate-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-mono tracking-wider"
                        >
                            {loading ? 'INITIALIZING SESSION...' : (
                                <>
                                    INITIALIZE SESSION
                                    <Terminal className="w-4 h-4" />
                                </>
                            )}
                        </button>
                    </form>

                    {/* Footer */}
                    <div className="mt-8 pt-6 border-t border-slate-800">
                        <div className="text-center space-y-2">
                            <p className="text-xs text-slate-500 font-mono">
                                RESTRICTED AREA • AUTHORIZED PERSONNEL ONLY • IP LOGGED
                            </p>
                            <Link
                                href="/login"
                                className="text-xs text-red-500 hover:text-red-400 font-mono underline"
                            >
                                &lt; Return to Standard Portal
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Warning message */}
                <div className="mt-6 text-center">
                    <p className="text-xs text-slate-600 font-mono">
                        ⚠️ All access attempts are monitored and recorded
                    </p>
                </div>
            </div>
        </div>
    )
}
