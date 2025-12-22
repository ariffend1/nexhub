'use client'

import { useState } from 'react'
import { HelpCircle, X, BookOpen, Lightbulb, ArrowRight } from 'lucide-react'

interface HelpContent {
    title: string
    description: string
    steps?: string[]
    tips?: string[]
}

// Help content for each page
const HELP_CONTENT: Record<string, HelpContent> = {
    'dashboard': {
        title: 'Dashboard',
        description: 'Halaman utama yang menampilkan ringkasan statistik dan aktivitas terkini.',
        steps: [
            'Lihat jumlah total asset, ticket, dan maintenance',
            'Klik widget untuk masuk ke halaman detail',
            'Pantau ticket yang mendekati SLA deadline'
        ],
        tips: [
            'Refresh halaman untuk data terbaru',
            'Widget menampilkan data 7 hari terakhir'
        ]
    },
    'assets': {
        title: 'Manajemen Asset',
        description: 'Kelola semua asset IT perusahaan termasuk laptop, server, printer, dll.',
        steps: [
            'Klik "Add Asset" untuk menambah asset baru',
            'Gunakan filter untuk mencari asset tertentu',
            'Klik baris asset untuk melihat detail',
            'Scan QR Code untuk akses cepat ke detail asset'
        ],
        tips: [
            'Gunakan Import untuk menambah banyak asset sekaligus',
            'Asset dengan status MAINTENANCE tidak bisa di-checkout'
        ]
    },
    'assets-import': {
        title: 'Import Asset',
        description: 'Import banyak asset sekaligus menggunakan file CSV atau JSON.',
        steps: [
            'Download template CSV/JSON',
            'Isi data asset sesuai format',
            'Drag & drop file ke area upload',
            'Preview data sebelum import',
            'Klik "Import" untuk memproses'
        ],
        tips: [
            'Pastikan Serial Number unik',
            'Format tanggal: YYYY-MM-DD'
        ]
    },
    'tickets': {
        title: 'Tiket Helpdesk',
        description: 'Kelola permintaan bantuan dan laporan masalah dari pengguna.',
        steps: [
            'Klik "New Ticket" untuk membuat tiket baru',
            'Pilih prioritas sesuai urgensi masalah',
            'Assign teknisi yang akan menangani',
            'Update status sesuai progres penyelesaian'
        ],
        tips: [
            'Tiket HIGH/CRITICAL memiliki SLA lebih ketat',
            'Gunakan filter status untuk melihat tiket tertentu'
        ]
    },
    'tasks': {
        title: 'Task Management',
        description: 'Kelola tugas-tugas tim IT seperti maintenance rutin dan project.',
        steps: [
            'Buat task baru dengan klik "Add Task"',
            'Tetapkan deadline dan prioritas',
            'Update status: TODO → IN PROGRESS → DONE',
            'Tambah checklist untuk subtask'
        ],
        tips: [
            'Task overdue ditampilkan dengan warna merah',
            'Gunakan filter "My Tasks" untuk melihat tugas Anda'
        ]
    },
    'equipment-checkout': {
        title: 'Equipment Checkout',
        description: 'Sistem peminjaman peralatan untuk teknisi yang akan onsite.',
        steps: [
            'Klik "New Checkout" untuk meminjam peralatan',
            'Scan atau pilih item yang akan dipinjam',
            'Tunggu approval jika diperlukan',
            'Kembalikan sebelum jam 17:00'
        ],
        tips: [
            'Item mahal memerlukan approval Manager',
            'Foto kondisi peralatan saat checkout dan return'
        ]
    },
    'maintenance': {
        title: 'Maintenance Schedule',
        description: 'Jadwal pemeliharaan rutin untuk asset IT.',
        steps: [
            'Lihat jadwal maintenance yang akan datang',
            'Klik asset untuk melihat detail maintenance',
            'Update status setelah maintenance selesai'
        ],
        tips: [
            'Maintenance terjadwal otomatis membuat reminder',
            'Asset dalam maintenance tidak bisa di-checkout'
        ]
    },
    'inventory': {
        title: 'Inventory & Spare Parts',
        description: 'Kelola stok spare parts dan consumables.',
        steps: [
            'Tambah item baru dengan "Add Item"',
            'Update stok saat ada penambahan/penggunaan',
            'Lakukan Stock Opname berkala'
        ],
        tips: [
            'Item dengan stok dibawah minimum ditandai merah',
            'Gunakan Purchase Request untuk restock'
        ]
    },
    'holidays': {
        title: 'Public Holidays',
        description: 'Kelola hari libur nasional dan cuti bersama untuk perhitungan SLA.',
        steps: [
            'Lihat daftar hari libur per tahun',
            'Tambah hari libur khusus kantor',
            'Disable hari libur yang tidak diikuti kantor'
        ],
        tips: [
            'SLA tidak dihitung pada hari libur',
            'Hari libur dari API dapat di-disable jika kantor tetap buka'
        ]
    },
    'settings': {
        title: 'Settings',
        description: 'Konfigurasi sistem dan preferensi aplikasi.',
        steps: [
            'Profile: Update nama dan password',
            'User Access: Kelola pengguna sistem',
            'Feature Control: On/off fitur dan menu per role',
            'SLA Settings: Atur target waktu respons'
        ],
        tips: [
            'Hanya SUPER_ADMIN yang bisa mengubah semua settings',
            'Perubahan Feature Control langsung berlaku'
        ]
    },
    'kb': {
        title: 'Knowledge Base',
        description: 'Dokumentasi dan panduan teknis untuk tim IT.',
        steps: [
            'Cari artikel dengan kata kunci',
            'Filter berdasarkan kategori',
            'Buat artikel baru untuk dokumentasi'
        ],
        tips: [
            'Artikel publik bisa dilihat semua user',
            'Gunakan markdown untuk formatting'
        ]
    },
    'chat': {
        title: 'Chat Management',
        description: 'Monitor dan kelola semua chat support. Lihat SLA, statistik, dan history chat.',
        steps: [
            'Filter chat berdasarkan status (All/Open/In Progress/Closed)',
            'Cari chat berdasarkan nama employee atau handler',
            'Klik icon mata untuk melihat isi percakapan',
            'Export data ke Excel untuk reporting'
        ],
        tips: [
            'SLA warning menunjukkan chat yang hampir breach',
            'Avg Response Time menunjukkan performa tim secara keseluruhan'
        ]
    },
    'purchase-requests': {
        title: 'Purchase Requests',
        description: 'Kelola permintaan pembelian spare parts dan peralatan IT.',
        steps: [
            'Buat PR baru dengan klik "New Request"',
            'Isi detail item, quantity, dan justifikasi',
            'Tunggu approval dari Manager/Admin',
            'Track status PR sampai diterima'
        ],
        tips: [
            'PR di atas nominal tertentu perlu approval berlapis',
            'Lampirkan quotation untuk mempercepat approval'
        ]
    },
    'calendar': {
        title: 'Calendar',
        description: 'Lihat jadwal maintenance, deadline tiket, dan event penting lainnya.',
        steps: [
            'Navigasi bulan dengan arrow kiri/kanan',
            'Klik tanggal untuk melihat detail event',
            'Event berwarna sesuai jenis (maintenance, deadline, meeting)'
        ],
        tips: [
            'Hari libur nasional ditampilkan otomatis',
            'Maintenance terjadwal muncul sebagai event'
        ]
    },
    'analytics': {
        title: 'Analytics',
        description: 'Dashboard analitik untuk melihat performa dan trend.',
        steps: [
            'Pilih periode waktu untuk analisis',
            'Lihat grafik trend tiket, asset, dan maintenance',
            'Export data untuk reporting'
        ],
        tips: [
            'Gunakan filter untuk fokus pada data tertentu',
            'Bandingkan periode untuk melihat improvement'
        ]
    }
}

