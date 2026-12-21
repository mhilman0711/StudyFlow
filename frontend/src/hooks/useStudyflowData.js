import { useEffect, useRef, useState } from 'react'
import { ensureAuthenticatedSession, isSupabaseConfigured, supabase } from '../lib/supabase'
import { readCachedJson, writeCachedJson } from '../lib/localSession'

const STORAGE_KEY = 'studyflow-react-v2'
const DATA_VERSION = 2
const DEMO_TASKS = new Set([
  'PSY204::Sediakan rangka esei psikologi',
  'CSC210::Ulang kaji bab struktur data',
])

function loadLocal(fallback, userId) {
  return userId ? readCachedJson(`${STORAGE_KEY}:${userId}`, fallback) : fallback
}

function migrateData(value, fallback) {
  const source = value && typeof value === 'object' ? value : {}
  let tasks = Array.isArray(source.tasks) ? source.tasks : []
  let suggestions = Array.isArray(source.suggestions) ? source.suggestions : []

  if (!source.schemaVersion || source.schemaVersion < DATA_VERSION) {
    const demoIds = new Set(tasks
      .filter((task) => DEMO_TASKS.has(`${task.course}::${task.title}`))
      .map((task) => task.id))
    tasks = tasks.filter((task) => !demoIds.has(task.id))
    suggestions = suggestions.filter((item) => !demoIds.has(item.taskId))
  }

  return {
    ...fallback,
    ...source,
    schemaVersion: DATA_VERSION,
    profile: { ...fallback.profile, ...(source.profile || {}) },
    availability: { ...fallback.availability, ...(source.availability || {}) },
    tasks,
    classSchedule: Array.isArray(source.classSchedule) ? source.classSchedule : [],
    sessions: Array.isArray(source.sessions) ? source.sessions : [],
    suggestions,
  }
}

export function useStudyflowData(initialValue, userId, enabled = true) {
  const [data, setData] = useState(() => migrateData(loadLocal(initialValue, userId), initialValue))
  const [cloudStatus, setCloudStatus] = useState(isSupabaseConfigured ? 'connecting' : 'local')
  const [cloudError, setCloudError] = useState('')
  const [retryToken, setRetryToken] = useState(0)
  const remoteReady = useRef(false)
  const latestData = useRef(data)

  useEffect(() => {
    latestData.current = data
    if (userId) writeCachedJson(`${STORAGE_KEY}:${userId}`, data)
  }, [data, userId])

  useEffect(() => {
    if (!enabled || !userId || !isSupabaseConfigured) return
    let active = true

    async function hydrate() {
      try {
        setCloudStatus('connecting')
        setCloudError('')
        const session = await ensureAuthenticatedSession()
        if (!active) return
        const { data: row, error } = await supabase
          .from('studyflow_data')
          .select('payload')
          .eq('user_id', session.user.id)
          .maybeSingle()
        if (error) throw error
        if (row?.payload) {
          setData(migrateData(row.payload, initialValue))
        } else {
          const { error: insertError } = await supabase
            .from('studyflow_data')
            .upsert({ user_id: session.user.id, payload: latestData.current })
          if (insertError) throw insertError
        }
        remoteReady.current = true
        setCloudStatus('synced')
      } catch (error) {
        console.error('Supabase hydration failed:', error)
        setCloudError(error.message || 'Sambungan Supabase gagal.')
        setCloudStatus('error')
      }
    }

    hydrate()
    return () => { active = false }
  }, [enabled, retryToken, userId])

  useEffect(() => {
    if (!enabled || !userId || !remoteReady.current || !isSupabaseConfigured) return
    setCloudStatus('syncing')
    const timeout = window.setTimeout(async () => {
      try {
        const session = await ensureAuthenticatedSession()
        const { error } = await supabase
          .from('studyflow_data')
          .upsert({ user_id: session.user.id, payload: data, updated_at: new Date().toISOString() })
        if (error) throw error
        setCloudStatus('synced')
      } catch (error) {
        console.error('Supabase sync failed:', error)
        setCloudError(error.message || 'Data gagal disimpan ke Supabase.')
        setCloudStatus('error')
      }
    }, 700)
    return () => window.clearTimeout(timeout)
  }, [data, enabled, userId])

  const retryCloud = () => {
    remoteReady.current = false
    setRetryToken((value) => value + 1)
  }

  return [data, setData, cloudStatus, cloudError, retryCloud]
}
