import { useEffect, useRef, useState } from 'react'
import { Camera, Plus, Package, Trash2, CheckCircle } from 'lucide-react'
import AppShell from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { track } from '../../lib/analytics'
import type { Ingredient, KitchenPhoto } from '../../types/database'

export default function KitchenPage() {
  const { user } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)
  const [ingredients, setIngredients] = useState<Ingredient[]>([])
  const [photos, setPhotos] = useState<KitchenPhoto[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newQty, setNewQty] = useState('')
  const [newExpiry, setNewExpiry] = useState('')
  const [uploading, setUploading] = useState(false)
  const [adding, setAdding] = useState(false)

  useEffect(() => { if (user) loadData() }, [user])

  async function loadData() {
    if (!user) return
    const [ings, pics] = await Promise.all([
      supabase.from('ingredients').select('*').eq('user_id', user.id).eq('status', 'available').order('name'),
      supabase.from('kitchen_photos').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
    ])
    setIngredients(ings.data ?? [])
    setPhotos(pics.data ?? [])
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !user) return
    if (file.size > 10 * 1024 * 1024) { alert('Photo must be under 10 MB'); return }
    if (!file.type.startsWith('image/')) { alert('Please upload an image file'); return }

    setUploading(true)
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`

    const { error: uploadError } = await supabase.storage.from('kitchen-photos').upload(path, file)
    if (uploadError) { alert('Upload failed: ' + uploadError.message); setUploading(false); return }

    const { data: req } = await supabase.from('requests').insert({
      user_id: user.id,
      request_type: 'photo_recognition',
      status: 'pending',
    }).select().single()

    await supabase.from('kitchen_photos').insert({
      user_id: user.id,
      request_id: req?.id ?? null,
      storage_path: path,
      status: 'pending',
    })

    track('kitchen_photograph_uploaded', { relatedId: req?.id, relatedType: 'request' })
    setUploading(false)
    loadData()
    e.target.value = ''
  }

  async function addIngredient() {
    if (!user || !newName.trim()) return
    setAdding(true)
    await supabase.from('ingredients').insert({
      user_id: user.id,
      name: newName.trim(),
      quantity: newQty.trim() || null,
      expiry_date: newExpiry || null,
      status: 'available',
      source: 'manual',
    })
    track('ingredient_manually_added')
    setNewName(''); setNewQty(''); setNewExpiry('')
    setShowAdd(false)
    setAdding(false)
    loadData()
  }

  async function markStatus(id: string, status: 'consumed' | 'discarded') {
    await supabase.from('ingredients').update({ status }).eq('id', id)
    track(status === 'consumed' ? 'ingredient_marked_consumed' : 'ingredient_marked_discarded', { relatedId: id })
    setIngredients(prev => prev.filter(i => i.id !== id))
  }

  const statusColor = { pending: 'bg-amber-100 text-amber-700', processing: 'bg-blue-100 text-blue-700', completed: 'bg-sage-100 text-sage-700' }

  return (
    <AppShell title="My Kitchen" headerRight={
      <button onClick={() => setShowAdd(s => !s)} className="w-9 h-9 bg-sage-600 rounded-2xl flex items-center justify-center">
        <Plus className="w-5 h-5 text-white" />
      </button>
    }>
      <div className="space-y-5">
        {/* Add ingredient form */}
        {showAdd && (
          <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-3">
            <h3 className="font-semibold text-sage-800">Add ingredient</h3>
            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Name (e.g. eggs)" required
              className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50" />
            <div className="flex gap-2">
              <input value={newQty} onChange={e => setNewQty(e.target.value)} placeholder="Quantity (e.g. 6)"
                className="flex-1 px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50" />
              <input type="date" value={newExpiry} onChange={e => setNewExpiry(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50" />
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2 rounded-2xl border border-cream-300 text-sage-600 text-sm font-medium">Cancel</button>
              <button onClick={addIngredient} disabled={adding || !newName.trim()} className="flex-1 py-2 rounded-2xl bg-sage-600 text-white text-sm font-semibold disabled:opacity-50">
                {adding ? 'Adding…' : 'Add'}
              </button>
            </div>
          </div>
        )}

        {/* Upload photo section */}
        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <h2 className="font-semibold text-sage-800 mb-3">Photograph your kitchen</h2>
          <p className="text-sage-500 text-sm mb-3">Take a photo of your fridge or pantry and our team will identify your ingredients.</p>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoUpload} />
          <button onClick={() => fileRef.current?.click()} disabled={uploading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-sage-600 text-white rounded-2xl font-semibold text-sm disabled:opacity-50">
            <Camera className="w-5 h-5" />
            {uploading ? 'Uploading…' : 'Upload photo'}
          </button>

          {photos.length > 0 && (
            <div className="mt-4 space-y-2">
              {photos.map(p => (
                <div key={p.id} className="flex items-center justify-between py-2 border-t border-cream-100">
                  <span className="text-sm text-sage-600">{new Date(p.created_at).toLocaleDateString()}</span>
                  <span className={`text-xs px-2 py-1 rounded-xl font-medium capitalize ${statusColor[p.status]}`}>{p.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ingredient list */}
        <div>
          <h2 className="font-semibold text-sage-800 mb-3">In your kitchen ({ingredients.length})</h2>
          {ingredients.length === 0 ? (
            <div className="bg-white rounded-3xl border border-cream-200 p-6 text-center">
              <Package className="w-10 h-10 text-sage-300 mx-auto mb-2" />
              <p className="text-sage-500 text-sm">Your kitchen is empty. Add ingredients manually or upload a photo.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {ingredients.map(ing => (
                <div key={ing.id} className="bg-white rounded-2xl border border-cream-200 px-4 py-3 flex items-center gap-3">
                  <div className="flex-1">
                    <p className="font-medium text-sage-800 text-sm">{ing.name}</p>
                    <div className="flex gap-2 text-xs text-sage-400 mt-0.5">
                      {ing.quantity && <span>{ing.quantity}</span>}
                      {ing.expiry_date && <span>Expires {ing.expiry_date}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => markStatus(ing.id, 'consumed')} title="Mark consumed"
                      className="p-2 text-sage-400 hover:text-sage-600 rounded-xl hover:bg-sage-50">
                      <CheckCircle className="w-5 h-5" />
                    </button>
                    <button onClick={() => markStatus(ing.id, 'discarded')} title="Mark discarded"
                      className="p-2 text-sage-400 hover:text-red-500 rounded-xl hover:bg-red-50">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  )
}
