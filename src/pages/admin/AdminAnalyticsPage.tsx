import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import AdminLayout from './AdminLayout'
import { Download } from 'lucide-react'

interface Stats {
  totalUsers: number
  usersWithRequests: number
  totalRequests: number
  photoRequests: number
  mealRecRequests: number
  mealPlanRequests: number
  mealsCooked: number
  shoppingTrips: number
  feedbackSubmitted: number
  pilotCommitments: number
  avgResponseMin: number | null
  dailyActive: { date: string; users: number }[]
}

export default function AdminAnalyticsPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => { loadStats() }, [dateFrom, dateTo])

  async function loadStats() {
    setLoading(true)
    const from = dateFrom || undefined
    const to = dateTo ? dateTo + 'T23:59:59Z' : undefined

    const [
      { count: totalUsers },
      { count: totalRequests },
      { count: photoReqs },
      { count: mealRecReqs },
      { count: mealPlanReqs },
      { count: mealsCooked },
      { count: shoppingTrips },
      { count: feedbackCount },
      { count: pilotCount },
      { data: responseTimes },
      { data: dailyEvents },
    ] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
      supabase.from('requests').select('id', { count: 'exact', head: true }).gte('created_at', from ?? '1970-01-01').lte('created_at', to ?? '9999-12-31'),
      supabase.from('requests').select('id', { count: 'exact', head: true }).eq('request_type', 'photo_recognition').gte('created_at', from ?? '1970-01-01'),
      supabase.from('requests').select('id', { count: 'exact', head: true }).eq('request_type', 'meal_recommendation').gte('created_at', from ?? '1970-01-01'),
      supabase.from('requests').select('id', { count: 'exact', head: true }).eq('request_type', 'meal_plan').gte('created_at', from ?? '1970-01-01'),
      supabase.from('analytics_events').select('id', { count: 'exact', head: true }).eq('event_name', 'meal_marked_cooked').gte('created_at', from ?? '1970-01-01'),
      supabase.from('analytics_events').select('id', { count: 'exact', head: true }).eq('event_name', 'shopping_trip_completed').gte('created_at', from ?? '1970-01-01'),
      supabase.from('feedback').select('id', { count: 'exact', head: true }).gte('created_at', from ?? '1970-01-01'),
      supabase.from('pilot_commitments').select('id', { count: 'exact', head: true }),
      supabase.from('requests').select('created_at, completed_at').eq('status', 'completed').not('completed_at', 'is', null).gte('created_at', from ?? '1970-01-01').limit(200),
      supabase.from('analytics_events').select('created_at, user_id').gte('created_at', from ?? '2020-01-01').lte('created_at', to ?? '9999-12-31').limit(2000),
    ])

    // Calculate avg response time
    let avgResponseMin: number | null = null
    if (responseTimes && responseTimes.length > 0) {
      const diffs = responseTimes.filter(r => r.completed_at).map(r => (new Date(r.completed_at!).getTime() - new Date(r.created_at).getTime()) / 60000)
      avgResponseMin = Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length)
    }

    // Daily active users
    const dayMap: Record<string, Set<string>> = {}
    dailyEvents?.forEach(e => {
      const day = e.created_at.split('T')[0]
      if (!dayMap[day]) dayMap[day] = new Set()
      if (e.user_id) dayMap[day].add(e.user_id)
    })
    const dailyActive = Object.entries(dayMap).sort(([a], [b]) => a.localeCompare(b)).slice(-14).map(([date, users]) => ({ date, users: users.size }))

    // Count unique users with requests
    const { data: reqUsers } = await supabase.from('requests').select('user_id').gte('created_at', from ?? '1970-01-01')
    const uniqueReqUsers = new Set(reqUsers?.map(r => r.user_id) ?? []).size

    setStats({
      totalUsers: totalUsers ?? 0,
      usersWithRequests: uniqueReqUsers,
      totalRequests: totalRequests ?? 0,
      photoRequests: photoReqs ?? 0,
      mealRecRequests: mealRecReqs ?? 0,
      mealPlanRequests: mealPlanReqs ?? 0,
      mealsCooked: mealsCooked ?? 0,
      shoppingTrips: shoppingTrips ?? 0,
      feedbackSubmitted: feedbackCount ?? 0,
      pilotCommitments: pilotCount ?? 0,
      avgResponseMin,
      dailyActive,
    })
    setLoading(false)
  }

  async function exportCSV() {
    setExporting(true)
    const { data } = await supabase.from('analytics_events').select('id, anon_user_id, event_name, session_id, related_type, metadata, created_at').order('created_at', { ascending: false }).limit(10000)
    if (!data) { setExporting(false); return }

    const headers = ['id', 'anon_user_id', 'event_name', 'session_id', 'related_type', 'metadata', 'created_at']
    const rows = data.map(e => [e.id, e.anon_user_id, e.event_name, e.session_id, e.related_type, JSON.stringify(e.metadata), e.created_at].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    const csv = [headers.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `foodflow-events-${new Date().toISOString().split('T')[0]}.csv`
    a.click(); URL.revokeObjectURL(url)
    setExporting(false)
  }

  const StatCard = ({ label, value, sub }: { label: string; value: number | string; sub?: string }) => (
    <div className="bg-white rounded-2xl border border-cream-200 p-4">
      <p className="text-xs text-sage-400 mb-1">{label}</p>
      <p className="text-2xl font-bold text-sage-800">{value}</p>
      {sub && <p className="text-xs text-sage-400 mt-0.5">{sub}</p>}
    </div>
  )

  return (
    <AdminLayout title="Analytics">
      <div className="space-y-5">
        <div className="flex gap-3 items-end flex-wrap">
          <div>
            <label className="text-xs text-sage-500 block mb-1">From</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-cream-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sage-400" />
          </div>
          <div>
            <label className="text-xs text-sage-500 block mb-1">To</label>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="px-3 py-2 rounded-xl border border-cream-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sage-400" />
          </div>
          <button onClick={() => { setDateFrom(''); setDateTo('') }} className="px-3 py-2 text-sm text-sage-500 border border-cream-300 rounded-xl bg-white hover:bg-cream-50">Clear</button>
          <button onClick={exportCSV} disabled={exporting}
            className="ml-auto flex items-center gap-2 px-4 py-2 bg-sage-600 text-white rounded-xl text-sm font-medium disabled:opacity-60">
            <Download className="w-4 h-4" /> {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>

        {loading ? <p className="text-sage-400 text-sm">Loading…</p> : stats && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard label="Total users" value={stats.totalUsers} />
              <StatCard label="Users with requests" value={stats.usersWithRequests} sub={`${Math.round(stats.usersWithRequests / Math.max(1, stats.totalUsers) * 100)}% of users`} />
              <StatCard label="Pilot commitments" value={stats.pilotCommitments} />
              <StatCard label="Avg response time" value={stats.avgResponseMin !== null ? `${stats.avgResponseMin} min` : '—'} />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <StatCard label="Total requests" value={stats.totalRequests} />
              <StatCard label="Photo uploads" value={stats.photoRequests} />
              <StatCard label="Meal rec requests" value={stats.mealRecRequests} />
              <StatCard label="Meal plan requests" value={stats.mealPlanRequests} />
              <StatCard label="Meals cooked" value={stats.mealsCooked} />
              <StatCard label="Shopping trips" value={stats.shoppingTrips} />
              <StatCard label="Feedback submitted" value={stats.feedbackSubmitted} />
            </div>

            {stats.dailyActive.length > 0 && (
              <div className="bg-white rounded-2xl border border-cream-200 p-4">
                <p className="text-sm font-semibold text-sage-800 mb-3">Daily active users (last 14 days)</p>
                <div className="flex items-end gap-1 h-24">
                  {stats.dailyActive.map(d => {
                    const max = Math.max(...stats.dailyActive.map(x => x.users), 1)
                    const pct = Math.max(5, (d.users / max) * 100)
                    return (
                      <div key={d.date} className="flex-1 flex flex-col items-center gap-1" title={`${d.date}: ${d.users} users`}>
                        <div className="w-full bg-sage-400 rounded-t" style={{ height: `${pct}%` }} />
                        <span className="text-xs text-sage-400 rotate-90 origin-left hidden md:block">{d.date.slice(5)}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AdminLayout>
  )
}
