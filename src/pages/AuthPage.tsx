import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { track } from '../lib/analytics'
import { Leaf } from 'lucide-react'

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    if (mode === 'register') {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { first_name: firstName } }
      })
      if (error) {
        setError(error.message)
      } else {
        track('account_created')
        setMessage('Check your email to confirm your account, then sign in.')
        setMode('login')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError('Invalid email or password.')
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-cream-50 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-sage-600 mb-4">
            <Leaf className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-sage-900">FoodFlow</h1>
          <p className="text-sage-600 text-sm mt-1">Less thinking. More cooking.</p>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-cream-200 p-6">
          <div className="flex rounded-2xl bg-cream-100 p-1 mb-6">
            {(['login', 'register'] as const).map(m => (
              <button
                key={m}
                onClick={() => { setMode(m); setError(null); setMessage(null) }}
                className={`flex-1 py-2 text-sm font-medium rounded-xl transition-all ${
                  mode === m ? 'bg-white text-sage-800 shadow-sm' : 'text-sage-600'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          {message && (
            <div className="bg-sage-50 text-sage-800 rounded-2xl p-3 text-sm mb-4">{message}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-sage-700 mb-1">First name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 bg-cream-50 text-sage-900"
                  placeholder="Alex"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-sage-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 bg-cream-50 text-sage-900"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-sage-700 mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full px-4 py-3 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 bg-cream-50 text-sage-900"
                placeholder="••••••••"
              />
            </div>

            {error && <p className="text-red-600 text-sm">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-sage-600 text-white font-semibold rounded-2xl hover:bg-sage-700 transition-colors disabled:opacity-60"
            >
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {mode === 'register' && (
            <p className="text-xs text-sage-500 mt-4 text-center leading-relaxed">
              FoodFlow is an experimental, human-assisted service run by graduate students at Carleton University. Anonymized usage data may be used to evaluate the pilot.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
