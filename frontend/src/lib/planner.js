export const uid = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`
export const isoDate = (date = new Date()) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}
export const dateFrom = (value) => new Date(`${value}T12:00:00`)
export const daysUntil = (value) => Math.ceil((dateFrom(value) - dateFrom(isoDate())) / 86_400_000)
export const formatDate = (value, options = { day: 'numeric', month: 'short' }) => dateFrom(value).toLocaleDateString('ms-MY', options)

export function sortedTasks(tasks, mode = 'deadline') {
  const rank = { high: 3, medium: 2, low: 1 }
  return [...tasks].sort((a, b) => mode === 'priority'
    ? rank[b.priority] - rank[a.priority] || a.deadline.localeCompare(b.deadline)
    : a.deadline.localeCompare(b.deadline) || rank[b.priority] - rank[a.priority])
}

const timeMinutes = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || '')
  ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) : NaN
const timeText = (minutes) => String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
const classActiveOn = (lesson, date) => (!lesson.calendarStartDate || date >= lesson.calendarStartDate) && (!lesson.calendarEndDate || date <= lesson.calendarEndDate)

export function sessionClassConflicts(session, classes = []) {
  const day = dateFrom(session.date).getDay()
  const start = timeMinutes(session.time)
  const end = start + Number(session.duration)
  return classes.filter((lesson) => classActiveOn(lesson, session.date) && Number(lesson.day) === day && start < timeMinutes(lesson.end) && end > timeMinutes(lesson.start))
}

export function planStudySessions(tasks, availability, { now = new Date(), accepted = [], allowOverdue = false, classes = [] } = {}) {
  const active = tasks.filter((task) => task.status === 'active' && !task.taskCalendarDeleteRequested)
  const suggestions = []
  const issues = []
  const days = availability.days || []
  const start = timeMinutes(availability.start)
  const end = timeMinutes(availability.end)
  const length = Number(availability.length)
  const today = isoDate(now)
  const futureAccepted = accepted.filter((item) => {
    const finish = new Date(item.date + 'T' + item.time + ':00').getTime() + Number(item.duration) * 60000
    return Number.isFinite(finish) && finish > now.getTime()
  })
  const reserved = futureAccepted.map((item) => ({ date: item.date, start: timeMinutes(item.time), end: timeMinutes(item.time) + Number(item.duration) }))
  const covered = new Set(futureAccepted.map((item) => item.taskId))
  const configurationError = !days.length ? 'NO_DAYS' : !Number.isFinite(start) || !Number.isFinite(end) || end <= start
    ? 'INVALID_WINDOW' : !Number.isFinite(length) || length < 25 || end - start < 25 ? 'SHORT_WINDOW' : null

  for (const task of sortedTasks(active, 'priority')) {
    if (covered.has(task.id)) continue
    if (configurationError) { issues.push({ task, code: configurationError }); continue }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(task.deadline || '')) { issues.push({ task, code: 'INVALID_DEADLINE' }); continue }
    const overdue = task.deadline < today
    if (overdue && !allowOverdue) { issues.push({ task, code: 'OVERDUE' }); continue }
    if (suggestions.length >= 6) { issues.push({ task, code: 'LIMIT' }); continue }
    const estimated = Number(task.estimatedHours)
    const duration = Math.min(length, end - start, Math.max(25, Number.isFinite(estimated) ? Math.round(estimated * 30 / 15) * 15 : 25))
    let planned = false
    for (let offset = 0; offset < 14; offset += 1) {
      const date = new Date(now)
      date.setDate(date.getDate() + offset)
      const day = isoDate(date)
      if (!overdue && day > task.deadline) break
      if (!days.includes(date.getDay())) continue
      let minute = Math.max(start, offset === 0 ? Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 15) * 15 : start)
      const lessons = classes.filter((lesson) => classActiveOn(lesson, day) && Number(lesson.day) === date.getDay()).map((lesson) => ({ start: timeMinutes(lesson.start), end: timeMinutes(lesson.end) }))
        .filter((lesson) => Number.isFinite(lesson.start) && Number.isFinite(lesson.end) && lesson.end > lesson.start)
      const busy = [...reserved.filter((slot) => slot.date === day), ...lessons].sort((a, b) => a.start - b.start)
      for (const slot of busy) {
        if (minute + duration <= slot.start) break
        if (minute < slot.end && minute + duration > slot.start) minute = slot.end
      }
      if (minute + duration > end) continue
      suggestions.push({
        id: uid(), taskId: task.id, date: day, time: timeText(minute), duration, status: 'suggested',
        reason: overdue ? 'Jadual susulan — deadline asal telah lepas' : task.priority === 'high' ? 'Keutamaan tinggi'
          : Math.ceil((dateFrom(task.deadline) - dateFrom(today)) / 86400000) <= 3 ? 'Deadline hampir tiba' : 'Ruang dalam jadual',
      })
      reserved.push({ date: day, start: minute, end: minute + duration })
      planned = true
      break
    }
    if (!planned) issues.push({ task, code: 'NO_SLOT' })
  }
  return { suggestions, issues, activeCount: active.length }
}

export function generateSuggestions(tasks, availability, options) {
  return planStudySessions(tasks, availability, options).suggestions
}

export function rebuildSuggestions(tasks, availability, existing, options = {}) {
  const accepted = existing.filter((item) => item.status === 'accepted')
  return [...accepted, ...generateSuggestions(tasks, availability, { ...options, accepted })]
}
