import { NavLink } from 'react-router-dom'
import { Home, UtensilsCrossed, CalendarDays, ShoppingCart, User } from 'lucide-react'

const NAV = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/kitchen', icon: UtensilsCrossed, label: 'Kitchen' },
  { to: '/meals', icon: CalendarDays, label: 'Meals' },
  { to: '/shopping', icon: ShoppingCart, label: 'Shopping' },
  { to: '/profile', icon: User, label: 'Profile' },
]

export default function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-cream-200 pb-safe z-40">
      <div className="max-w-lg mx-auto flex">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center py-2 gap-0.5 transition-colors ${
                isActive ? 'text-sage-600' : 'text-sage-400'
              }`
            }>
            <Icon className="w-6 h-6" />
            <span className="text-xs font-medium">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
