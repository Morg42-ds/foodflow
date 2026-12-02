import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import AdminLayout from './AdminLayout'
import { supabase } from '../../lib/supabase'
import type { Request, KitchenPhoto, Profile } from '../../types/database'

interface IngForm { name: string; quantity: string; expiry_date: string }

export default function AdminRespondPhotoPage() {
  const { requestId } = useParams<{ requestId: string }>()
  const navigate = useNavigate()
  const [request, setRequest] = useState<(Request & { profiles: Profile }) | null>(null)
  const [photos, setPhotos] = useState<KitchenPhoto[]>([])
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({})
  const [ings, setIngs] = useState<IngForm[]>([{ name: '', quantity: '', expiry_date: '' }])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!requestId) return
    supabase.from('requests').select('*').eq('id', requestId).single().then(async ({ data }) => {
      if (!data) return
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', (data as never as { user_id: string }).user_id).single()
      setRequest({ ...(data as object), profiles: prof } as never)
    })
    supabase.from('kitchen_photos').select('*').eq('request_id', requestId).then(({ data }) => {
      setPhotos(data ?? [])
      data?.forEach(async p => {
        const { data: url } = await supabase.storage.from('kitchen-photos').createSignedUrl(p.storage_path, 3600)
        if (url?.signedUrl) setPhotoUrls(prev => ({ ...prev, [p.id]: url.signedUrl }))
      })
    })
  }, [requestId])

  async function publish() {
    if (!request || !requestId) return
    setSaving(true)
    const validIngs = ings.filter(i => i.name.trim())

    if (validIngs.length > 0) {
      await supabase.from('ingredients').insert(
        validIngs.map(i => ({
          user_id: request.user_id,
          name: i.name.trim(),
          quantity: i.quantity.trim() || null,
          expiry_date: i.expiry_date || null,
          status: 'available' as const,
          source: 'admin_added' as const,
        }))
      )
    }

    await supabase.from('kitchen_photos').update({ status: 'completed' }).eq('request_id', requestId)
    await supabase.from('requests').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', requestId)
    await supabase.from('notifications').insert({
      user_id: request.user_id,
      title: 'Your kitchen inventory has been updated!',
      body: `We identified ${validIngs.length} ingredient${validIngs.length !== 1 ? 's' : ''} from your photo.`,
      type: 'success',
    })

    setSaving(false)
    navigate('/admin/requests')
  }

  function updateIng(idx: number, field: keyof IngForm, value: string) {
    setIngs(prev => prev.map((i, j) => j === idx ? { ...i, [field]: value } : i))
  }

  return (
    <AdminLayout title="Process Kitchen Photo">
      <div className="max-w-2xl space-y-5">
        {request && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-sm">
            <p className="font-semibold text-blue-800">Photo from {(request as never as { profiles: Profile }).profiles?.first_name}</p>
          </div>
        )}

        {/* Photos */}
        <div className="space-y-3">
          {photos.map(p => (
            <div key={p.id}>
              {photoUrls[p.id] ? (
                <img src={photoUrls[p.id]} alt="Kitchen" className="w-full rounded-2xl max-h-72 object-contain bg-cream-100" />
              ) : (
                <div className="w-full h-40 bg-cream-100 rounded-2xl flex items-center justify-center text-sage-400">Loading photo…</div>
              )}
            </div>
          ))}
        </div>

        {/* Ingredient entry */}
        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sage-800">Identified ingredients</h3>
            <button onClick={() => setIngs(prev => [...prev, { name: '', quantity: '', expiry_date: '' }])}
              className="text-sm text-sage-600 font-medium flex items-center gap-1 hover:text-sage-800"><Plus className="w-4 h-4" />Add row</button>
          </div>
          {ings.map((ing, idx) => (
            <div key={idx} className="flex gap-2 mb-2">
              <input value={ing.name} onChange={e => updateIng(idx, 'name', e.target.value)} placeholder="Ingredient name"
                className="flex-1 px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
              <input value={ing.quantity} onChange={e => updateIng(idx, 'quantity', e.target.value)} placeholder="Qty"
                className="w-20 px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
              <input type="date" value={ing.expiry_date} onChange={e => updateIng(idx, 'expiry_date', e.target.value)}
                className="w-32 px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
              <button onClick={() => setIngs(prev => prev.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-600 p-1">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <button onClick={publish} disabled={saving}
          className="w-full py-4 bg-sage-600 text-white rounded-3xl font-bold disabled:opacity-60 hover:bg-sage-700">
          {saving ? 'Saving…' : 'Save inventory & notify customer'}
        </button>
      </div>
    </AdminLayout>
  )
}
