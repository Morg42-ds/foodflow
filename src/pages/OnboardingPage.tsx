import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { track } from '../lib/analytics'
import { ChevronRight, ChevronLeft } from 'lucide-react'

const DIETARY = ['Vegetarian','Vegan','Gluten-free','Dairy-free','Halal','Kosher','Nut-free','Low-sodium']
const PREFERENCES = ['Spicy food','Mediterranean','Asian cuisine','Comfort food','Healthy/light','Quick meals','Batch cooking']
const EXPERIENCE = [
  { value: 'beginner', label: 'Beginner', desc: 'Basic recipes only' },
  { value: 'intermediate', label: 'Intermediate', desc: 'Comfortable in the kitchen' },
  { value: 'confident', label: 'Confident', desc: 'Enjoy trying new things' },
  { value: 'expert', label: 'Expert', desc: 'Advanced techniques' },
]
const COOK_TIME = [
  { value: 'under15', label: 'Under 15 min' },
  { value: '15to30', label: '15–30 min' },
  { value: '30to60', label: '30–60 min' },
  { value: 'flexible', label: 'Flexible' },
]

export default function OnboardingPage() {
  const { user, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [householdSize, setHouseholdSize] = useState(1)
  const [dietary, setDietary] = useState<string[]>([])
  const [allergies, setAllergies] = useState('')
  const [preferences, setPreferences] = useState<string[]>([])
  const [dislikes, setDislikes] = useState('')
  const [experience, setExperience] = useState('intermediate')
  const [cookTime, setCookTime] = useState('30to60')

  function toggle<T>(list: T[], item: T): T[] {
    return list.includes(item) ? list.filter(x => x !== item) : [...list, item]
  }

  const steps = [
    // Step 0: Household
    <div key="household" className="space-y-4">
      <h2 className="text-xl font-bold text-sage-900">Your household</h2>
      <p className="text-sage-600 text-sm">How many people are you usually cooking for?</p>
      <div className="flex items-center gap-4 justify-center py-4">
        <button onClick={() => setHouseholdSize(Math.max(1, householdSize - 1))}
          className="w-12 h-12 rounded-full bg-cream-200 text-sage-800 text-xl font-bold flex items-center justify-center hover:bg-cream-300">−</button>
        <span className="text-4xl font-bold text-sage-800 w-16 text-center">{householdSize}</span>
        <button onClick={() => setHouseholdSize(Math.min(10, householdSize + 1))}
          className="w-12 h-12 rounded-full bg-cream-200 text-sage-800 text-xl font-bold flex items-center justify-center hover:bg-cream-300">+</button>
      </div>
    </div>,

    // Step 1: Dietary restrictions
    <div key="dietary" className="space-y-4">
      <h2 className="text-xl font-bold text-sage-900">Dietary needs</h2>
      <p className="text-sage-600 text-sm">Select any that apply — we'll always highlight allergens for your safety.</p>
      <div className="grid grid-cols-2 gap-2">
        {DIETARY.map(d => (
          <button key={d} onClick={() => setDietary(toggle(dietary, d))}
            className={`py-2 px-3 rounded-2xl text-sm font-medium border-2 transition-all ${
              dietary.includes(d) ? 'border-sage-500 bg-sage-50 text-sage-800' : 'border-cream-200 text-sage-600'
            }`}>{d}</button>
        ))}
      </div>
      <div>
        <label className="block text-sm font-medium text-sage-700 mb-1">Other allergies or restrictions</label>
        <input type="text" value={allergies} onChange={e => setAllergies(e.target.value)}
          placeholder="e.g. shellfish, peanuts"
          className="w-full px-4 py-3 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 bg-cream-50 text-sage-900 text-sm" />
      </div>
    </div>,

    // Step 2: Preferences & dislikes
    <div key="prefs" className="space-y-4">
      <h2 className="text-xl font-bold text-sage-900">What do you enjoy?</h2>
      <div className="flex flex-wrap gap-2">
        {PREFERENCES.map(p => (
          <button key={p} onClick={() => setPreferences(toggle(preferences, p))}
            className={`py-2 px-3 rounded-2xl text-sm font-medium border-2 transition-all ${
              preferences.includes(p) ? 'border-sage-500 bg-sage-50 text-sage-800' : 'border-cream-200 text-sage-600'
            }`}>{p}</button>
        ))}
      </div>
      <div>
        <label className="block text-sm font-medium text-sage-700 mb-1">Foods you'd rather avoid</label>
        <input type="text" value={dislikes} onChange={e => setDislikes(e.target.value)}
          placeholder="e.g. Brussels sprouts, anchovies"
          className="w-full px-4 py-3 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 bg-cream-50 text-sage-900 text-sm" />
      </div>
    </div>,

    // Step 3: Experience & time
    <div key="experience" className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-sage-900">Your cooking style</h2>
        <div className="grid grid-cols-2 gap-2 mt-3">
          {EXPERIENCE.map(e => (
            <button key={e.value} onClick={() => setExperience(e.value)}
              className={`p-3 rounded-2xl border-2 text-left transition-all ${
                experience === e.value ? 'border-sage-500 bg-sage-50' : 'border-cream-200'
              }`}>
              <div className="font-medium text-sage-800 text-sm">{e.label}</div>
              <div className="text-xs text-sage-500">{e.desc}</div>
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="text-sm font-medium text-sage-700 mb-2">Typical time available to cook</p>
        <div className="grid grid-cols-2 gap-2">
          {COOK_TIME.map(t => (
            <button key={t.value} onClick={() => setCookTime(t.value)}
              className={`py-2 px-3 rounded-2xl text-sm font-medium border-2 transition-all ${
                cookTime === t.value ? 'border-sage-500 bg-sage-50 text-sage-800' : 'border-cream-200 text-sage-600'
              }`}>{t.label}</button>
          ))}
        </div>
      </div>
    </div>
  ]

  async function finish() {
    if (!user) return
    setLoading(true)
    setError(null)
    const allergyList = allergies.split(',').map(s => s.trim()).filter(Boolean)
    const dislikeList = dislikes.split(',').map(s => s.trim()).filter(Boolean)

    const { error: profileError } = await supabase.from('profiles').update({
      household_size: householdSize,
      cooking_experience: experience as never,
      typical_cook_time: cookTime as never,
      onboarding_completed: true,
      consent_given: true,
    }).eq('id', user.id)

    if (profileError) {
      setError('Could not save profile: ' + profileError.message)
      setLoading(false)
      return
    }

    await supabase.from('user_preferences').upsert({
      user_id: user.id,
      dietary_restrictions: dietary,
      allergies: allergyList,
      food_preferences: preferences,
      disliked_foods: dislikeList,
    }, { onConflict: 'user_id' })

    track('onboarding_completed')
    await refreshProfile()
    setLoading(false)
    navigate('/')
  }

  const isLast = step === steps.length - 1

  return (
    <div className="min-h-screen bg-cream-50 flex flex-col px-4 py-8">
      <div className="w-full max-w-sm mx-auto flex-1 flex flex-col">
        <div className="mb-6">
          <h1 className="text-lg font-bold text-sage-800 mb-1">Welcome to FoodFlow 🌿</h1>
          <div className="flex gap-1 mt-2">
            {steps.map((_, i) => (
              <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= step ? 'bg-sage-500' : 'bg-cream-200'}`} />
            ))}
          </div>
        </div>

        <div className="flex-1">{steps[step]}</div>

        {error && (
          <div className="mb-3 px-4 py-3 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-700">{error}</div>
        )}
        <div className="flex gap-3 mt-8">
          {step > 0 && (
            <button onClick={() => setStep(s => s - 1)}
              className="flex items-center gap-1 px-4 py-3 rounded-2xl border border-cream-300 text-sage-700 font-medium">
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
          )}
          <button
            onClick={isLast ? finish : () => setStep(s => s + 1)}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-1 py-3 bg-sage-600 text-white font-semibold rounded-2xl hover:bg-sage-700 transition-colors disabled:opacity-60"
          >
            {loading ? 'Saving…' : isLast ? 'Get started' : (<>Next <ChevronRight className="w-4 h-4" /></>)}
          </button>
        </div>

        {!isLast && (
          <button onClick={finish} className="text-center text-sm text-sage-500 mt-3 hover:text-sage-700">
            Skip for now
          </button>
        )}
      </div>
    </div>
  )
}
