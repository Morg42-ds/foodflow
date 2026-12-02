import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChefHat, ChevronRight } from 'lucide-react'
import AppShell from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { track } from '../../lib/analytics'

const TIMES = [
  { value: 'under15', label: 'Under 15 min', desc: 'Super quick' },
  { value: '15to30', label: '15–30 min', desc: 'Quick' },
  { value: '30to60', label: '30–60 min', desc: 'Standard' },
  { value: 'flexible', label: 'Flexible', desc: 'No rush' },
]
const ENERGY = [
  { value: 'exhausted', label: '😴 Exhausted', desc: 'As easy as possible' },
  { value: 'low', label: '😐 Low', desc: 'Something simple' },
  { value: 'normal', label: '🙂 Normal', desc: "I'm fine cooking" },
  { value: 'motivated', label: '💪 Motivated', desc: 'Ready to try something fun' },
]

export default function CookTonightPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [people, setPeople] = useState(profile?.household_size ?? 2)
  const [cookTime, setCookTime] = useState('30to60')
  const [energy, setEnergy] = useState('normal')
  const [buyMore, setBuyMore] = useState(false)
  const [cravings, setCravings] = useState('')
  const [comments, setComments] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit() {
    if (!user) return
    setSubmitting(true)

    const { data: req, error } = await supabase.from('requests').insert({
      user_id: user.id,
      request_type: 'meal_recommendation',
      status: 'pending',
      metadata: {
        people,
        cook_time: cookTime,
        energy_level: energy,
        willing_to_buy: buyMore,
        cravings: cravings.trim() || null,
        comments: comments.trim() || null,
      },
    }).select().single()

    if (error || !req) { alert('Something went wrong. Please try again.'); setSubmitting(false); return }

    track('meal_recommendation_requested', { relatedId: req.id, relatedType: 'request' })
    navigate('/meals/pending/' + req.id)
  }

  return (
    <AppShell title="Cook Tonight">
      <div className="space-y-5">
        <div className="bg-sage-600 rounded-3xl p-4 text-white">
          <ChefHat className="w-8 h-8 mb-2" />
          <h2 className="font-bold text-lg">What sounds good tonight?</h2>
          <p className="text-sage-200 text-sm mt-1">Tell us a little about your evening and we'll suggest something perfect.</p>
        </div>

        {/* People */}
        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <label className="block font-semibold text-sage-800 mb-3">How many people eating?</label>
          <div className="flex items-center gap-4 justify-center">
            <button onClick={() => setPeople(Math.max(1, people - 1))}
              className="w-10 h-10 rounded-full bg-cream-200 text-sage-800 text-xl font-bold flex items-center justify-center">−</button>
            <span className="text-3xl font-bold text-sage-800 w-12 text-center">{people}</span>
            <button onClick={() => setPeople(Math.min(20, people + 1))}
              className="w-10 h-10 rounded-full bg-cream-200 text-sage-800 text-xl font-bold flex items-center justify-center">+</button>
          </div>
        </div>

        {/* Cook time */}
        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <label className="block font-semibold text-sage-800 mb-3">Available cooking time</label>
          <div className="grid grid-cols-2 gap-2">
            {TIMES.map(t => (
              <button key={t.value} onClick={() => setCookTime(t.value)}
                className={`p-3 rounded-2xl border-2 text-left transition-all ${cookTime === t.value ? 'border-sage-500 bg-sage-50' : 'border-cream-200'}`}>
                <div className="font-medium text-sage-800 text-sm">{t.label}</div>
                <div className="text-xs text-sage-400">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Energy */}
        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <label className="block font-semibold text-sage-800 mb-3">How are you feeling?</label>
          <div className="space-y-2">
            {ENERGY.map(e => (
              <button key={e.value} onClick={() => setEnergy(e.value)}
                className={`w-full p-3 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${energy === e.value ? 'border-sage-500 bg-sage-50' : 'border-cream-200'}`}>
                <span className="text-lg">{e.label.split(' ')[0]}</span>
                <div>
                  <div className="font-medium text-sage-800 text-sm">{e.label.split(' ').slice(1).join(' ')}</div>
                  <div className="text-xs text-sage-400">{e.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Buy more */}
        <div className="bg-white rounded-3xl border border-cream-200 p-4 flex items-center gap-3">
          <button onClick={() => setBuyMore(b => !b)}
            className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${buyMore ? 'bg-sage-600 border-sage-600' : 'border-cream-300'}`}>
            {buyMore && <svg className="w-4 h-4 text-white" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/></svg>}
          </button>
          <label className="flex-1 text-sage-800 text-sm font-medium cursor-pointer" onClick={() => setBuyMore(b => !b)}>
            I'm willing to pick up a couple of missing ingredients
          </label>
        </div>

        {/* Optional fields */}
        <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-3">
          <label className="block font-semibold text-sage-800">Anything specific? (optional)</label>
          <input type="text" value={cravings} onChange={e => setCravings(e.target.value)}
            placeholder="e.g. pasta, something with chicken, comfort food…"
            className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50" />
          <textarea value={comments} onChange={e => setComments(e.target.value)}
            placeholder="Anything else we should know?"
            rows={2}
            className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50 resize-none" />
        </div>

        <button onClick={submit} disabled={submitting}
          className="w-full flex items-center justify-center gap-2 py-4 bg-sage-600 text-white rounded-3xl font-bold text-base disabled:opacity-60 active:scale-95 transition-transform">
          {submitting ? 'Submitting…' : (<>Get my recommendations <ChevronRight className="w-5 h-5" /></>)}
        </button>

        <p className="text-center text-xs text-sage-400 pb-2">
          A member of our team will prepare your recommendations. This usually takes a few minutes.
        </p>
      </div>
    </AppShell>
  )
}
