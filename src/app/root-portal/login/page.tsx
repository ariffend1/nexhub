'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Terminal, Lock, ChevronRight, AlertOctagon } from 'lucide-react'

export default function RootLoginPage() {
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
                portal: 'root', // Critical: Identifies this as a Root login attempt
                redirect: false,
            })

            if (res?.error) {
                setError('Access Denied: Invalid credentials or unauthorized access.')
            } else {
                router.push('/dashboard')
            }
        } catch {
            setError('System Error: Connection refused.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-black text-green-500 font-mono flex items-center justify-center p-4">
            <div className="w-full max-w-md border border-green-900 bg-black shadow-[0_0_50px_rgba(34,197,94,0.1)] p-8 rounded-none relative overflow-hidden">
                {/* Scanline Effect */}
                <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.5)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20"></div>

                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-8 border-b border-green-900 pb-4">
                        <Terminal className="w-6 h-6 animate-pulse" />
                        <h1 className="text-xl font-bold tracking-widest">ROOT_ACCESS_PORTAL</h1>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-xs uppercase tracking-widest mb-2 opacity-70">Identity</label>
                            <div className="relative group">
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full bg-black border border-green-800 text-green-500 px-4 py-3 focus:border-green-500 focus:shadow-[0_0_15px_rgba(34,197,94,0.3)] outline-none transition-all placeholder-green-900"
                                    placeholder="root@system.local"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs uppercase tracking-widest mb-2 opacity-70">Passphrase</label>
                            <div className="relative group">
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full bg-black border border-green-800 text-green-500 px-4 py-3 focus:border-green-500 focus:shadow-[0_0_15px_rgba(34,197,94,0.3)] outline-none transition-all placeholder-green-900"
                                    placeholder="••••••••••••"
                                />
                                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50" />
                            </div>
                        </div>

                        {error && (
                            <div className="border border-red-900 bg-red-900/10 text-red-500 p-3 text-xs flex items-center gap-2">
                                <AlertOctagon className="w-4 h-4" />
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-green-900/20 border border-green-700 text-green-500 py-3 hover:bg-green-500 hover:text-black transition-all duration-300 font-bold tracking-widest uppercase flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {loading ? 'AUTHENTICATING...' : (
                                <>
                                    Initialize Session <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-8 text-[10px] text-green-900 text-center uppercase tracking-widest">
                        Restricted Area • Authorized Personnel Only • IP Logged
                    </div>
                </div>
            </div>
        </div>
    )
}
