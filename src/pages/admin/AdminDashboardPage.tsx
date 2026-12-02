import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import AdminLayout from './AdminLayout'
import { Inbox, Users, Camera, ChefHat } from 'lucide-react'

export default function AdminDashboardPage() {
  const navigate = useNavigate()
  const [counts, setCounts] = useState({ pending: 0, processing: 0, customers: 0, photos: 0 })

  useEffect(() => {
    Promise.all([
      supabase.from('requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('requests').select('id', { count: 'exact', head: true }).eq('status', 'processing'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
      supabase.from('kitchen_photos').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ]).then(([p, pr, c, ph]) => {
      setCounts({ pending: p.count ?? 0, processing: pr.count ?? 0, customers: c.count ?? 0, photos: ph.count ?? 0 })
    })
  }, [])

  const cards = [
    { label: 'Pending requests', value: counts.pending, icon: Inbox, color: 'text-amber-600 bg-amber-50', to: '/admin/requests' },
    { label: 'In progress', value: counts.processing, icon: ChefHat, color: 'text-blue-600 bg-blue-50', to: '/admin/requests' },
    { label: 'Customers', value: counts.customers, icon: Users, color: 'text-sage-600 bg-sage-50', to: '/admin/customers' },
    { label: 'Photos pending', value: counts.photos, icon: Camera, color: 'text-purple-600 bg-purple-50', to: '/admin/requests' },
  ]

  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {cards.map(({ label, value, icon: Icon, color, to }) => (
            <button key={label} onClick={() => navigate(to)}
              className="bg-white rounded-2xl border border-cream-200 p-4 text-left hover:border-sage-300 transition-all">
              <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-sage-900">{value}</p>
              <p className="text-xs text-sage-400 mt-0.5">{label}</p>
            </button>
          ))}
        </div>

        <div className="bg-sage-50 border border-sage-200 rounded-2xl p-4">
          <h3 className="font-semibold text-sage-800 mb-1">Quick actions</h3>
          <div className="flex flex-wrap gap-2 mt-2">
            <button onClick={() => navigate('/admin/requests')} className="px-4 py-2 bg-sage-600 text-white rounded-xl text-sm font-medium">View all requests</button>
            <button onClick={() => navigate('/admin/analytics')} className="px-4 py-2 bg-white border border-cream-300 text-sage-700 rounded-xl text-sm font-medium">Analytics & export</button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
