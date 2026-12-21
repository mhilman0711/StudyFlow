import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

export function useAuth() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return undefined
    }

    let active = true
    let authChanged = false
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || authChanged) return
      if (error) console.error('Supabase auth session failed:', error)
      setSession(data?.session || null)
      setLoading(false)
    }).catch((error) => {
      if (!active || authChanged) return
      console.error('Supabase session recovery failed:', error.message)
      setSession(null)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      authChanged = true
      setSession(nextSession)
      setLoading(false)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  return { session, user: session?.user || null, loading }
}
