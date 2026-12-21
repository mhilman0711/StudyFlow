import { classCalendarRange } from './classCalendar.js'
import { buildReminderEvent } from './taskReminders.js'

const GIS_SRC = 'https://accounts.google.com/gsi/client'
const SCOPE = 'https://www.googleapis.com/auth/calendar.events'

let tokenClient
let accessToken = ''
let tokenExpiresAt = 0
let connectionPromise
let scriptPromise

function loadScript() {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', resolve, { once: true })
      existing.addEventListener('error', reject, { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.defer = true
    script.onload = resolve
    script.onerror = () => {
      script.remove()
      reject(new Error('Sambungan Google tidak dapat dimuatkan.'))
    }
    document.head.appendChild(script)
  }).catch((error) => { scriptPromise = null; throw error })
  return scriptPromise
}

export function prepareGoogleCalendar() {
  return isGoogleConfigured() ? loadScript() : Promise.resolve()
}

export function hasGoogleCalendarAccess() {
  return Boolean(accessToken && Date.now() < tokenExpiresAt)
}

export function isGoogleConfigured() {
  const id = import.meta.env.VITE_GOOGLE_CLIENT_ID
  return Boolean(id && !id.startsWith('YOUR_'))
}

export function connectGoogleCalendar() {
  if (hasGoogleCalendarAccess()) return Promise.resolve()
  if (connectionPromise) return connectionPromise
  if (!isGoogleConfigured()) {
    return Promise.reject(new Error('Sambungan Google Calendar belum tersedia.'))
  }
  const requestToken = () => new Promise((resolve, reject) => {
    const fail = (error) => reject(new Error(error?.message || error?.type || 'Sambungan Google dibatalkan.'))
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      scope: SCOPE,
      callback: (response) => {
        if (response.error) return reject(new Error(response.error_description || response.error))
        if (!response.access_token || !window.google.accounts.oauth2.hasGrantedAllScopes(response, SCOPE)) {
          return reject(new Error('Kebenaran Google Calendar diperlukan untuk menyegerakkan tugasan.'))
        }
        accessToken = response.access_token
        tokenExpiresAt = Date.now() + Math.max(0, Number(response.expires_in || 3600) - 60) * 1000
        resolve(response)
      },
      error_callback: fail,
    })
    tokenClient.requestAccessToken({ prompt: accessToken ? '' : 'consent' })
  })
  // Preloading lets a Save click open Google's popup directly within the user gesture.
  connectionPromise = (window.google?.accounts?.oauth2 ? requestToken() : loadScript().then(requestToken))
    .finally(() => { connectionPromise = null })
  return connectionPromise
}

export function disconnectGoogleCalendar() {
  if (accessToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(accessToken)
  }
  accessToken = ''
  tokenExpiresAt = 0
}

function buildStudySessionEvent({ title, course, date, time, duration, taskId, suggestionId }) {
  if (!title || !date || !time || !duration) {
    throw new Error('Data sesi tidak lengkap untuk dihantar ke Google Calendar.')
  }
  const start = new Date(`${date}T${time}:00`)
  if (Number.isNaN(start.getTime())) throw new Error('Tarikh atau masa sesi tidak sah.')
  const end = new Date(start.getTime() + Number(duration) * 60_000)
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return {
    summary: `Study: ${title}`,
    description: `${course || 'Pembelajaran umum'} · Sesi belajar daripada Studyflow`,
    start: { dateTime: start.toISOString(), timeZone },
    end: { dateTime: end.toISOString(), timeZone },
    reminders: { useDefault: true },
    extendedProperties: {
      private: {
        studyflowTaskId: String(taskId || ''),
        studyflowSuggestionId: String(suggestionId || ''),
      },
    },
  }
}

function nextDate(date) {
  const value = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(value.getTime())) throw new Error('Tarikh akhir tugasan tidak sah.')
  value.setUTCDate(value.getUTCDate() + 1)
  return value.toISOString().slice(0, 10)
}

function buildTaskEvent(task) {
  if (!task?.title || !task?.deadline) {
    throw new Error('Lengkapkan nama dan tarikh akhir tugasan.')
  }
  const priority = { high: 'Tinggi', medium: 'Sederhana', low: 'Rendah' }[task.priority] || task.priority
  return {
    summary: `${task.status === 'completed' ? '✓ ' : ''}Deadline: ${task.title}`,
    description: [
      `Kursus: ${task.course || 'Pembelajaran umum'}`,
      `Keutamaan: ${priority || 'Tidak ditetapkan'}`,
      `Anggaran masa: ${task.estimatedHours || 0} jam`,
      'Tugasan daripada Studyflow',
    ].join('\n'),
    start: { date: task.deadline },
    end: { date: nextDate(task.deadline) },
    transparency: 'transparent',
    reminders: { useDefault: task.reminder === undefined && task.status === 'active' },
    extendedProperties: {
      private: {
        studyflowType: 'taskDeadline',
        studyflowTaskId: String(task.id || ''),
      },
    },
  }
}

