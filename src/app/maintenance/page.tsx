import { Construction } from 'lucide-react'

export default function MaintenancePage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="text-center p-8 max-w-md">
                <div className="bg-yellow-100 p-4 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
                    <Construction className="w-10 h-10 text-yellow-600" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900 mb-2">Sedang Dalam Perbaikan</h1>
                <p className="text-slate-500 mb-6">
                    Sistem sedang menjalani pemeliharaan terjadwal. Kami akan segera kembali.
                    Silakan coba lagi dalam beberapa saat.
                </p>
                <div className="text-sm text-slate-400">
                    &copy; {new Date().getFullYear()} ithub IT Operations
                </div>
            </div>
        </div>
    )
}
