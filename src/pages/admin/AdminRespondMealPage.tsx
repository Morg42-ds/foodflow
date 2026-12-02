import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import AdminLayout from './AdminLayout'
import { supabase } from '../../lib/supabase'
import type { Request, Profile, Ingredient } from '../../types/database'

interface RecForm {
  meal_name: string
  description: string
  prep_time_min: string
  cook_time_min: string
  difficulty: 'easy' | 'medium' | 'hard'
  instructions: string
  image_url: string
  is_highlighted: boolean
  ingredients: { name: string; quantity: string; unit: string; is_available: boolean }[]
}

function emptyRec(pos: number): RecForm {
  return { meal_name: '', description: '', prep_time_min: '', cook_time_min: '', difficulty: 'easy', instructions: '', image_url: '', is_highlighted: pos === 0, ingredients: [] }
}

export default function AdminRespondMealPage() {
  const { requestId } = useParams<{ requestId: string }>()
  const navigate = useNavigate()
  const [request, setRequest] = useState<(Request & { profiles: Profile }) | null>(null)
  const [inventory, setInventory] = useState<Ingredient[]>([])
  const [recs, setRecs] = useState<RecForm[]>([emptyRec(0)])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!requestId) return
    supabase.from('requests').select('*').eq('id', requestId).single().then(async ({ data }) => {
      if (data) {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', (data as never as { user_id: string }).user_id).single()
        setRequest({ ...(data as object), profiles: prof } as never)
        supabase.from('ingredients').select('*').eq('user_id', (data as never as { user_id: string }).user_id).eq('status', 'available').then(({ data: ings }) => setInventory(ings ?? []))
      }
    })
  }, [requestId])

  async function publish() {
    if (!request || !requestId) return
    setSaving(true)
    for (let i = 0; i < recs.length; i++) {
      const r = recs[i]
      if (!r.meal_name.trim()) continue
      const { data: rec } = await supabase.from('meal_recommendations').insert({
        request_id: requestId,
        user_id: request.user_id,
        meal_name: r.meal_name,
        description: r.description || null,
        prep_time_min: r.prep_time_min ? parseInt(r.prep_time_min) : null,
        cook_time_min: r.cook_time_min ? parseInt(r.cook_time_min) : null,
        difficulty: r.difficulty,
        instructions: r.instructions || null,
        image_url: r.image_url || null,
        is_highlighted: r.is_highlighted,
        status: 'pending',
        position: i + 1,
      }).select().single()

      if (rec && r.ingredients.length > 0) {
        await supabase.from('recipe_ingredients').insert(
          r.ingredients.map(ing => ({ recommendation_id: rec.id, name: ing.name, quantity: ing.quantity || null, unit: ing.unit || null, is_available: ing.is_available }))
        )
      }
    }

    await supabase.from('requests').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', requestId)

    // Notify user
    await supabase.from('notifications').insert({
      user_id: request.user_id,
      title: 'Your meal recommendations are ready!',
      body: 'Tap to see what\'s cooking tonight.',
      type: 'success',
      related_id: requestId,
      related_type: 'meal_recommendation',
    })

    setSaving(false)
    navigate('/admin/requests')
  }

  function updateRec(idx: number, field: keyof RecForm, value: never) {
    setRecs(prev => prev.map((r, i) => i === idx ? { ...r, [field]: value } : r))
  }

  function addIngToRec(recIdx: number) {
    setRecs(prev => prev.map((r, i) => i === recIdx ? { ...r, ingredients: [...r.ingredients, { name: '', quantity: '', unit: '', is_available: false }] } : r))
  }

  function updateIng(recIdx: number, ingIdx: number, field: string, value: string | boolean) {
    setRecs(prev => prev.map((r, i) => i === recIdx ? {
      ...r,
      ingredients: r.ingredients.map((ing, j) => j === ingIdx ? { ...ing, [field]: value } : ing)
    } : r))
  }

  function autoCheckAvailability(recIdx: number, ingIdx: number, name: string) {
    const avail = inventory.some(i => i.name.toLowerCase().includes(name.toLowerCase()))
    updateIng(recIdx, ingIdx, 'is_available', avail)
  }

  const meta = request?.metadata as Record<string, unknown> ?? {}

  return (
    <AdminLayout title="Add Meal Recommendations">
      <div className="max-w-2xl space-y-5">
        {request && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-sm space-y-1">
            <p className="font-semibold text-blue-800">Request from {(request as never as { profiles: Profile }).profiles?.first_name}</p>
            <p>People: {String(meta.people ?? '—')} · Time: {String(meta.cook_time ?? '—')} · Energy: {String(meta.energy_level ?? '—')}</p>
            {String(meta.cravings ?? '') && <p>Cravings: {String(meta.cravings)}</p>}
            {String(meta.comments ?? '') && <p>Comments: {String(meta.comments)}</p>}
            <p>Willing to buy: {meta.willing_to_buy ? 'Yes' : 'No'}</p>
            {inventory.length > 0 && (
              <p className="text-xs mt-1">Inventory ({inventory.length}): {inventory.slice(0, 8).map(i => i.name).join(', ')}{inventory.length > 8 ? '…' : ''}</p>
            )}
          </div>
        )}

        {recs.map((rec, idx) => (
          <div key={idx} className="bg-white rounded-3xl border border-cream-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sage-800">Recommendation {idx + 1}</h3>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-sm text-sage-600 cursor-pointer">
                  <input type="checkbox" checked={rec.is_highlighted} onChange={e => updateRec(idx, 'is_highlighted', e.target.checked as never)} />
                  Top pick
                </label>
                {recs.length > 1 && (
                  <button onClick={() => setRecs(prev => prev.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-xs font-medium text-sage-500 block mb-1">Meal name *</label>
                <input value={rec.meal_name} onChange={e => updateRec(idx, 'meal_name', e.target.value as never)} placeholder="e.g. Lemon Herb Pasta"
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium text-sage-500 block mb-1">Description</label>
                <input value={rec.description} onChange={e => updateRec(idx, 'description', e.target.value as never)} placeholder="Short, appetizing description"
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
              </div>
              <div>
                <label className="text-xs font-medium text-sage-500 block mb-1">Prep time (min)</label>
                <input type="number" value={rec.prep_time_min} onChange={e => updateRec(idx, 'prep_time_min', e.target.value as never)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
              </div>
              <div>
                <label className="text-xs font-medium text-sage-500 block mb-1">Cook time (min)</label>
                <input type="number" value={rec.cook_time_min} onChange={e => updateRec(idx, 'cook_time_min', e.target.value as never)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
              </div>
              <div>
                <label className="text-xs font-medium text-sage-500 block mb-1">Difficulty</label>
                <select value={rec.difficulty} onChange={e => updateRec(idx, 'difficulty', e.target.value as never)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400 bg-white">
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-sage-500 block mb-1">Image URL (optional)</label>
                <input value={rec.image_url} onChange={e => updateRec(idx, 'image_url', e.target.value as never)} placeholder="https://…"
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium text-sage-500 block mb-1">Instructions</label>
                <textarea value={rec.instructions} onChange={e => updateRec(idx, 'instructions', e.target.value as never)} rows={4} placeholder="Step-by-step cooking instructions…"
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400 resize-none" />
              </div>
            </div>

            {/* Ingredients */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-sage-500">Ingredients</label>
                <button onClick={() => addIngToRec(idx)} className="text-xs text-sage-600 font-medium flex items-center gap-1 hover:text-sage-800"><Plus className="w-3.5 h-3.5" />Add</button>
              </div>
              {rec.ingredients.map((ing, ingIdx) => (
                <div key={ingIdx} className="flex gap-2 mb-2">
                  <input value={ing.name} onChange={e => { updateIng(idx, ingIdx, 'name', e.target.value); autoCheckAvailability(idx, ingIdx, e.target.value) }}
                    placeholder="Ingredient" className="flex-2 flex-1 px-2 py-1.5 rounded-lg border border-cream-300 text-xs focus:outline-none focus:ring-1 focus:ring-sage-400" />
                  <input value={ing.quantity} onChange={e => updateIng(idx, ingIdx, 'quantity', e.target.value)}
                    placeholder="Qty" className="w-16 px-2 py-1.5 rounded-lg border border-cream-300 text-xs focus:outline-none focus:ring-1 focus:ring-sage-400" />
                  <input value={ing.unit} onChange={e => updateIng(idx, ingIdx, 'unit', e.target.value)}
                    placeholder="Unit" className="w-14 px-2 py-1.5 rounded-lg border border-cream-300 text-xs focus:outline-none focus:ring-1 focus:ring-sage-400" />
                  <label className="flex items-center gap-1 text-xs text-sage-600">
                    <input type="checkbox" checked={ing.is_available} onChange={e => updateIng(idx, ingIdx, 'is_available', e.target.checked)} />
                    Have
                  </label>
                  <button onClick={() => setRecs(prev => prev.map((r, i) => i === idx ? { ...r, ingredients: r.ingredients.filter((_, j) => j !== ingIdx) } : r))}
                    className="text-red-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </div>
        ))}

        {recs.length < 3 && (
          <button onClick={() => setRecs(prev => [...prev, emptyRec(prev.length)])}
            className="w-full py-3 border-2 border-dashed border-cream-300 rounded-2xl text-sage-500 text-sm font-medium hover:border-sage-300 hover:text-sage-700">
            + Add another recommendation (up to 3)
          </button>
        )}

        <button onClick={publish} disabled={saving || !recs.some(r => r.meal_name.trim())}
          className="w-full py-4 bg-sage-600 text-white rounded-3xl font-bold disabled:opacity-60 hover:bg-sage-700">
          {saving ? 'Publishing…' : 'Publish recommendations & notify customer'}
        </button>
      </div>
    </AdminLayout>
  )
}
