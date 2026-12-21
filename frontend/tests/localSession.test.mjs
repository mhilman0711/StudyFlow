import test from 'node:test'
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'
import { cacheView, createBrowserStorage, readCachedJson, readCachedView, writeCachedJson } from '../src/lib/localSession.js'

function fakeLocalStorage() {
  const records = new Map()
  return { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value), removeItem: (key) => records.delete(key) }
}

test('a persisted session survives a new adapter instance as on page refresh', () => {
  const storage = fakeLocalStorage()
  createBrowserStorage(() => storage).setItem('auth', 'session-data')
  assert.equal(createBrowserStorage(() => storage).getItem('auth'), 'session-data')
})

test('logout removal prevents a previous session from being restored', () => {
  const storage = fakeLocalStorage()
  const adapter = createBrowserStorage(() => storage)
  adapter.setItem('auth', 'old-session')
  adapter.removeItem('auth')
  assert.equal(adapter.getItem('auth'), null)
  assert.equal(createBrowserStorage(() => storage).getItem('auth'), null)
})

test('blocked browser storage falls back to an in-memory session without crashing', () => {
  const adapter = createBrowserStorage(() => { throw new Error('Blocked') })
  assert.equal(adapter.setItem('auth', 'session'), false)
  assert.equal(adapter.getItem('auth'), 'session')
  adapter.removeItem('auth')
  assert.equal(adapter.getItem('auth'), null)
})

test('storage quota errors use the latest memory value rather than stale persisted data', () => {
  const storage = { getItem: () => 'old', setItem: () => { throw new Error('Quota') }, removeItem: () => { throw new Error('Blocked') } }
  const adapter = createBrowserStorage(() => storage)
  adapter.setItem('auth', 'new')
  assert.equal(adapter.getItem('auth'), 'new')
  adapter.removeItem('auth')
  assert.equal(adapter.getItem('auth'), null)
})

test('last-page cache is isolated by account and invalid values fall back to dashboard', (context) => {
  const previous = globalThis.window
  globalThis.window = { localStorage: fakeLocalStorage() }
  context.after(() => { if (previous === undefined) delete globalThis.window; else globalThis.window = previous })
  cacheView('user-a', 'planner')
  cacheView('user-b', 'tasks')
  assert.equal(readCachedView('user-a'), 'planner')
  assert.equal(readCachedView('user-b'), 'tasks')
  assert.equal(readCachedView('user-c'), 'dashboard')
  writeCachedJson('studyflow-view:invalid', 'unexpected-view')
  assert.equal(readCachedView('invalid'), 'dashboard')
  window.localStorage.setItem('broken-json', '{broken')
  assert.deepEqual(readCachedJson('broken-json', []), [])
})

test('Supabase restores its cached auth session and clears it on sign out', async () => {
  const local = fakeLocalStorage()
  const adapter = createBrowserStorage(() => local)
  const now = Math.floor(Date.now() / 1000)
  const body = { sub: 'user-test', exp: now + 3600, iat: now, aud: 'authenticated', role: 'authenticated' }
  const token = Buffer.from('{}').toString('base64url') + '.' + Buffer.from(JSON.stringify(body)).toString('base64url') + '.signature'
  adapter.setItem('studyflow-test-session', JSON.stringify({ access_token: token, refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, user: { id: 'user-test', email: 'test@example.test' } }))
  const client = createClient('https://example.supabase.co', 'test-anon-key', {
    auth: { storage: adapter, storageKey: 'studyflow-test-session', persistSession: true, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: async () => new Response(null, { status: 204 }) },
  })
  const restored = await client.auth.getSession()
  assert.equal(restored.error, null)
  assert.equal(restored.data.session.user.id, 'user-test')
  const { error } = await client.auth.signOut({ scope: 'local' })
  assert.equal(error, null)
  assert.equal(local.getItem('studyflow-test-session'), null)
  assert.equal((await client.auth.getSession()).data.session, null)
})
