import { useEffect, useState } from 'react'
import { LogOut, User, Settings, Trash2 } from 'lucide-react'
import AppShell from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import type { UserPreferences } from '../../types/database'

const DIETARY = ['Vegetarian','Vegan','Gluten-free','Dairy-free','Halal','Kosher','Nut-free','Low-sodium']
const EXPERIENCE = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'confident', label: 'Confident' },
  { value: 'expert', label: 'Expert' },
]
const COOK_TIME = [
  { value: 'under15', label: 'Under 15 min' },
  { value: '15to30', label: '15–30 min' },
  { value: '30to60', label: '30–60 min' },
  { value: 'flexible', label: 'Flexible' },
]

export default function ProfilePage() {
  const { user, profile, signOut, refreshProfile } = useAuth()
  const [prefs, setPrefs] = useState<UserPreferences | null>(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [firstName, setFirstName] = useState(profile?.first_name ?? '')
  const [householdSize, setHouseholdSize] = useState(profile?.household_size ?? 1)
  const [experience, setExperience] = useState<string>(profile?.cooking_experience ?? 'intermediate')
  const [cookTime, setCookTime] = useState<string>(profile?.typical_cook_time ?? 'flexible')
  const [dietary, setDietary] = useState<string[]>([])
  const [pilotCommitted, setPilotCommitted] = useState(false)

  useEffect(() => {
    if (!user) return
    supabase.from('user_preferences').select('*').eq('user_id', user.id).single().then(({ data }) => {
      setPrefs(data)
      setDietary(data?.dietary_restrictions ?? [])
    })
    supabase.from('pilot_commitments').select('id').eq('user_id', user.id).single().then(({ data }) => setPilotCommitted(!!data))
  }, [user])

  useEffect(() => {
    setFirstName(profile?.first_name ?? '')
    setHouseholdSize(profile?.household_size ?? 1)
    setExperience(profile?.cooking_experience ?? 'intermediate')
    setCookTime(profile?.typical_cook_time ?? 'flexible')
  }, [profile])

  async function saveProfile() {
    if (!user) return
    setSaving(true)
    await supabase.from('profiles').update({ first_name: firstName, household_size: householdSize, cooking_experience: experience as never, typical_cook_time: cookTime as never }).eq('id', user.id)
    await supabase.from('user_preferences').update({ dietary_restrictions: dietary }).eq('user_id', user.id)
    await refreshProfile()
    setSaving(false)
    setEditing(false)
  }

  async function commitToPilot() {
    if (!user || pilotCommitted) return
    await supabase.from('pilot_commitments').upsert({ user_id: user.id }, { onConflict: 'user_id' })
    setPilotCommitted(true)
    alert('Thank you for committing to the FoodFlow 7-day pilot! 🌿')
  }

  async function requestDeletion() {
    if (!confirm('Request deletion of your account and all data? Our team will process this within 7 days.')) return
    if (!user) return
    await supabase.from('requests').insert({
      user_id: user.id,
      request_type: 'meal_recommendation',
      status: 'pending',
      metadata: { special: 'data_deletion_request' },
    })
    alert('Deletion request submitted. We\'ll process it within 7 days.')
  }

  function toggle<T>(list: T[], item: T): T[] {
    return list.includes(item) ? list.filter(x => x !== item) : [...list, item]
  }

  return (
    <AppShell title="Profile" headerRight={
      <button onClick={() => setEditing(e => !e)} className="text-sm font-medium text-sage-600">
        {editing ? 'Cancel' : <Settings className="w-5 h-5" />}
      </button>
    }>
      <div className="space-y-5">
        {/* Avatar / name */}
        <div className="bg-white rounded-3xl border border-cream-200 p-4 flex items-center gap-4">
          <div className="w-14 h-14 bg-sage-100 rounded-3xl flex items-center justify-center">
            <User className="w-7 h-7 text-sage-600" />
          </div>
          <div>
            <p className="font-bold text-sage-900">{profile?.first_name ?? 'FoodFlow User'}</p>
            <p className="text-sage-500 text-sm">{user?.email}</p>
            <p className="text-xs text-sage-400 mt-0.5">Experimental beta participant</p>
          </div>
        </div>

        {editing ? (
          <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-4">
            <div>
              <label className="text-sm font-medium text-sage-700 block mb-1">First name</label>
              <input value={firstName} onChange={e => setFirstName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50" />
            </div>
            <div>
              <label className="text-sm font-medium text-sage-700 block mb-1">Household size</label>
              <div className="flex items-center gap-4">
                <button onClick={() => setHouseholdSize(Math.max(1, householdSize - 1))} className="w-9 h-9 rounded-full bg-cream-200 font-bold flex items-center justify-center">−</button>
                <span className="text-xl font-bold text-sage-800 w-8 text-center">{householdSize}</span>
                <button onClick={() => setHouseholdSize(Math.min(10, householdSize + 1))} className="w-9 h-9 rounded-full bg-cream-200 font-bold flex items-center justify-center">+</button>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-sage-700 block mb-2">Cooking experience</label>
              <div className="grid grid-cols-2 gap-2">
                {EXPERIENCE.map(e => (
                  <button key={e.value} onClick={() => setExperience(e.value)}
                    className={`py-2 px-3 rounded-2xl text-sm font-medium border-2 transition-all ${experience === e.value ? 'border-sage-500 bg-sage-50' : 'border-cream-200 text-sage-600'}`}>
                    {e.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-sage-700 block mb-2">Typical cook time</label>
              <div className="grid grid-cols-2 gap-2">
                {COOK_TIME.map(t => (
                  <button key={t.value} onClick={() => setCookTime(t.value)}
                    className={`py-2 px-3 rounded-2xl text-sm font-medium border-2 transition-all ${cookTime === t.value ? 'border-sage-500 bg-sage-50' : 'border-cream-200 text-sage-600'}`}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-sage-700 block mb-2">Dietary restrictions</label>
              <div className="flex flex-wrap gap-2">
                {DIETARY.map(d => (
                  <button key={d} onClick={() => setDietary(toggle(dietary, d))}
                    className={`px-3 py-1.5 rounded-2xl text-sm font-medium border-2 transition-all ${dietary.includes(d) ? 'border-sage-500 bg-sage-50 text-sage-800' : 'border-cream-200 text-sage-600'}`}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={saveProfile} disabled={saving} className="w-full py-3 bg-sage-600 text-white font-semibold rounded-2xl disabled:opacity-60">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-3">
            <Row label="Household" value={`${profile?.household_size ?? 1} ${(profile?.household_size ?? 1) === 1 ? 'person' : 'people'}`} />
            <Row label="Experience" value={profile?.cooking_experience ?? '—'} />
            <Row label="Cook time" value={COOK_TIME.find(t => t.value === profile?.typical_cook_time)?.label ?? '—'} />
            {prefs?.dietary_restrictions && prefs.dietary_restrictions.length > 0 && (
              <Row label="Dietary" value={prefs.dietary_restrictions.join(', ')} />
            )}
            {prefs?.allergies && prefs.allergies.length > 0 && (
              <Row label="Allergies" value={prefs.allergies.join(', ')} />
            )}
          </div>
        )}

        {/* Pilot commitment */}
        {!pilotCommitted ? (
          <div className="bg-sage-50 border border-sage-200 rounded-3xl p-4">
            <h3 className="font-semibold text-sage-800 mb-1">Join the 7-day pilot</h3>
            <p className="text-sage-600 text-sm mb-3">Commit to using FoodFlow for one week and help us validate the experience.</p>
            <button onClick={commitToPilot} className="w-full py-2.5 bg-sage-600 text-white font-semibold rounded-2xl text-sm">
              I'm in! 🌿
            </button>
          </div>
        ) : (
          <div className="bg-green-50 border border-green-200 rounded-3xl p-4 text-center">
            <p className="text-green-800 font-semibold">✓ Pilot participant</p>
            <p className="text-green-600 text-sm mt-0.5">Thank you for joining the FoodFlow pilot!</p>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-2">
          <button onClick={() => signOut()} className="w-full flex items-center gap-3 py-3 px-4 bg-white rounded-2xl border border-cream-200 text-sage-700 font-medium text-sm hover:bg-cream-50">
            <LogOut className="w-5 h-5" /> Sign out
          </button>
          <button onClick={requestDeletion} className="w-full flex items-center gap-3 py-3 px-4 bg-white rounded-2xl border border-cream-200 text-red-500 font-medium text-sm hover:bg-red-50">
            <Trash2 className="w-5 h-5" /> Request data deletion
          </button>
        </div>

        <p className="text-xs text-sage-400 text-center pb-2">
          FoodFlow is an experimental beta run by graduate students at Carleton University. Only information necessary for the pilot is collected.
        </p>
      </div>
    </AppShell>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-1">
      <span className="text-sm text-sage-500">{label}</span>
      <span className="text-sm font-medium text-sage-800 capitalize">{value}</span>
    </div>
  )
}
