import { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Inbox, Users, BarChart3, LogOut, Leaf } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

const NAV = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/requests', icon: Inbox, label: 'Requests' },
  { to: '/admin/customers', icon: Users, label: 'Customers' },
  { to: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
]

export default function AdminLayout({ children, title }: { children: ReactNode; title: string }) {
  const { signOut } = useAuth()

  return (
    <div className="min-h-screen bg-cream-50 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-white border-r border-cream-200 p-4">
        <div className="flex items-center gap-2 mb-8 px-2">
          <div className="w-8 h-8 bg-sage-600 rounded-xl flex items-center justify-center">
            <Leaf className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-sage-900">FoodFlow</span>
          <span className="text-xs bg-sage-100 text-sage-600 px-1.5 py-0.5 rounded-lg">Admin</span>
        </div>
        <nav className="space-y-1 flex-1">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} end={to === '/admin'}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${isActive ? 'bg-sage-600 text-white' : 'text-sage-600 hover:bg-cream-100'}`
              }>
              <Icon className="w-4 h-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => signOut()} className="flex items-center gap-2 px-3 py-2.5 text-sage-500 hover:text-sage-700 text-sm font-medium rounded-xl hover:bg-cream-100">
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <header className="bg-white border-b border-cream-200 px-4 md:px-6 py-3 md:py-4 pt-[max(0.75rem,env(safe-area-inset-top))] flex items-center justify-between gap-2">
          <h1 className="text-lg font-bold text-sage-900 truncate">{title}</h1>
          {/* Mobile nav */}
          <div className="flex md:hidden gap-1">
            {NAV.map(({ to, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/admin'}
                className={({ isActive }) => `p-2 rounded-xl ${isActive ? 'bg-sage-600 text-white' : 'text-sage-500'}`}>
                <Icon className="w-5 h-5" />
              </NavLink>
            ))}
            <button onClick={() => signOut()} className="p-2 text-sage-400 hover:text-sage-700 rounded-xl">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}
