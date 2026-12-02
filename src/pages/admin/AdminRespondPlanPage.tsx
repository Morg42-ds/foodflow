import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import AdminLayout from './AdminLayout'
import { supabase } from '../../lib/supabase'
import type { Request, Profile } from '../../types/database'
import { addDays, format } from 'date-fns'

interface MealRow { meal_date: string; meal_type: 'breakfast' | 'lunch' | 'dinner'; meal_name: string; description: string; prep_time_min: string; cook_time_min: string; instructions: string }

export default function AdminRespondPlanPage() {
  const { requestId } = useParams<{ requestId: string }>()
  const navigate = useNavigate()
  const [request, setRequest] = useState<(Request & { profiles: Profile }) | null>(null)
  const [title, setTitle] = useState('')
  const [meals, setMeals] = useState<MealRow[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!requestId) return
    supabase.from('requests').select('*').eq('id', requestId).single().then(async ({ data }) => {
      if (data) {
        const { data: prof } = await supabase.from('profiles').select('*').eq('id', (data as never as { user_id: string }).user_id).single()
        setRequest({ ...(data as object), profiles: prof } as never)
        const meta = (data as never as { metadata: Record<string, unknown> }).metadata ?? {}
        const days = Number(meta.days ?? 5)
        const mealTypes = (meta.meals as string[] ?? ['dinner'])
        const rows: MealRow[] = []
        for (let d = 0; d < days; d++) {
          const date = format(addDays(new Date(), d + 1), 'yyyy-MM-dd')
          mealTypes.forEach(t => rows.push({ meal_date: date, meal_type: t as never, meal_name: '', description: '', prep_time_min: '', cook_time_min: '', instructions: '' }))
        }
        setMeals(rows)
        setTitle(`${days}-Day Meal Plan`)
      }
    })
  }, [requestId])

  function update(idx: number, field: keyof MealRow, value: string) {
    setMeals(prev => prev.map((m, i) => i === idx ? { ...m, [field]: value } : m))
  }

  async function publish() {
    if (!request || !requestId) return
    setSaving(true)
    const validMeals = meals.filter(m => m.meal_name.trim())
    if (validMeals.length === 0) { setSaving(false); return }

    const dates = validMeals.map(m => m.meal_date)
    const startDate = dates.reduce((a, b) => a < b ? a : b)
    const endDate = dates.reduce((a, b) => a > b ? a : b)

    const { data: plan } = await supabase.from('meal_plans').insert({
      request_id: requestId,
      user_id: request.user_id,
      title: title.trim() || 'Your Meal Plan',
      start_date: startDate,
      end_date: endDate,
      status: 'published',
    }).select().single()

    if (plan) {
      await supabase.from('planned_meals').insert(
        validMeals.map(m => ({
          meal_plan_id: plan.id,
          user_id: request.user_id,
          meal_date: m.meal_date,
          meal_type: m.meal_type,
          meal_name: m.meal_name.trim(),
          description: m.description.trim() || null,
          prep_time_min: m.prep_time_min ? parseInt(m.prep_time_min) : null,
          cook_time_min: m.cook_time_min ? parseInt(m.cook_time_min) : null,
          instructions: m.instructions.trim() || null,
          status: 'planned' as const,
        }))
      )
    }

    await supabase.from('requests').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', requestId)
    await supabase.from('notifications').insert({
      user_id: request.user_id,
      title: 'Your meal plan is ready!',
      body: `Your ${validMeals.length}-meal plan is now available.`,
      type: 'success',
    })

    setSaving(false)
    navigate('/admin/requests')
  }

  const meta = request?.metadata as Record<string, unknown> ?? {}

  return (
    <AdminLayout title="Create Meal Plan">
      <div className="max-w-2xl space-y-5">
        {request && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-sm space-y-1">
            <p className="font-semibold text-blue-800">Plan for {(request as never as { profiles: Profile }).profiles?.first_name}</p>
            <p>Days: {String(meta.days)} · People: {String(meta.people)} · Meals: {String((meta.meals as string[])?.join(', '))}</p>
            {meta.budget ? <p>Budget: {String(meta.budget)}</p> : null}
            {meta.constraints ? <p>Notes: {String(meta.constraints)}</p> : null}
          </div>
        )}

        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <label className="text-xs font-medium text-sage-500 block mb-1">Plan title</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Your 5-Day Meal Plan"
            className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
        </div>

        {meals.map((meal, idx) => (
          <div key={idx} className="bg-white rounded-3xl border border-cream-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-sage-800 capitalize">{meal.meal_type}</p>
                <p className="text-xs text-sage-400">{new Date(meal.meal_date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
              </div>
              <button onClick={() => setMeals(prev => prev.filter((_, i) => i !== idx))} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
            </div>
            <input value={meal.meal_name} onChange={e => update(idx, 'meal_name', e.target.value)} placeholder="Meal name *"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
            <input value={meal.description} onChange={e => update(idx, 'description', e.target.value)} placeholder="Short description"
              className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
            <div className="flex gap-2">
              <input type="number" value={meal.prep_time_min} onChange={e => update(idx, 'prep_time_min', e.target.value)} placeholder="Prep (min)"
                className="flex-1 px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
              <input type="number" value={meal.cook_time_min} onChange={e => update(idx, 'cook_time_min', e.target.value)} placeholder="Cook (min)"
                className="flex-1 px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400" />
            </div>
            <textarea value={meal.instructions} onChange={e => update(idx, 'instructions', e.target.value)} placeholder="Instructions (optional)" rows={2}
              className="w-full px-3 py-2 rounded-xl border border-cream-300 text-sm focus:outline-none focus:ring-2 focus:ring-sage-400 resize-none" />
          </div>
        ))}

        <button onClick={() => setMeals(prev => [...prev, { meal_date: format(addDays(new Date(), prev.length + 1), 'yyyy-MM-dd'), meal_type: 'dinner', meal_name: '', description: '', prep_time_min: '', cook_time_min: '', instructions: '' }])}
          className="w-full py-3 border-2 border-dashed border-cream-300 rounded-2xl text-sage-500 text-sm font-medium hover:border-sage-300 flex items-center justify-center gap-1">
          <Plus className="w-4 h-4" /> Add meal
        </button>

        <button onClick={publish} disabled={saving || !meals.some(m => m.meal_name.trim())}
          className="w-full py-4 bg-sage-600 text-white rounded-3xl font-bold disabled:opacity-60 hover:bg-sage-700">
          {saving ? 'Publishing…' : 'Publish meal plan & notify customer'}
        </button>
      </div>
    </AdminLayout>
  )
}
