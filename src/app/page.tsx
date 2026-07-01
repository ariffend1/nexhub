import Link from 'next/link'

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white">
      <div className="text-center space-y-6 max-w-lg px-6">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          NexHub
        </h1>
        <p className="text-slate-400 text-xl">
          The complete IT Operations Platform for modern teams.
          Manage assets, tickets, and tasks in one place.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
          <Link
            href="/dashboard"
            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold text-white transition-all transform hover:scale-105"
          >
            Go to Dashboard
          </Link>
          <Link
            href="/login"
            className="px-8 py-3 bg-slate-800 hover:bg-slate-700 rounded-lg font-semibold text-white border border-slate-700 text-center"
          >
            Login as Admin
          </Link>
        </div>
      </div>

      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-center text-slate-400 max-w-4xl px-6">
        <div className="p-4">
          <h3 className="text-white font-bold text-lg mb-2">Asset Management</h3>
          <p>Track hardware, software, and licenses with ease.</p>
        </div>
        <div className="p-4">
          <h3 className="text-white font-bold text-lg mb-2">Smart Ticketing</h3>
          <p>Automated workflows and self-assign for technicians.</p>
        </div>
        <div className="p-4">
          <h3 className="text-white font-bold text-lg mb-2">Task Boards</h3>
          <p>Manage projects with Kanban boards and checklists.</p>
        </div>
      </div>
    </div>
  )
}
