import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Star } from 'lucide-react'
import AppShell from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { track } from '../../lib/analytics'

export default function FeedbackPage() {
  const { type, id } = useParams<{ type: string; id: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [helped, setHelped] = useState<boolean | null>(null)
  const [without, setWithout] = useState('')
  const [highlights, setHighlights] = useState('')
  const [timeSaved, setTimeSaved] = useState('')
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  async function submit() {
    if (!user) return
    setSubmitting(true)
    await supabase.from('feedback').insert({
      user_id: user.id,
      related_id: id ?? null,
      related_type: type as never ?? 'general',
      helped_decide: helped,
      without_foodflow: without.trim() || null,
      highlights: highlights.trim() || null,
      time_saved_min: timeSaved ? parseInt(timeSaved) : null,
      rating: rating || null,
    })
    track('feedback_submitted', { relatedId: id, relatedType: type })
    navigate('/')
  }

  return (
    <AppShell title="Quick Feedback">
      <div className="space-y-5">
        <div className="bg-sage-600 rounded-3xl p-4 text-white">
          <h2 className="font-bold text-lg">How did it go? 🌿</h2>
          <p className="text-sage-200 text-sm mt-1">Your feedback helps us improve FoodFlow. This is completely optional.</p>
        </div>

        <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-3">
          <p className="font-semibold text-sage-800">Did FoodFlow help you decide what to eat?</p>
          <div className="flex gap-2">
            {[{ val: true, label: 'Yes, definitely' }, { val: false, label: 'Not really' }].map(({ val, label }) => (
              <button key={label} onClick={() => setHelped(val)}
                className={`flex-1 py-2.5 rounded-2xl text-sm font-medium border-2 transition-all ${helped === val ? 'border-sage-500 bg-sage-50 text-sage-800' : 'border-cream-200 text-sage-600'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <label className="font-semibold text-sage-800 block mb-2">What would you have done without FoodFlow?</label>
          <input value={without} onChange={e => setWithout(e.target.value)} placeholder="e.g. ordered takeout, skipped dinner…"
            className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50" />
        </div>

        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <label className="font-semibold text-sage-800 block mb-2">Anything especially helpful or frustrating?</label>
          <textarea value={highlights} onChange={e => setHighlights(e.target.value)} rows={3} placeholder="Your honest thoughts…"
            className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50 resize-none" />
        </div>

        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <label className="font-semibold text-sage-800 block mb-2">Approximately how much time did FoodFlow save you?</label>
          <input type="number" value={timeSaved} onChange={e => setTimeSaved(e.target.value)} placeholder="Minutes (e.g. 20)"
            className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50" />
        </div>

        <div className="bg-white rounded-3xl border border-cream-200 p-4">
          <label className="font-semibold text-sage-800 block mb-3">Overall rating</label>
          <div className="flex gap-2 justify-center">
            {[1,2,3,4,5].map(s => (
              <button key={s} onMouseEnter={() => setHoverRating(s)} onMouseLeave={() => setHoverRating(0)} onClick={() => setRating(s)}
                className="transition-transform hover:scale-110">
                <Star className={`w-9 h-9 ${s <= (hoverRating || rating) ? 'fill-amber-400 text-amber-400' : 'text-cream-300'}`} />
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={() => navigate('/')} className="flex-1 py-3 border border-cream-300 rounded-2xl text-sage-600 font-medium text-sm">
            Skip
          </button>
          <button onClick={submit} disabled={submitting} className="flex-2 flex-1 py-3 bg-sage-600 text-white rounded-2xl font-semibold text-sm disabled:opacity-60">
            {submitting ? 'Submitting…' : 'Submit feedback'}
          </button>
        </div>
      </div>
    </AppShell>
  )
}
