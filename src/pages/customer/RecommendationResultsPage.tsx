import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Clock, ChefHat, Plus, CheckCircle, XCircle, RefreshCw, Camera } from 'lucide-react'
import AppShell from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { track } from '../../lib/analytics'
import type { MealRecommendation, RecipeIngredient, Request } from '../../types/database'

interface RecWithIngredients extends MealRecommendation {
  recipe_ingredients: RecipeIngredient[]
}

export default function RecommendationResultsPage() {
  const { requestId } = useParams<{ requestId: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [request, setRequest] = useState<Request | null>(null)
  const [recs, setRecs] = useState<RecWithIngredients[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const fileRef = { current: null as HTMLInputElement | null }

  useEffect(() => {
    if (!requestId || !user) return
    track('meal_recommendation_viewed', { relatedId: requestId, relatedType: 'request' })
    loadData()
    const interval = setInterval(loadData, 15000)
    return () => clearInterval(interval)
  }, [requestId, user])

  async function loadData() {
    if (!requestId || !user) return
    const [{ data: req }, { data: recommendations }] = await Promise.all([
      supabase.from('requests').select('*').eq('id', requestId).eq('user_id', user.id).single(),
      supabase.from('meal_recommendations').select('*, recipe_ingredients(*)').eq('request_id', requestId).order('position'),
    ])
    setRequest(req)
    setRecs((recommendations as RecWithIngredients[]) ?? [])
    setLoading(false)
  }

  async function selectMeal(rec: RecWithIngredients) {
    await supabase.from('meal_recommendations').update({ status: 'selected' }).eq('id', rec.id)
    track('meal_selected', { relatedId: rec.id, relatedType: 'meal_recommendation' })
    setRecs(prev => prev.map(r => r.id === rec.id ? { ...r, status: 'selected' } : r))
  }

  async function rejectMeal(rec: RecWithIngredients) {
    await supabase.from('meal_recommendations').update({ status: 'rejected' }).eq('id', rec.id)
    track('meal_rejected', { relatedId: rec.id, relatedType: 'meal_recommendation' })
    setRecs(prev => prev.map(r => r.id === rec.id ? { ...r, status: 'rejected' } : r))
  }

  async function requestAlternative() {
    if (!user || !requestId) return
    await supabase.from('requests').update({ status: 'pending', metadata: { ...(request?.metadata as object), alternative_requested: true } }).eq('id', requestId)
    track('alternative_meal_requested', { relatedId: requestId, relatedType: 'request' })
    alert('Alternative requested! Our team will prepare new suggestions.')
  }

  async function markCooked(rec: RecWithIngredients) {
    await supabase.from('meal_recommendations').update({ status: 'cooked' }).eq('id', rec.id)
    track('meal_marked_cooked', { relatedId: rec.id, relatedType: 'meal_recommendation' })
    setRecs(prev => prev.map(r => r.id === rec.id ? { ...r, status: 'cooked' } : r))
    navigate('/feedback/meal/' + rec.id)
  }

  async function addMissingToList(ingredients: RecipeIngredient[]) {
    if (!user) return
    const missing = ingredients.filter(i => !i.is_available)
    if (missing.length === 0) return

    let { data: list } = await supabase.from('shopping_lists').select('id').eq('user_id', user.id).eq('status', 'active').single()
    if (!list) {
      const { data: newList } = await supabase.from('shopping_lists').insert({ user_id: user.id, name: 'My Shopping List', status: 'active' }).select().single()
      list = newList
    }
    if (!list) return

    await supabase.from('shopping_list_items').insert(
      missing.map(i => ({ shopping_list_id: list!.id, user_id: user.id, name: i.name, quantity: i.quantity, unit: i.unit, source: 'recipe' as const, source_ref_id: i.recommendation_id }))
    )
    alert(`${missing.length} ingredient${missing.length > 1 ? 's' : ''} added to your shopping list!`)
  }

  const diff = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const

  if (loading) return <AppShell title="Recommendations"><div className="text-center py-16 text-sage-400">Loading…</div></AppShell>

  if (request?.status === 'pending' || request?.status === 'processing') {
    return (
      <AppShell title="Recommendations">
        <div className="text-center py-16 space-y-4">
          <div className="w-16 h-16 bg-sage-100 rounded-3xl flex items-center justify-center mx-auto">
            <ChefHat className="w-8 h-8 text-sage-500 animate-pulse" />
          </div>
          <h2 className="font-bold text-sage-800 text-lg">Preparing your recommendations…</h2>
          <p className="text-sage-500 text-sm max-w-xs mx-auto">Our team is reviewing your request. We'll notify you as soon as your recommendations are ready.</p>
          <div className={`inline-block px-4 py-1.5 rounded-full text-sm font-medium capitalize ${
            request.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
          }`}>{request.status}</div>
        </div>
      </AppShell>
    )
  }

  const highlighted = recs.find(r => r.is_highlighted) ?? recs[0]
  const others = recs.filter(r => r.id !== highlighted?.id)

  return (
    <AppShell title="Your Recommendations">
      <div className="space-y-4">
        {highlighted && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-semibold text-sage-600 uppercase tracking-wide">Top pick</span>
            </div>
            <RecCard rec={highlighted} isHighlighted onSelect={selectMeal} onReject={rejectMeal} onCooked={markCooked}
              onAddToList={addMissingToList} expanded={expanded === highlighted.id} onToggle={() => setExpanded(e => e === highlighted.id ? null : highlighted.id)} />
          </div>
        )}

        {others.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-sage-500 uppercase tracking-wide mb-2">Other options</p>
            {others.map(r => (
              <RecCard key={r.id} rec={r} onSelect={selectMeal} onReject={rejectMeal} onCooked={markCooked}
                onAddToList={addMissingToList} expanded={expanded === r.id} onToggle={() => setExpanded(e => e === r.id ? null : r.id)} />
            ))}
          </div>
        )}

        <button onClick={requestAlternative}
          className="w-full flex items-center justify-center gap-2 py-3 border-2 border-sage-200 text-sage-700 rounded-2xl font-medium text-sm hover:bg-sage-50">
          <RefreshCw className="w-4 h-4" /> Request different suggestions
        </button>
      </div>
    </AppShell>
  )
}