async function calendarRequest(path, options = {}) {
  const { interactive = true, ...requestOptions } = options
  if (!hasGoogleCalendarAccess()) {
    if (!interactive) {
      const error = new Error('Sambungkan semula Google Calendar.')
      error.status = 401
      throw error
    }
    await connectGoogleCalendar()
  }
  const calendarId = import.meta.env.VITE_GOOGLE_CALENDAR_ID || 'primary'
  const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}${path}`, {
    ...requestOptions,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  if (response.status === 401 || response.status === 403) {
    accessToken = ''
    tokenExpiresAt = 0
    const error = new Error(response.status === 403
      ? 'Semak kebenaran akses Google Calendar.'
      : 'Sesi Google tamat. Sambungkan semula Google Calendar.')
    error.status = response.status
    throw error
  }
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}))
    const error = new Error(detail.error?.message || 'Acara gagal ditambah ke Google Calendar.')
    error.status = response.status
    throw error
  }
  if (response.status === 204) return null
  return response.json()
}

export function createCalendarEvent(session) {
  return calendarRequest('/events', {
    method: 'POST',
    body: JSON.stringify(buildStudySessionEvent(session)),
  })
}

export function updateCalendarEvent(eventId, session) {
  if (!eventId) return createCalendarEvent(session)
  return calendarRequest(`/events/${encodeURIComponent(eventId)}`, {
    method: 'PUT',
    body: JSON.stringify(buildStudySessionEvent(session)),
  })
}

export function createTaskCalendarEvent(task) {
  return calendarRequest('/events', {
    method: 'POST',
    body: JSON.stringify(buildTaskEvent(task)),
  })
}

export function updateTaskCalendarEvent(eventId, task) {
  if (!eventId) return createTaskCalendarEvent(task)
  return calendarRequest(`/events/${encodeURIComponent(eventId)}`, {
    method: 'PUT',
    body: JSON.stringify(buildTaskEvent(task)),
  })
}

async function taskEventId(task, userId) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${userId}:${task.id}`))
  return `sf${Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('')}`
}

async function upsertTaskDeadline(task, userId) {
  // A stable ID prevents duplicate events when a request is retried after a lost response.
  const stableId = await taskEventId(task, userId)
  const body = buildTaskEvent(task)
  const update = (id) => calendarRequest(`/events/${encodeURIComponent(id)}`, {
    interactive: false, method: 'PUT', body: JSON.stringify(body),
  })
  if (task.googleEventId) {
    try { return await update(task.googleEventId) }
    catch (error) { if (![404, 410].includes(error.status)) throw error }
  }
  try {
    return await calendarRequest('/events', {
      interactive: false, method: 'POST', body: JSON.stringify({ ...body, id: stableId }),
    })
  } catch (error) {
    if (error.status === 409) return update(stableId)
    throw error
  }
}

// Look up only this task's reminder series, including after a lost POST response.
// Its all-day deadline and study sessions have different private properties.
async function syncTaskReminder(task) {
  const reminder = buildReminderEvent(task)
  const query = new URLSearchParams({
    privateExtendedProperty: `studyflowReminderTaskId=${task.id}`, singleEvents: 'false', showDeleted: 'false',
  })
  const ids = new Set()
  if (task.reminderEventId) ids.add(task.reminderEventId)
  let page
  do {
    if (page?.nextPageToken) query.set('pageToken', page.nextPageToken)
    page = await calendarRequest('/events?' + query, { interactive: false, method: 'GET' })
    for (const event of page.items || []) {
      if (event.id && !event.recurringEventId && event.extendedProperties?.private?.studyflowReminderTaskId === String(task.id)) ids.add(event.id)
    }
  } while (page.nextPageToken)
  let savedId = null
  for (const id of ids) {
    const path = '/events/' + encodeURIComponent(id)
    try {
      if (reminder && !savedId) {
        const event = await calendarRequest(path, { interactive: false, method: 'PUT', body: JSON.stringify(reminder) })
        savedId = event.id
      } else {
        await calendarRequest(path, { interactive: false, method: 'DELETE' })
      }
    } catch (error) {
      if (![404, 410].includes(error.status)) throw error
    }
  }
  if (reminder && !savedId) {
    const event = await calendarRequest('/events', { interactive: false, method: 'POST', body: JSON.stringify(reminder) })
    savedId = event.id
  }
  return savedId
}