interface HelpButtonProps {
    pageKey: string
    className?: string
}

export function HelpButton({ pageKey, className = '' }: HelpButtonProps) {
    const [isOpen, setIsOpen] = useState(false)
    const content = HELP_CONTENT[pageKey]

    if (!content) return null

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className={`p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors ${className}`}
                title="Bantuan"
            >
                <HelpCircle className="w-5 h-5" />
            </button>

            {isOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                                    <BookOpen className="w-5 h-5" />
                                </div>
                                <div>
                                    <h2 className="font-bold text-slate-900">{content.title}</h2>
                                    <p className="text-xs text-slate-500">Panduan Penggunaan</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-2 hover:bg-slate-100 rounded-lg"
                            >
                                <X className="w-5 h-5 text-slate-400" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-4 space-y-4 overflow-y-auto max-h-[60vh]">
                            <p className="text-slate-600">{content.description}</p>

                            {content.steps && content.steps.length > 0 && (
                                <div className="bg-slate-50 rounded-xl p-4">
                                    <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                                        <ArrowRight className="w-4 h-4 text-blue-500" />
                                        Cara Penggunaan
                                    </h3>
                                    <ol className="space-y-2">
                                        {content.steps.map((step, index) => (
                                            <li key={index} className="flex items-start gap-3 text-sm text-slate-600">
                                                <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">
                                                    {index + 1}
                                                </span>
                                                <span className="pt-0.5">{step}</span>
                                            </li>
                                        ))}
                                    </ol>
                                </div>
                            )}

                            {content.tips && content.tips.length > 0 && (
                                <div className="bg-amber-50 rounded-xl p-4 border border-amber-100">
                                    <h3 className="font-bold text-amber-800 mb-3 flex items-center gap-2">
                                        <Lightbulb className="w-4 h-4" />
                                        Tips
                                    </h3>
                                    <ul className="space-y-2">
                                        {content.tips.map((tip, index) => (
                                            <li key={index} className="flex items-start gap-2 text-sm text-amber-700">
                                                <span className="text-amber-500 mt-1">•</span>
                                                {tip}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-4 border-t border-slate-200 bg-slate-50">
                            <button
                                onClick={() => setIsOpen(false)}
                                className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                            >
                                Mengerti
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

// Export help content for potential use elsewhere
export { HELP_CONTENT }
export type { HelpContent }
