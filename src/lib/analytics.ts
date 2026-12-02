import { supabase } from './supabase'

let sessionId: string | null = null

function getSessionId(): string {
  if (!sessionId) {
    sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2)}`
  }
  return sessionId
}

export async function track(
  eventName: string,
  options?: {
    relatedId?: string
    relatedType?: string
    metadata?: Record<string, unknown>
  }
) {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    await supabase.from('analytics_events').insert({
      user_id: user?.id ?? null,
      anon_user_id: user?.id ?? getSessionId(),
      event_name: eventName,
      session_id: getSessionId(),
      related_id: options?.relatedId ?? null,
      related_type: options?.relatedType ?? null,
      metadata: options?.metadata ?? {},
    })
  } catch {
    // Analytics failures must never break the app
  }
}