function RecCard({ rec, isHighlighted, onSelect, onReject, onCooked, onAddToList, expanded, onToggle }: {
  rec: RecWithIngredients
  isHighlighted?: boolean
  onSelect: (r: RecWithIngredients) => void
  onReject: (r: RecWithIngredients) => void
  onCooked: (r: RecWithIngredients) => void
  onAddToList: (i: RecipeIngredient[]) => void
  expanded: boolean
  onToggle: () => void
}) {
  const totalTime = (rec.prep_time_min ?? 0) + (rec.cook_time_min ?? 0)
  const available = rec.recipe_ingredients.filter(i => i.is_available)
  const missing = rec.recipe_ingredients.filter(i => !i.is_available)
  const statusColors = { pending: '', selected: 'ring-2 ring-sage-500', rejected: 'opacity-50', cooked: 'ring-2 ring-green-400' }

  return (
    <div className={`bg-white rounded-3xl border border-cream-200 overflow-hidden mb-3 ${isHighlighted ? 'border-sage-300' : ''} ${statusColors[rec.status] ?? ''}`}>
      {rec.image_url && <img src={rec.image_url} alt={rec.meal_name} className="w-full h-40 object-cover" />}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-sage-900">{rec.meal_name}</h3>
            {rec.description && <p className="text-sage-600 text-sm mt-0.5">{rec.description}</p>}
          </div>
          {rec.status === 'cooked' && <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-xl font-medium shrink-0">Cooked ✓</span>}
          {rec.status === 'selected' && <span className="text-xs bg-sage-100 text-sage-700 px-2 py-1 rounded-xl font-medium shrink-0">Selected</span>}
        </div>

        <div className="flex gap-3 mt-3 text-xs text-sage-500">
          {totalTime > 0 && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{totalTime} min</span>}
          {rec.difficulty && <span className="capitalize">{rec.difficulty}</span>}
          {available.length > 0 && <span className="text-sage-600">{available.length} ingredients on hand</span>}
        </div>

        <button onClick={onToggle} className="mt-3 text-sm text-sage-600 font-medium flex items-center gap-1">
          {expanded ? 'Show less' : 'Show recipe & ingredients'}
          <svg className={`w-4 h-4 transition-transform ${expanded ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd"/></svg>
        </button>

        {expanded && (
          <div className="mt-3 space-y-3 border-t border-cream-100 pt-3">
            {rec.recipe_ingredients.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-sage-700 mb-1">Ingredients</p>
                <ul className="space-y-1">
                  {rec.recipe_ingredients.map(i => (
                    <li key={i.id} className={`text-sm flex items-center gap-2 ${i.is_available ? 'text-sage-700' : 'text-sage-400'}`}>
                      <span className={`w-2 h-2 rounded-full shrink-0 ${i.is_available ? 'bg-sage-500' : 'bg-cream-300'}`} />
                      {i.quantity && <span>{i.quantity} {i.unit}</span>} {i.name}
                      {!i.is_available && <span className="text-xs text-amber-500 ml-auto">missing</span>}
                    </li>
                  ))}
                </ul>
                {missing.length > 0 && (
                  <button onClick={() => onAddToList(rec.recipe_ingredients)}
                    className="mt-2 text-xs text-sage-600 font-medium flex items-center gap-1 hover:text-sage-800">
                    <Plus className="w-3.5 h-3.5" /> Add {missing.length} missing to shopping list
                  </button>
                )}
              </div>
            )}
            {rec.instructions && (
              <div>
                <p className="text-xs font-semibold text-sage-700 mb-1">Instructions</p>
                <p className="text-sm text-sage-600 leading-relaxed whitespace-pre-line">{rec.instructions}</p>
              </div>
            )}
          </div>
        )}

        {rec.status === 'pending' && (
          <div className="flex gap-2 mt-4">
            <button onClick={() => onReject(rec)} className="flex-1 flex items-center justify-center gap-1 py-2.5 border border-cream-300 rounded-2xl text-sage-600 text-sm font-medium hover:bg-cream-50">
              <XCircle className="w-4 h-4" /> Pass
            </button>
            <button onClick={() => onSelect(rec)} className="flex-2 flex-1 flex items-center justify-center gap-1 py-2.5 bg-sage-600 text-white rounded-2xl text-sm font-semibold hover:bg-sage-700">
              <CheckCircle className="w-4 h-4" /> I'll make this!
            </button>
          </div>
        )}

        {rec.status === 'selected' && (
          <button onClick={() => onCooked(rec)} className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 bg-green-600 text-white rounded-2xl text-sm font-semibold hover:bg-green-700">
            <ChefHat className="w-4 h-4" /> Mark as cooked
          </button>
        )}
      </div>
    </div>
  )
}
