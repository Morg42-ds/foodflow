import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import AdminLayout from './AdminLayout'
import type { Request, Profile, UserPreferences, KitchenPhoto } from '../../types/database'
import { formatDistanceToNow } from 'date-fns'
import { Copy, Check } from 'lucide-react'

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
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => { loadRequests() }, [filter])

  async function loadRequests() {
    setLoading(true)
    setError(null)
    let q = supabase.from('requests').select('*').order('created_at', { ascending: false })
    if (filter !== 'all') q = q.eq('status', filter)
    const { data: reqs, error: reqError } = await q.limit(50)
    if (reqError) {
      setError(reqError.message)
      setRequests([])
      setLoading(false)
      return
    }
    const list = (reqs ?? []) as Request[]
    const userIds = [...new Set(list.map(r => r.user_id))]
    const reqIds = list.map(r => r.id)
    const [{ data: profs }, { data: photos }] = await Promise.all([
      userIds.length ? supabase.from('profiles').select('*').in('id', userIds) : Promise.resolve({ data: [] }),
      reqIds.length ? supabase.from('kitchen_photos').select('*').in('request_id', reqIds) : Promise.resolve({ data: [] }),
    ])
    const profileById = new Map((profs as Profile[] ?? []).map(p => [p.id, p]))
    setRequests(list.map(r => ({
      ...r,
      profiles: profileById.get(r.user_id) as RequestWithUser['profiles'],
      kitchen_photos: (photos as KitchenPhoto[] ?? []).filter(p => p.request_id === r.id),
    })))
    setLoading(false)
  }

  async function selectRequest(req: RequestWithUser) {
    setSelected(req)
    setSelectedPrefs(null)
    const { data } = await supabase.from('user_preferences').select('*').eq('user_id', req.user_id).single()
    setSelectedPrefs(data as UserPreferences | null)
  }

  async function copyAiPrompt() {
    if (!selected) return
    const meta = selected.metadata as Record<string, unknown> ?? {}
    const name = selected.profiles?.first_name ?? 'the customer'
    const allergies = selectedPrefs?.allergies?.length ? `Allergies: ${selectedPrefs.allergies.join(', ')}` : ''
    const dietary = selectedPrefs?.dietary_restrictions?.length ? `Dietary restrictions: ${selectedPrefs.dietary_restrictions.join(', ')}` : ''
    const dislikes = selectedPrefs?.disliked_foods?.length ? `Dislikes: ${selectedPrefs.disliked_foods.join(', ')}` : ''
    const restrictions = [allergies, dietary, dislikes].filter(Boolean).join('\n') || 'None specified'

    let prompt = ''

    if (selected.request_type === 'photo_recognition') {
      const photoUrls: string[] = []
      for (const photo of selected.kitchen_photos ?? []) {
        const { data } = await supabase.storage.from('kitchen-photos').createSignedUrl(photo.storage_path, 3600)
        if (data?.signedUrl) photoUrls.push(data.signedUrl)
      }
      prompt = `You are helping a meal planning service identify ingredients from a kitchen photo.

Customer: ${name}
Dietary info:
${restrictions}

Please analyze the kitchen photo(s) below and list all visible ingredients. For each ingredient, include an estimated quantity if possible.

Format your response as a simple list:
- [ingredient name]: [estimated quantity]

${photoUrls.length > 0 ? 'Photo URL(s):\n' + photoUrls.join('\n') : '(No photos attached)'}`
    }

    else if (selected.request_type === 'meal_recommendation') {
      prompt = `You are helping a meal planning service recommend meals for a customer.

Customer: ${name}
Dietary info:
${restrictions}

Request details:
- People: ${meta.people ?? 1}
- Available cook time: ${meta.cook_time ?? 'flexible'}
- Energy level: ${meta.energy_level ?? 'not specified'}
- Willing to buy missing ingredients: ${meta.willing_to_buy ? 'Yes' : 'No'}
- Cravings/notes: ${meta.cravings ?? 'None'}

Please suggest 3 meal options. For each meal provide:
1. Meal name
2. Brief description (1-2 sentences)
3. Prep time + cook time
4. Difficulty (easy/medium/hard)
5. Ingredients list (mark which ones are commonly in most kitchens)
6. Step-by-step instructions`
    }

    else if (selected.request_type === 'meal_plan') {
      prompt = `You are helping a meal planning service create a meal plan for a customer.

Customer: ${name}
Dietary info:
${restrictions}

Request details:
- Days: ${meta.days ?? 5}
- People: ${meta.people ?? 1}
- Meal types: ${(meta.meals as string[] ?? ['dinner']).join(', ')}
- Batch cooking OK: ${meta.batch_cooking ? 'Yes' : 'No'}
- Prioritize existing ingredients: ${meta.prioritize_existing ? 'Yes' : 'No'}
- Budget: ${meta.budget ?? 'Not specified'}
- Schedule notes: ${meta.constraints ?? 'None'}

Please create a ${meta.days ?? 5}-day meal plan. For each meal provide:
- Day and meal type (breakfast/lunch/dinner)
- Meal name
- Brief description
- Prep time + cook time
- Instructions (brief)

Group by day and keep it practical for a home cook.`
    }

    await navigator.clipboard.writeText(prompt)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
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
      <div className="flex flex-wrap gap-2 mb-4">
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
        <div className="flex-1 min-w-0 space-y-2">
          {loading && <p className="text-sage-400 text-sm">Loading…</p>}
          {error && <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl p-3">Could not load requests: {error}</p>}
          {!loading && !error && requests.length === 0 && <p className="text-sage-400 text-sm">No requests found.</p>}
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
          <div className="fixed inset-0 z-50 overflow-y-auto bg-white p-4 pt-[max(1rem,env(safe-area-inset-top))] space-y-4 md:static md:inset-auto md:z-auto md:w-80 md:shrink-0 md:rounded-3xl md:border md:border-cream-200 md:h-fit md:sticky md:top-0">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sage-800">{typeLabel[selected.request_type]}</h3>
              <button onClick={() => setSelected(null)} className="p-2 -m-2 text-lg text-sage-400 hover:text-sage-600">✕</button>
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
                <button onClick={copyAiPrompt}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white rounded-xl text-xs font-medium hover:bg-purple-700 transition-colors">
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy AI prompt'}
                </button>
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
      <span className="text-sage-800 text-right break-all">{value}</span>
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
