// The planner and Calendar share Malaysia civil dates, independent of the device zone.
const malaysia = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
export function reminderClock(now = new Date()) {
  const parts = Object.fromEntries(malaysia.formatToParts(now).map(({ type, value }) => [type, value]))
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value
const addDays = (date, count) => new Date(Date.parse(date) + 86400000 * count).toISOString().slice(0, 10)
const weekdayCodes = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

export function firstReminderDate(reminder, deadline, from = '') {
  if (!reminder || !isDate(reminder.startDate) || !isDate(deadline)) return null
  const start = from > reminder.startDate ? from : reminder.startDate
  if (start > deadline) return null
  if (reminder.frequency === 'daily') return start
  if (reminder.frequency === 'dates') {
    return reminder.dates?.filter((date) => date >= start && date <= deadline).sort()[0] || null
  }
  if (reminder.frequency === 'weekdays') {
    const firstDay = new Date(start).getUTCDay()
    for (let offset = 0; offset < 7; offset++) {
      if (!reminder.days?.includes((firstDay + offset) % 7)) continue
      const date = addDays(start, offset)
      return date <= deadline ? date : null
    }
  }
  return null
}

export function reminderError(reminder, deadline) {
  if (!reminder) return ''
  if (!isDate(reminder.startDate) || !isDate(deadline) || reminder.startDate > deadline)
    return 'Tarikh mula peringatan mesti pada atau sebelum tarikh akhir tugasan.'
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time)) return 'Pilih masa peringatan.'
  if (reminder.frequency === 'weekdays' && !reminder.days?.length) return 'Pilih sekurang-kurangnya satu hari.'
  if (reminder.frequency === 'dates') {
    if (!reminder.dates?.length) return 'Pilih sekurang-kurangnya satu tarikh.'
    if (reminder.dates.some((date) => !isDate(date) || date < reminder.startDate || date > deadline))
      return 'Pastikan semua tarikh pilihan berada dalam tempoh peringatan.'
  }
  return firstReminderDate(reminder, deadline) ? '' : 'Hari yang dipilih tiada dalam tempoh ini. Pilih hari lain.'
}

export function nextReminderDate(reminder, deadline, now = new Date()) {
  const { date, time } = reminderClock(now)
  return firstReminderDate(reminder, deadline, time > reminder.time ? addDays(date, 1) : date)
}

export function dueReminders(tasks, previous, now = new Date()) {
  const { date, time } = reminderClock(now)
  return tasks.filter(({ reminder, status, taskCalendarDeleteRequested, deadline }) =>
    reminder && status === 'active' && !taskCalendarDeleteRequested &&
    reminder.time <= time && date + reminder.time > previous &&
    firstReminderDate(reminder, deadline, date) === date)
}

// Calendar requires a UTC UNTIL for timed recurrences. Malaysia uses UTC+08:00.
const atTime = (date, time) => new Date(`${date}T${time}:00+08:00`)
const utcStamp = (date, time) => atTime(date, time).toISOString().replace(/[-:]/g, '').replace('.000', '')

export function buildReminderEvent(task, now = new Date()) {
  const { reminder, deadline } = task
  if (!reminder || task.status !== 'active' || task.taskCalendarDeleteRequested) return null
  const error = reminderError(reminder, deadline)
  if (error) throw new Error(error)
  const first = nextReminderDate(reminder, deadline, now)
  if (!first) return null
  const { time, frequency } = reminder
  const start = atTime(first, time)
  const timeZone = 'Asia/Kuala_Lumpur'
  const recurrence = []
  if (frequency === 'dates') {
    const extra = [...new Set(reminder.dates)].filter((date) => date > first).sort()
    if (extra.length) recurrence.push('RDATE:' + extra.map((date) => utcStamp(date, time)).join(','))
  } else {
    const rule = frequency === 'daily' ? 'DAILY' : 'WEEKLY;BYDAY=' + reminder.days.map((day) => weekdayCodes[day]).join(',')
    recurrence.push(`RRULE:FREQ=${rule};UNTIL=${utcStamp(deadline, time)}`)
  }
  return {
    summary: `Peringatan: ${task.title}`,
    description: `${task.course} · Tarikh akhir ${deadline} · Studyflow`,
    start: { dateTime: start.toISOString(), timeZone },
    end: { dateTime: new Date(start.getTime() + 60000).toISOString(), timeZone },
    ...(recurrence.length ? { recurrence } : {}),
    transparency: 'transparent',
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }] },
    extendedProperties: { private: {
      studyflowType: 'taskReminder', studyflowTaskId: String(task.id), studyflowReminderTaskId: String(task.id),
    } },
  }
}
