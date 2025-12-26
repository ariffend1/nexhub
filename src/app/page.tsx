'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  Monitor, Ticket, ClipboardList, Database, Shield, Server,
  BarChart3, Users, MessageSquare, Box, Clock, CheckCircle
} from 'lucide-react'

// Translations for landing page
const translations = {
  en: {
    badge: 'Operations Platform',
    subtitle: 'Complete operations platform for modern teams. Manage assets, tickets, inventory, and tasks in one place.',
    btnDashboard: 'Open Dashboard',
    btnLogin: 'Login as Admin',
    featuresTitle: 'Key Features',
    featuresSubtitle: 'Everything your team needs in one platform',
    feature1Title: 'Asset Management',
    feature1Desc: 'Track hardware, software, and licenses. Scan QR code for quick access.',
    feature2Title: 'Smart Ticketing',
    feature2Desc: 'Automated workflows, technician self-assign, and SLA tracking.',
    feature3Title: 'Task Boards',
    feature3Desc: 'Manage projects with Kanban boards and checklists.',
    feature4Title: 'Inventory & Stock',
    feature4Desc: 'Realtime stock tracking, low stock alerts, and stock opname.',
    feature5Title: 'Live Chat & Telegram',
    feature5Desc: 'Direct chat support with Telegram Bot integration.',
    feature6Title: 'Analytics Dashboard',
    feature6Desc: 'Team performance reports, ticket trends, and data visualization.',
    stat1: 'Uptime',
    stat2: 'Response Time',
    stat3: 'Active Modules',
    stat4: 'Role Support',
    footer1: '© 2024 NexHub - Operations Platform',
    footer2: 'Made with ❤️ for modern teams',
  },
  id: {
    badge: 'Platform Operasional',
    subtitle: 'Platform operasional lengkap untuk tim modern. Kelola aset, tiket, inventaris, dan tugas dalam satu tempat.',
    btnDashboard: 'Buka Dashboard',
    btnLogin: 'Login sebagai Admin',
    featuresTitle: 'Fitur Utama',
    featuresSubtitle: 'Semua yang dibutuhkan tim Anda dalam satu platform',
    feature1Title: 'Manajemen Aset',
    feature1Desc: 'Lacak hardware, software, dan lisensi. Scan QR code untuk akses cepat.',
    feature2Title: 'Smart Ticketing',
    feature2Desc: 'Workflow otomatis, self-assign teknisi, dan SLA tracking.',
    feature3Title: 'Task Boards',
    feature3Desc: 'Kelola proyek dengan Kanban board dan checklist.',
    feature4Title: 'Inventori & Stok',
    feature4Desc: 'Tracking stok realtime, alert low stock, dan stock opname.',
    feature5Title: 'Live Chat & Telegram',
    feature5Desc: 'Chat support langsung dengan integrasi Telegram Bot.',
    feature6Title: 'Analytics Dashboard',
    feature6Desc: 'Laporan performa tim, trend tiket, dan visualisasi data.',
    stat1: 'Waktu Aktif',
    stat2: 'Waktu Respon',
    stat3: 'Modul Aktif',
    stat4: 'Dukungan Peran',
    footer1: '© 2024 NexHub - Platform Operasional',
    footer2: 'Dibuat dengan ❤️ untuk tim modern',
  }
}

type Lang = 'en' | 'id'

