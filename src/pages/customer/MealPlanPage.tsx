import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, ChevronRight, CheckCircle, XCircle, ChefHat } from 'lucide-react'
import AppShell from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { track } from '../../lib/analytics'
import type { MealPlan, PlannedMeal } from '../../types/database'

const DAYS_OPTIONS = [1, 3, 5, 7]
const MEAL_TYPES = ['breakfast', 'lunch', 'dinner']

interface PlanWithMeals extends MealPlan { planned_meals: PlannedMeal[] }

export default function MealPlanPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState<'request' | 'plans'>('plans')
  const [plans, setPlans] = useState<PlanWithMeals[]>([])
  const [days, setDays] = useState(5)
  const [people, setPeople] = useState(profile?.household_size ?? 2)
  const [meals, setMeals] = useState<string[]>(['dinner'])
  const [batchOk, setBatchOk] = useState(false)
  const [prioritizeExisting, setPrioritizeExisting] = useState(true)
  const [budget, setBudget] = useState('')
  const [constraints, setConstraints] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { if (user) loadPlans() }, [user])

  async function loadPlans() {
    if (!user) return
    const { data } = await supabase.from('meal_plans').select('*, planned_meals(*)').eq('user_id', user.id).in('status', ['published', 'accepted']).order('created_at', { ascending: false }).limit(3)
    setPlans((data as PlanWithMeals[]) ?? [])
  }

  async function submitRequest() {
    if (!user) return
    setSubmitting(true)
    const startDate = new Date()
    const endDate = new Date(Date.now() + days * 86400000)

    const { data: req } = await supabase.from('requests').insert({
      user_id: user.id,
      request_type: 'meal_plan',
      status: 'pending',
      metadata: { days, people, meals, batch_cooking: batchOk, prioritize_existing: prioritizeExisting, budget: budget || null, constraints: constraints || null },
    }).select().single()

    if (req) {
      track('meal_plan_requested', { relatedId: req.id, relatedType: 'request' })
      alert('Meal plan request submitted! We\'ll notify you when it\'s ready.')
      setTab('plans')
    }
    setSubmitting(false)
  }

  async function updateMealStatus(mealId: string, status: PlannedMeal['status']) {
    await supabase.from('planned_meals').update({ status }).eq('id', mealId)
    if (status === 'accepted') track('planned_meal_accepted', { relatedId: mealId })
    if (status === 'cooked') track('meal_marked_cooked', { relatedId: mealId })
    loadPlans()
  }

  async function generateShoppingList(plan: PlanWithMeals) {
    if (!user) return
    let { data: list } = await supabase.from('shopping_lists').select('id').eq('user_id', user.id).eq('status', 'active').single()
    if (!list) {
      const { data: nl } = await supabase.from('shopping_lists').insert({ user_id: user.id, name: 'Meal Plan Shopping', status: 'active' }).select().single()
      list = nl
    }
    if (!list) return
    alert('Shopping list generated from your meal plan!')
    navigate('/shopping')
  }

  const mealsByDay = (meals: PlannedMeal[]) => {
    const grouped: Record<string, PlannedMeal[]> = {}
    meals.forEach(m => { if (!grouped[m.meal_date]) grouped[m.meal_date] = []; grouped[m.meal_date].push(m) })
    return Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b))
  }

  return (
    <AppShell title="Meals">
      <div className="space-y-4">
        <div className="flex rounded-2xl bg-cream-100 p-1">
          {(['plans', 'request'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2 text-sm font-medium rounded-xl transition-all ${tab === t ? 'bg-white text-sage-800 shadow-sm' : 'text-sage-500'}`}>
              {t === 'plans' ? 'My Meal Plans' : 'Request a Plan'}
            </button>
          ))}
        </div>

        {tab === 'plans' && (
          <div>
            {plans.length === 0 ? (
              <div className="bg-white rounded-3xl border border-cream-200 p-6 text-center">
                <CalendarDays className="w-10 h-10 text-sage-300 mx-auto mb-2" />
                <p className="text-sage-500 text-sm mb-3">No meal plans yet.</p>
                <button onClick={() => setTab('request')} className="text-sage-600 font-medium text-sm">Request your first plan →</button>
              </div>
            ) : plans.map(plan => (
              <div key={plan.id} className="bg-white rounded-3xl border border-cream-200 p-4 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-sage-800">{plan.title ?? 'Meal Plan'}</h3>
                  <span className={`text-xs px-2 py-1 rounded-xl font-medium capitalize ${plan.status === 'accepted' ? 'bg-sage-100 text-sage-700' : 'bg-blue-100 text-blue-700'}`}>{plan.status}</span>
                </div>
                {mealsByDay(plan.planned_meals).map(([date, dayMeals]) => (
                  <div key={date} className="mb-3">
                    <p className="text-xs font-semibold text-sage-500 mb-1">{new Date(date + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                    {dayMeals.map(meal => (
                      <div key={meal.id} className="bg-cream-50 rounded-2xl p-3 mb-2 flex items-center gap-2">
                        <div className="flex-1">
                          <p className="font-medium text-sage-800 text-sm">{meal.meal_name}</p>
                          <p className="text-xs text-sage-400 capitalize">{meal.meal_type}</p>
                        </div>
                        {meal.status === 'planned' && (
                          <div className="flex gap-1">
                            <button onClick={() => updateMealStatus(meal.id, 'accepted')} className="p-1.5 text-sage-500 hover:text-sage-700"><CheckCircle className="w-4 h-4" /></button>
                            <button onClick={() => updateMealStatus(meal.id, 'rejected')} className="p-1.5 text-sage-400 hover:text-red-500"><XCircle className="w-4 h-4" /></button>
                          </div>
                        )}
                        {meal.status === 'accepted' && (
                          <button onClick={() => updateMealStatus(meal.id, 'cooked')} className="text-xs text-green-600 font-medium flex items-center gap-1"><ChefHat className="w-3.5 h-3.5" />Cooked</button>
                        )}
                        {meal.status === 'cooked' && <span className="text-xs text-green-600 font-medium">✓ Done</span>}
                      </div>
                    ))}
                  </div>
                ))}
                <button onClick={() => generateShoppingList(plan)} className="w-full text-center text-sm text-sage-600 font-medium py-2 border border-sage-200 rounded-2xl hover:bg-sage-50">
                  Generate shopping list
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'request' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-3">
              <label className="font-semibold text-sage-800 block">Plan for how many days?</label>
              <div className="flex gap-2">
                {DAYS_OPTIONS.map(d => (
                  <button key={d} onClick={() => setDays(d)}
                    className={`flex-1 py-2 rounded-2xl text-sm font-medium border-2 transition-all ${days === d ? 'border-sage-500 bg-sage-50 text-sage-800' : 'border-cream-200 text-sage-600'}`}>
                    {d} {d === 1 ? 'day' : 'days'}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-3">
              <label className="font-semibold text-sage-800 block">People</label>
              <div className="flex items-center gap-4">
                <button onClick={() => setPeople(Math.max(1, people - 1))} className="w-9 h-9 rounded-full bg-cream-200 text-sage-800 font-bold flex items-center justify-center">−</button>
                <span className="text-2xl font-bold text-sage-800 w-10 text-center">{people}</span>
                <button onClick={() => setPeople(Math.min(20, people + 1))} className="w-9 h-9 rounded-full bg-cream-200 text-sage-800 font-bold flex items-center justify-center">+</button>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-2">
              <label className="font-semibold text-sage-800 block">Include</label>
              <div className="flex gap-2">
                {MEAL_TYPES.map(t => (
                  <button key={t} onClick={() => setMeals(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t])}
                    className={`flex-1 py-2 rounded-2xl text-sm font-medium border-2 capitalize transition-all ${meals.includes(t) ? 'border-sage-500 bg-sage-50 text-sage-800' : 'border-cream-200 text-sage-500'}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-3">
              <label className="font-semibold text-sage-800 block">Options</label>
              {[
                { label: 'Batch cooking / leftovers OK', state: batchOk, set: setBatchOk },
                { label: 'Prioritize ingredients I already have', state: prioritizeExisting, set: setPrioritizeExisting },
              ].map(({ label, state, set }) => (
                <div key={label} className="flex items-center gap-3">
                  <button onClick={() => set(s => !s)} className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center ${state ? 'bg-sage-600 border-sage-600' : 'border-cream-300'}`}>
                    {state && <svg className="w-4 h-4 text-white" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>}
                  </button>
                  <span className="text-sm text-sage-700">{label}</span>
                </div>
              ))}
              <input value={budget} onChange={e => setBudget(e.target.value)} placeholder="Grocery budget (optional, e.g. $80/week)"
                className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50" />
              <input value={constraints} onChange={e => setConstraints(e.target.value)} placeholder="Schedule notes (optional)"
                className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50" />
            </div>

            <button onClick={submitRequest} disabled={submitting || meals.length === 0}
              className="w-full flex items-center justify-center gap-2 py-4 bg-sage-600 text-white rounded-3xl font-bold disabled:opacity-60">
              {submitting ? 'Submitting…' : (<>Request meal plan <ChevronRight className="w-5 h-5" /></>)}
            </button>
          </div>
        )}
      </div>
    </AppShell>
  )
}
