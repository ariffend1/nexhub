'use client'

import Link from 'next/link'
import { Lock } from 'lucide-react'

export default function RegisterPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-900 p-8 relative overflow-hidden">
            {/* Background Blobs for premium aesthetic */}
            <div className="absolute -top-24 -left-24 w-96 h-96 bg-purple-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
            <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>

            {/* Glassmorphic Container */}
            <div className="max-w-md w-full bg-slate-900/60 backdrop-blur-xl p-8 rounded-3xl border border-slate-800/80 text-center shadow-2xl relative z-10">
                <div className="inline-flex p-4 rounded-2xl bg-amber-500/10 mb-6 border border-amber-500/20 text-amber-400">
                    <Lock className="w-12 h-12" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-4">Registrasi Publik Dinonaktifkan</h2>
                <p className="text-slate-400 mb-8 leading-relaxed text-sm">
                    Pendaftaran akun baru secara mandiri saat ini tidak tersedia secara publik. Silakan hubungi Administrator IT perusahaan Anda untuk mendaftarkan akun baru.
                </p>
                <Link
                    href="/login"
                    className="inline-flex w-full items-center justify-center px-6 py-3.5 bg-blue-600 hover:bg-blue-700 rounded-xl font-bold text-white transition-all shadow-lg shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98]"
                >
                    Kembali ke Halaman Login
                </Link>
            </div>
        </div>
    )
}