export default function Home() {
  const [lang, setLang] = useState<Lang>('id')
  const t = translations[lang]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Top Bar with Language Toggle */}
      <div className="fixed top-0 right-0 p-4 z-50">
        <div className="flex items-center gap-1 bg-slate-800/80 backdrop-blur-sm rounded-lg p-1 border border-slate-700">
          <button
            onClick={() => setLang('en')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${lang === 'en'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
          >
            🇺🇸 EN
          </button>
          <button
            onClick={() => setLang('id')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${lang === 'id'
                ? 'bg-red-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
          >
            🇮🇩 ID
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center opacity-10" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-6 py-24 sm:py-32">
          <div className="text-center space-y-8">
            {/* Logo/Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-sm font-medium">
              <Server className="w-4 h-4" />
              {t.badge}
            </div>

            {/* Main Heading */}
            <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight">
              <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                NexHub
              </span>
            </h1>

            <p className="text-xl sm:text-2xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
              {t.subtitle}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Link
                href="/dashboard"
                className="group px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 rounded-xl font-bold text-lg transition-all transform hover:scale-105 hover:shadow-lg hover:shadow-blue-500/25 flex items-center justify-center gap-2"
              >
                <Monitor className="w-5 h-5" />
                {t.btnDashboard}
              </Link>
              <Link
                href="/login"
                className="px-8 py-4 bg-slate-800/50 hover:bg-slate-700/50 rounded-xl font-bold text-lg border border-slate-700 hover:border-slate-600 transition-all flex items-center justify-center gap-2 text-slate-300"
              >
                <Users className="w-5 h-5" />
                {t.btnLogin}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-white mb-4">{t.featuresTitle}</h2>
          <p className="text-slate-400">{t.featuresSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <FeatureCard icon={<Box className="w-8 h-8" />} title={t.feature1Title} description={t.feature1Desc} color="blue" />
          <FeatureCard icon={<Ticket className="w-8 h-8" />} title={t.feature2Title} description={t.feature2Desc} color="purple" />
          <FeatureCard icon={<ClipboardList className="w-8 h-8" />} title={t.feature3Title} description={t.feature3Desc} color="green" />
          <FeatureCard icon={<Database className="w-8 h-8" />} title={t.feature4Title} description={t.feature4Desc} color="orange" />
          <FeatureCard icon={<MessageSquare className="w-8 h-8" />} title={t.feature5Title} description={t.feature5Desc} color="cyan" />
          <FeatureCard icon={<BarChart3 className="w-8 h-8" />} title={t.feature6Title} description={t.feature6Desc} color="pink" />
        </div>
      </div>

      {/* Stats Section */}
      <div className="border-y border-slate-800 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <StatItem icon={<Shield />} value="100%" label={t.stat1} />
            <StatItem icon={<Clock />} value="<1d" label={t.stat2} />
            <StatItem icon={<CheckCircle />} value="15+" label={t.stat3} />
            <StatItem icon={<Users />} value="Multi" label={t.stat4} />
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 text-center text-slate-500 text-sm">
        <p>{t.footer1}</p>
        <p className="mt-2">{t.footer2}</p>
      </footer>
    </div>
  )
}

function FeatureCard({ icon, title, description, color }: {
  icon: React.ReactNode,
  title: string,
  description: string,
  color: string
}) {
  const colorClasses: Record<string, string> = {
    blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/20 text-blue-400',
    purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/20 text-purple-400',
    green: 'from-green-500/20 to-green-600/10 border-green-500/20 text-green-400',
    orange: 'from-orange-500/20 to-orange-600/10 border-orange-500/20 text-orange-400',
    cyan: 'from-cyan-500/20 to-cyan-600/10 border-cyan-500/20 text-cyan-400',
    pink: 'from-pink-500/20 to-pink-600/10 border-pink-500/20 text-pink-400',
  }

  return (
    <div className={`group p-6 rounded-2xl bg-gradient-to-br ${colorClasses[color]} border hover:scale-[1.02] transition-all`}>
      <div className={`mb-4 ${colorClasses[color].split(' ').pop()}`}>
        {icon}
      </div>
      <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
      <p className="text-slate-400 text-sm leading-relaxed">{description}</p>
    </div>
  )
}

function StatItem({ icon, value, label }: { icon: React.ReactNode, value: string, label: string }) {
  return (
    <div className="space-y-2">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-700/50 text-blue-400 mb-2">
        {icon}
      </div>
      <div className="text-3xl font-bold text-white">{value}</div>
      <div className="text-slate-400 text-sm">{label}</div>
    </div>
  )
}
