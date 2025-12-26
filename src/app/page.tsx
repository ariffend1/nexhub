import Link from 'next/link'
import {
  Monitor, Ticket, ClipboardList, Database, Shield, Server,
  BarChart3, Users, MessageSquare, Box, Clock, CheckCircle
} from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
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
              Operations Platform
            </div>

            {/* Main Heading */}
            <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight">
              <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                NexHub
              </span>
            </h1>

            <p className="text-xl sm:text-2xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
              Platform operasional lengkap untuk tim modern.
              Kelola aset, tiket, inventaris, dan tugas dalam satu tempat.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Link
                href="/dashboard"
                className="group px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 rounded-xl font-bold text-lg transition-all transform hover:scale-105 hover:shadow-lg hover:shadow-blue-500/25 flex items-center justify-center gap-2"
              >
                <Monitor className="w-5 h-5" />
                Buka Dashboard
              </Link>
              <Link
                href="/login"
                className="px-8 py-4 bg-slate-800/50 hover:bg-slate-700/50 rounded-xl font-bold text-lg border border-slate-700 hover:border-slate-600 transition-all flex items-center justify-center gap-2 text-slate-300"
              >
                <Users className="w-5 h-5" />
                Login sebagai Admin
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-white mb-4">Fitur Utama</h2>
          <p className="text-slate-400">Semua yang dibutuhkan tim Anda dalam satu platform</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Feature Cards */}
          <FeatureCard
            icon={<Box className="w-8 h-8" />}
            title="Manajemen Aset"
            description="Lacak hardware, software, dan lisensi. Scan QR code untuk akses cepat."
            color="blue"
          />
          <FeatureCard
            icon={<Ticket className="w-8 h-8" />}
            title="Smart Ticketing"
            description="Workflow otomatis, self-assign teknisi, dan SLA tracking."
            color="purple"
          />
          <FeatureCard
            icon={<ClipboardList className="w-8 h-8" />}
            title="Task Boards"
            description="Kelola proyek dengan Kanban board dan checklist."
            color="green"
          />
          <FeatureCard
            icon={<Database className="w-8 h-8" />}
            title="Inventori & Stok"
            description="Tracking stok realtime, alert low stock, dan stock opname."
            color="orange"
          />
          <FeatureCard
            icon={<MessageSquare className="w-8 h-8" />}
            title="Live Chat & Telegram"
            description="Chat support langsung dengan integrasi Telegram Bot."
            color="cyan"
          />
          <FeatureCard
            icon={<BarChart3 className="w-8 h-8" />}
            title="Analytics Dashboard"
            description="Laporan performa tim, trend tiket, dan visualisasi data."
            color="pink"
          />
        </div>
      </div>

      {/* Stats Section */}
      <div className="border-y border-slate-800 bg-slate-800/30">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <StatItem icon={<Shield />} value="100%" label="Uptime" />
            <StatItem icon={<Clock />} value="<1s" label="Response Time" />
            <StatItem icon={<CheckCircle />} value="15+" label="Modul Aktif" />
            <StatItem icon={<Users />} value="Multi" label="Role Support" />
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 text-center text-slate-500 text-sm">
        <p>© 2024 NexHub - IT Operations Platform</p>
        <p className="mt-2">Dibuat dengan ❤️ untuk tim IT modern</p>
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
