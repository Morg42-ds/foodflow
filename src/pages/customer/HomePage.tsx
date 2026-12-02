import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChefHat, CalendarDays, UtensilsCrossed, ShoppingCart, Bell, Clock, LogOut } from 'lucide-react'
import AppShell from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { track } from '../../lib/analytics'
import type { Notification, MealRecommendation, PlannedMeal, Ingredient } from '../../types/database'
import { formatDistanceToNow } from 'date-fns'

export default function HomePage() {
  const { profile, user, signOut } = useAuth()
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [recentRecs, setRecentRecs] = useState<MealRecommendation[]>([])
  const [upcomingMeals, setUpcomingMeals] = useState<PlannedMeal[]>([])
  const [expiringIngredients, setExpiringIngredients] = useState<Ingredient[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!user) return
    loadData()
    // Poll for new notifications every 30s
    const interval = setInterval(loadData, 30000)
    return () => clearInterval(interval)
  }, [user])

  async function loadData() {
    if (!user) return
    const today = new Date().toISOString().split('T')[0]
    const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

    const [notifs, recs, meals, expiring] = await Promise.all([
      supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
      supabase.from('meal_recommendations').select('*').eq('user_id', user.id).eq('status', 'pending').order('created_at', { ascending: false }).limit(3),
      supabase.from('planned_meals').select('*').eq('user_id', user.id).gte('meal_date', today).in('status', ['planned','accepted']).order('meal_date').limit(5),
      supabase.from('ingredients').select('*').eq('user_id', user.id).eq('status', 'available').lte('expiry_date', soon).gte('expiry_date', today).order('expiry_date').limit(5),
    ])

    setNotifications(notifs.data ?? [])
    setUnreadCount((notifs.data ?? []).filter(n => !n.read).length)
    setRecentRecs(recs.data ?? [])
    setUpcomingMeals(meals.data ?? [])
    setExpiringIngredients(expiring.data ?? [])
  }

  async function markNotifRead(id: string) {
    await supabase.from('notifications').update({ read: true }).eq('id', id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const actions = [
    { label: 'Help me cook tonight', icon: ChefHat, to: '/meals/cook', color: 'bg-sage-600', textColor: 'text-white', onClick: () => { track('cooking_feature_opened'); navigate('/meals/cook') } },
    { label: 'Help me plan my meals', icon: CalendarDays, to: '/meals/plan', color: 'bg-sage-100', textColor: 'text-sage-800', onClick: () => { track('meal_planning_feature_opened'); navigate('/meals/plan') } },
    { label: 'My kitchen', icon: UtensilsCrossed, to: '/kitchen', color: 'bg-cream-200', textColor: 'text-sage-800', onClick: () => { track('kitchen_feature_opened'); navigate('/kitchen') } },
    { label: 'My shopping list', icon: ShoppingCart, to: '/shopping', color: 'bg-cream-200', textColor: 'text-sage-800', onClick: () => { track('shopping_feature_opened'); navigate('/shopping') } },
  ]

  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    return 'Good evening'
  })()

  return (
    <AppShell>
      <div className="pt-4 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sage-500 text-sm">{greeting}</p>
            <h1 className="text-2xl font-bold text-sage-900">{profile?.first_name ?? 'Welcome'} 👋</h1>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => navigate('/notifications')} className="relative p-2">
              <Bell className="w-6 h-6 text-sage-600" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-sage-600 rounded-full text-white text-xs flex items-center justify-center font-bold">{unreadCount}</span>
              )}
            </button>
            <button onClick={() => signOut()} className="p-2 text-sage-400 hover:text-sage-700">
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main actions */}
        <div className="grid grid-cols-2 gap-3">
          {actions.map(({ label, icon: Icon, color, textColor, onClick }) => (
            <button key={label} onClick={onClick}
              className={`${color} ${textColor} rounded-3xl p-4 flex flex-col gap-3 text-left active:scale-95 transition-transform`}>
              <Icon className="w-7 h-7" />
              <span className="font-semibold text-sm leading-tight">{label}</span>
            </button>
          ))}
        </div>

        {/* Unread notifications */}
        {notifications.filter(n => !n.read).length > 0 && (
          <div className="space-y-2">
            <h2 className="font-semibold text-sage-800">New for you</h2>
            {notifications.filter(n => !n.read).map(n => (
              <button key={n.id} onClick={() => { markNotifRead(n.id); if (n.related_type === 'meal_recommendation') navigate('/meals/results/' + n.related_id) }}
                className="w-full bg-sage-50 border border-sage-200 rounded-2xl p-3 text-left flex gap-3 items-start">
                <div className="w-2 h-2 bg-sage-500 rounded-full mt-2 shrink-0" />
                <div>
                  <p className="font-medium text-sage-800 text-sm">{n.title}</p>
                  {n.body && <p className="text-sage-600 text-xs mt-0.5">{n.body}</p>}
                  <p className="text-sage-400 text-xs mt-1">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Recent recommendations */}
        {recentRecs.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-semibold text-sage-800">Recommendations ready</h2>
            {recentRecs.map(r => (
              <button key={r.id} onClick={() => navigate('/meals/results/' + r.request_id)}
                className="w-full bg-white rounded-2xl p-3 text-left flex items-center gap-3 border border-cream-200">
                <ChefHat className="w-8 h-8 text-sage-500 shrink-0" />
                <div>
                  <p className="font-medium text-sage-800 text-sm">{r.meal_name}</p>
                  {r.prep_time_min && <p className="text-sage-500 text-xs">{r.prep_time_min + (r.cook_time_min ?? 0)} min</p>}
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Upcoming planned meals */}
        {upcomingMeals.length > 0 && (
          <div className="space-y-2">
            <h2 className="font-semibold text-sage-800">Coming up</h2>
            {upcomingMeals.map(m => (
              <div key={m.id} className="bg-white rounded-2xl p-3 flex items-center gap-3 border border-cream-200">
                <div className="w-10 h-10 bg-cream-100 rounded-2xl flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-sage-500" />
                </div>
                <div>
                  <p className="font-medium text-sage-800 text-sm">{m.meal_name}</p>
                  <p className="text-sage-500 text-xs capitalize">{m.meal_date} · {m.meal_type}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Expiring ingredients */}
        {expiringIngredients.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
            <h2 className="font-semibold text-amber-800 mb-2">Use soon ⏰</h2>
            <ul className="space-y-1">
              {expiringIngredients.map(i => (
                <li key={i.id} className="text-sm text-amber-700 flex justify-between">
                  <span>{i.name}</span>
                  <span className="text-amber-500 text-xs">{i.expiry_date}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </AppShell>
  )
}
