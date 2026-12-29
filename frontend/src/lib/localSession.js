// Use the SDK's existing auth key; do not maintain a second copy of auth tokens.
export function createBrowserStorage(getStorage = () => typeof window !== 'undefined' ? window.localStorage : null) {
  const fallback = new Map()
  return {
    getItem(key) {
      if (fallback.has(key)) return fallback.get(key)
      try { return getStorage()?.getItem(key) ?? null } catch { return null }
    },
    setItem(key, value) {
      try {
        const storage = getStorage()
        if (!storage) throw new Error('Storage unavailable')
        storage.setItem(key, String(value))
        fallback.delete(key)
        return true
      } catch { fallback.set(key, String(value)); return false }
    },
    removeItem(key) {
      fallback.set(key, null)
      try { getStorage()?.removeItem(key) } catch { /* Memory session is still cleared. */ }
    },
  }
}

export const sessionStorageAdapter = createBrowserStorage()

export function readCachedJson(key, fallback) {
  try {
    const value = sessionStorageAdapter.getItem(key)
    return value === null ? fallback : JSON.parse(value)
  } catch { return fallback }
}

export function writeCachedJson(key, value) {
  try { return sessionStorageAdapter.setItem(key, JSON.stringify(value)) }
  catch { return false }
}

const views = new Set(['dashboard', 'tasks', 'planner', 'sessions', 'reports'])
export function readCachedView(userId) {
  if (!userId) return 'dashboard'
  const view = readCachedJson(`studyflow-view:${userId}`, 'dashboard')
  return views.has(view) ? view : 'dashboard'
}
export function cacheView(userId, view) {
  if (userId && views.has(view)) return writeCachedJson(`studyflow-view:${userId}`, view)
  return false
}
