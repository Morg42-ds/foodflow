import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import AdminLayout from './AdminLayout'
import type { Request, Profile, UserPreferences, KitchenPhoto } from '../../types/database'
import { formatDistanceToNow } from 'date-fns'

interface RequestWithUser extends Request {
  profiles: Profile & { user_preferences: UserPreferences[] | null }
  kitchen_photos: KitchenPhoto[]
}

type Filter = 'all' | 'pending' | 'processing' | 'completed'

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<RequestWithUser[]>([])
  const [filter, setFilter] = useState<Filter>('pending')
  const [selected, setSelected] = useState<RequestWithUser | null>(null)
  const [selectedPrefs, setSelectedPrefs] = useState<UserPreferences | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadRequests() }, [filter])

  async function loadRequests() {
    setLoading(true)
    let q = supabase.from('requests').select(`
      *,
      profiles(*),
      kitchen_photos(*)
    `).order('created_at', { ascending: false })
    if (filter !== 'all') q = q.eq('status', filter)
    const { data } = await q.limit(50)
    setRequests((data as RequestWithUser[]) ?? [])
    setLoading(false)
  }

  async function selectRequest(req: RequestWithUser) {
    setSelected(req)
    setSelectedPrefs(null)
    const { data } = await supabase.from('user_preferences').select('*').eq('user_id', req.user_id).single()
    setSelectedPrefs(data as UserPreferences | null)
  }

  async function updateStatus(id: string, status: Request['status']) {
    await supabase.from('requests').update({ status, ...(status === 'completed' ? { completed_at: new Date().toISOString() } : {}) }).eq('id', id)
    loadRequests()
    if (selected?.id === id) setSelected(r => r ? { ...r, status } : r)
  }

  const typeLabel = { photo_recognition: '📷 Photo', meal_recommendation: '🍽️ Meal Rec', meal_plan: '📅 Meal Plan' }
  const statusColor = {
    pending: 'bg-amber-100 text-amber-700',
    processing: 'bg-blue-100 text-blue-700',
    completed: 'bg-sage-100 text-sage-700',
    cancelled: 'bg-gray-100 text-gray-500',
  }

  return (
    <AdminLayout title="Requests">
      <div className="flex gap-2 mb-4">
        {(['all', 'pending', 'processing', 'completed'] as Filter[]).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-xl text-sm font-medium capitalize border transition-all ${filter === f ? 'bg-sage-600 text-white border-sage-600' : 'border-cream-300 text-sage-600 bg-white'}`}>
            {f}
          </button>
        ))}
        <button onClick={loadRequests} className="ml-auto px-3 py-1.5 rounded-xl text-sm text-sage-500 border border-cream-300 bg-white hover:bg-cream-50">↻ Refresh</button>
      </div>

      <div className="flex gap-4">
        {/* List */}
        <div className="flex-1 space-y-2">
          {loading && <p className="text-sage-400 text-sm">Loading…</p>}
          {!loading && requests.length === 0 && <p className="text-sage-400 text-sm">No requests found.</p>}
          {requests.map(req => (
            <button key={req.id} onClick={() => selectRequest(req)}
              className={`w-full text-left bg-white rounded-2xl border p-4 hover:border-sage-300 transition-all ${selected?.id === req.id ? 'border-sage-500' : 'border-cream-200'}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-sm font-medium">{typeLabel[req.request_type]}</span>
                  <p className="text-xs text-sage-500 mt-0.5">{req.profiles?.first_name ?? 'User'} · {formatDistanceToNow(new Date(req.created_at), { addSuffix: true })}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-xl font-medium capitalize shrink-0 ${statusColor[req.status]}`}>{req.status}</span>
              </div>
            </button>
          ))}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="w-80 bg-white rounded-3xl border border-cream-200 p-4 space-y-4 h-fit sticky top-0">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sage-800">{typeLabel[selected.request_type]}</h3>
              <button onClick={() => setSelected(null)} className="text-sage-400 hover:text-sage-600">✕</button>
            </div>

            <div className="space-y-2 text-sm">
              <InfoRow label="Customer" value={`${selected.profiles?.first_name ?? '—'} (${selected.profiles?.email})`} />
              <InfoRow label="Submitted" value={new Date(selected.created_at).toLocaleString()} />
              <InfoRow label="Status" value={selected.status} />
              {selectedPrefs?.allergies && selectedPrefs.allergies.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-2">
                  <p className="text-red-700 text-xs font-semibold">⚠ Allergies: {selectedPrefs.allergies.join(', ')}</p>
                </div>
              )}
              {selectedPrefs?.dietary_restrictions && selectedPrefs.dietary_restrictions.length > 0 && (
                <InfoRow label="Dietary" value={selectedPrefs.dietary_restrictions.join(', ')} />
              )}
              {selectedPrefs?.disliked_foods && selectedPrefs.disliked_foods.length > 0 && (
                <InfoRow label="Dislikes" value={selectedPrefs.disliked_foods.join(', ')} />
              )}
            </div>

            {selected.metadata && Object.keys(selected.metadata as object).length > 0 && (
              <div>
                <p className="text-xs font-semibold text-sage-500 mb-1">Request details</p>
                <pre className="text-xs bg-cream-50 rounded-xl p-2 overflow-auto max-h-32">{JSON.stringify(selected.metadata, null, 2)}</pre>
              </div>
            )}

            {selected.kitchen_photos?.length > 0 && (
              <PhotosSection photos={selected.kitchen_photos} />
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-sage-500">Actions</p>
              <div className="flex flex-wrap gap-2">
                {selected.status === 'pending' && (
                  <button onClick={() => updateStatus(selected.id, 'processing')} className="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-medium">Start processing</button>
                )}
                {(selected.status === 'pending' || selected.status === 'processing') && (
                  <>
                    {selected.request_type === 'meal_recommendation' && (
                      <a href={`/admin/respond/meal/${selected.id}`} className="px-3 py-1.5 bg-sage-600 text-white rounded-xl text-xs font-medium">Add recommendations</a>
                    )}
                    {selected.request_type === 'meal_plan' && (
                      <a href={`/admin/respond/plan/${selected.id}`} className="px-3 py-1.5 bg-sage-600 text-white rounded-xl text-xs font-medium">Create meal plan</a>
                    )}
                    {selected.request_type === 'photo_recognition' && (
                      <a href={`/admin/respond/photo/${selected.id}`} className="px-3 py-1.5 bg-sage-600 text-white rounded-xl text-xs font-medium">Process photo</a>
                    )}
                    <button onClick={() => updateStatus(selected.id, 'completed')} className="px-3 py-1.5 bg-green-600 text-white rounded-xl text-xs font-medium">Mark complete</button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="text-sage-400 shrink-0">{label}</span>
      <span className="text-sage-800 text-right">{value}</span>
    </div>
  )
}

function PhotosSection({ photos }: { photos: KitchenPhoto[] }) {
  const [urls, setUrls] = useState<Record<string, string>>({})
  useEffect(() => {
    photos.forEach(async p => {
      const { data } = await supabase.storage.from('kitchen-photos').createSignedUrl(p.storage_path, 3600)
      if (data?.signedUrl) setUrls(prev => ({ ...prev, [p.id]: data.signedUrl }))
    })
  }, [photos])

  return (
    <div>
      <p className="text-xs font-semibold text-sage-500 mb-2">Kitchen photos</p>
      {photos.map(p => (
        <div key={p.id} className="mb-2">
          {urls[p.id] ? (
            <img src={urls[p.id]} alt="Kitchen" className="w-full rounded-xl object-cover max-h-48" />
          ) : (
            <div className="w-full h-24 bg-cream-100 rounded-xl flex items-center justify-center text-sage-400 text-xs">Loading…</div>
          )}
          <p className="text-xs text-sage-400 mt-1 capitalize">Status: {p.status}</p>
        </div>
      ))}
    </div>
  )
}
