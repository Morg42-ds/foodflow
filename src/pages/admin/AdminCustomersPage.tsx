import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import AdminLayout from './AdminLayout'
import type { Profile } from '../../types/database'

interface CustomerRow extends Profile {
  request_count: number
  last_request: string | null
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState<{ rating: number | null; helped_decide: boolean | null; created_at: string }[]>([])

  useEffect(() => { loadCustomers() }, [])

  async function loadCustomers() {
    setLoading(true)
    const { data: profiles } = await supabase.from('profiles').select('*').eq('role', 'customer').order('created_at', { ascending: false })
    if (!profiles) { setLoading(false); return }

    const enriched: CustomerRow[] = await Promise.all(profiles.map(async p => {
      const { count } = await supabase.from('requests').select('id', { count: 'exact', head: true }).eq('user_id', p.id)
      const { data: last } = await supabase.from('requests').select('created_at').eq('user_id', p.id).order('created_at', { ascending: false }).limit(1).single()
      return { ...p, request_count: count ?? 0, last_request: last?.created_at ?? null }
    }))
    setCustomers(enriched)
    setLoading(false)
  }

  async function loadFeedback(userId: string) {
    const { data } = await supabase.from('feedback').select('rating, helped_decide, created_at').eq('user_id', userId).order('created_at', { ascending: false })
    setFeedback(data ?? [])
    setSelected(userId)
  }

  const selectedCustomer = customers.find(c => c.id === selected)

  return (
    <AdminLayout title="Customers">
      <div className="flex gap-4">
        <div className="flex-1 min-w-0">
          {loading && <p className="text-sage-400 text-sm">Loading…</p>}
          <div className="bg-white rounded-2xl border border-cream-200 overflow-hidden">
            <table className="w-full text-sm table-fixed">
              <thead className="bg-cream-50 border-b border-cream-200">
                <tr>
                  <th className="text-left px-3 py-3 text-sage-500 font-medium">Name</th>
                  <th className="hidden md:table-cell text-left px-3 py-3 text-sage-500 font-medium">Email</th>
                  <th className="w-20 text-center px-3 py-3 text-sage-500 font-medium">Requests</th>
                  <th className="hidden md:table-cell text-left px-3 py-3 text-sage-500 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody>
                {customers.map(c => (
                  <tr key={c.id} onClick={() => loadFeedback(c.id)}
                    className={`border-b border-cream-100 cursor-pointer hover:bg-cream-50 ${selected === c.id ? 'bg-sage-50' : ''}`}>
                    <td className="px-3 py-3">
                      <p className="font-medium text-sage-800 truncate">{c.first_name ?? '—'}</p>
                      <p className="md:hidden text-xs text-sage-400 truncate">{c.email}</p>
                    </td>
                    <td className="hidden md:table-cell px-3 py-3 text-sage-500 truncate">{c.email}</td>
                    <td className="px-3 py-3 text-center text-sage-700 font-medium">{c.request_count}</td>
                    <td className="hidden md:table-cell px-3 py-3 text-sage-400 text-xs">{new Date(c.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {selected && selectedCustomer && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-white p-4 pt-[max(1rem,env(safe-area-inset-top))] space-y-4 md:static md:inset-auto md:z-auto md:w-72 md:shrink-0 md:rounded-3xl md:border md:border-cream-200 md:h-fit md:sticky md:top-0">
            <div className="flex justify-between items-start">
              <div className="min-w-0">
                <h3 className="font-bold text-sage-800">{selectedCustomer.first_name ?? 'User'}</h3>
                <p className="text-xs text-sage-400 break-all">{selectedCustomer.email}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 -m-2 text-lg text-sage-400">✕</button>
            </div>
            <div className="text-sm space-y-2">
              <Row label="Household" value={String(selectedCustomer.household_size ?? 1)} />
              <Row label="Experience" value={selectedCustomer.cooking_experience ?? '—'} />
              <Row label="Requests" value={String(selectedCustomer.request_count)} />
              <Row label="Onboarded" value={selectedCustomer.onboarding_completed ? 'Yes' : 'No'} />
            </div>
            {feedback.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-sage-500 mb-2">Feedback</p>
                {feedback.map((f, i) => (
                  <div key={i} className="text-xs text-sage-600 mb-1">
                    {f.rating && <span>{'⭐'.repeat(f.rating)} </span>}
                    {f.helped_decide !== null && <span>{f.helped_decide ? '✓ Helped' : '✗ Didn\'t help'}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-sage-400">{label}</span>
      <span className="text-sage-800 font-medium capitalize">{value}</span>
    </div>
  )
}