export async function syncTaskDeadline(task, userId) {
  const deadline = await upsertTaskDeadline(task, userId)
  if (task.reminder === undefined && !task.reminderEventId) return deadline
  return { ...deadline, reminderEventId: await syncTaskReminder(task) }
}

export async function deleteTaskCalendarEvents(task, userId, suggestions = []) {
  const ids = new Set([task.googleEventId, task.reminderEventId, await taskEventId(task, userId),
    ...suggestions.filter((item) => item.taskId === task.id).map((item) => item.googleEventId),
  ].filter(Boolean))
  // Find related sessions and previously created events even if local metadata was not saved.
  let pageToken
  do {
    const query = new URLSearchParams({
      privateExtendedProperty: `studyflowTaskId=${task.id}`, maxResults: '2500', showDeleted: 'false',
    })
    if (pageToken) query.set('pageToken', pageToken)
    const page = await calendarRequest(`/events?${query}`, { interactive: false, method: 'GET' })
    for (const event of page.items || []) if (event.id) ids.add(event.id)
    pageToken = page.nextPageToken
  } while (pageToken)
  for (const id of ids) {
    try {
      await calendarRequest(`/events/${encodeURIComponent(id)}`, { interactive: false, method: 'DELETE' })
    } catch (error) {
      // A retry can encounter events already deleted by an earlier partial attempt.
      if (![404, 410].includes(error.status)) throw error
    }
  }
}

export function buildClassEvent(lesson, now = new Date()) {
  const validTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || '')
  if (!lesson.title?.trim() || !Number.isInteger(Number(lesson.day)) || Number(lesson.day) < 0 || Number(lesson.day) > 6 || !validTime(lesson.start) || !validTime(lesson.end) || lesson.end <= lesson.start) {
    throw new Error('Semak nama, hari dan masa kelas.')
  }
  const timeZone = lesson.timeZone || 'Asia/Kuala_Lumpur'
  const range = classCalendarRange(lesson, now)
  const date = new Date(range.calendarStartDate)
  date.setUTCDate(date.getUTCDate() + (Number(lesson.day) - date.getUTCDay() + 7) % 7)
  const day = date.toISOString().slice(0, 10)
  // COUNT bounds weekly occurrences by civil dates, including classes after midnight,
  // without depending on the browser timezone or daylight-saving offsets.
  const count = Math.floor((new Date(range.calendarEndDate) - date) / (7 * 86400000)) + 1
  if (count < 1) throw new Error('Tempoh jadual kelas telah tamat.')
  return {
    summary: `${lesson.course ? lesson.course + ': ' : ''}${lesson.title}`,
    description: `Jadual kelas mingguan daripada Studyflow. Tempoh: ${range.calendarStartDate} hingga ${range.calendarEndDate} (maksimum 6 bulan).`,
    start: { dateTime: `${day}T${lesson.start}:00`, timeZone },
    end: { dateTime: `${day}T${lesson.end}:00`, timeZone },
    recurrence: [`RRULE:FREQ=WEEKLY;BYDAY=${['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][Number(lesson.day)]};COUNT=${count}`],
    extendedProperties: { private: { studyflowType: 'weeklyClass', studyflowClassId: String(lesson.id) } },
  }
}

export async function syncClassEvent(lesson, userId) {
  const stableId = await taskEventId({ id: `class:${lesson.id}` }, userId)
  const body = buildClassEvent(lesson)
  const update = (id) => calendarRequest(`/events/${encodeURIComponent(id)}`, { interactive: false, method: 'PUT', body: JSON.stringify(body) })
  if (lesson.googleEventId) {
    try { return await update(lesson.googleEventId) }
    catch (error) { if (![404, 410].includes(error.status)) throw error }
  }
  try { return await calendarRequest('/events', { interactive: false, method: 'POST', body: JSON.stringify({ ...body, id: stableId }) }) }
  catch (error) { if (error.status === 409) return update(stableId); throw error }
}

export async function deleteClassEvent(lesson, userId) {
  const ids = new Set([lesson.googleEventId, await taskEventId({ id: `class:${lesson.id}` }, userId)].filter(Boolean))
  for (const id of ids) {
    try { await calendarRequest(`/events/${encodeURIComponent(id)}`, { interactive: false, method: 'DELETE' }) }
    catch (error) { if (![404, 410].includes(error.status)) throw error }
  }
}
