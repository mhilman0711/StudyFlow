import { useEffect, useState } from 'react'
import { readCachedJson, writeCachedJson } from '../lib/localSession'
import { dueReminders, nextReminderDate, reminderClock, reminderError } from '../lib/taskReminders'
import { formatDate } from '../lib/planner'

const weekdays = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']
const order = [1, 2, 3, 4, 5, 6, 0]
const dateLabel = (date) => formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' })

function Bell() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
  </svg>
}

export function ReminderSummary({ task }) {
  if (!task.reminder || task.status !== 'active' || task.taskCalendarDeleteRequested) return null
  const { time, frequency, days, dates } = task.reminder
  const description = frequency === 'daily' ? 'Setiap hari'
    : frequency === 'weekdays' ? order.filter((day) => days.includes(day)).map((day) => weekdays[day].slice(0, 3)).join(', ')
      : dates.map(dateLabel).join(', ')
  return <small className="reminder-summary"><Bell />{description} · {time} MYT</small>
}

export function ReminderFields({ value, deadline, onChange, error }) {
  const update = (patch) => onChange({ ...value, ...patch })
  const chooseFrequency = (frequency) => {
    if (frequency === 'off') { onChange(null); return }
    const { date } = reminderClock()
    const startDate = value?.startDate || date
    onChange({
      frequency, startDate, time: value?.time || '09:00',
      ...(frequency === 'weekdays' ? { days: [] } : {}),
      ...(frequency === 'dates' ? { dates: [] } : {}),
    })
  }
  const next = value && !reminderError(value, deadline) && nextReminderDate(value, deadline)
  return <fieldset className="reminder-fields">
    <legend><Bell /> Peringatan</legend>
    <label>Kekerapan
      <select value={value?.frequency || 'off'} onChange={(e) => chooseFrequency(e.target.value)}>
        <option value="off">Tiada peringatan</option>
        <option value="daily">Setiap hari</option>
        <option value="weekdays">Hari tertentu setiap minggu</option>
        <option value="dates">Tarikh tertentu</option>
      </select>
    </label>
    {value && <>
      <div className="form-grid">
        <label>Tarikh mula<input type="date" required max={deadline} value={value.startDate} onChange={(e) => update({ startDate: e.target.value })} /></label>
        <label>Masa (Malaysia)<input type="time" required value={value.time} onChange={(e) => update({ time: e.target.value })} /></label>
      </div>
      {value.frequency === 'weekdays' && <div className="reminder-week" role="group" aria-label="Pilih hari peringatan">
        {order.map((day) => {
          const checked = value.days.includes(day)
          return <button key={day} type="button" aria-label={weekdays[day]} aria-pressed={checked}
            onClick={() => update({ days: checked ? value.days.filter((n) => n !== day) : [...value.days, day].sort() })}>{weekdays[day].slice(0, 3)}</button>
        })}
      </div>}
      {value.frequency === 'dates' && <>
        <label>Tarikh peringatan<input type="date" min={value.startDate} max={deadline}
          value={value.dates[0] || ''} onChange={(e) => update({ dates: [e.target.value, ...value.dates.slice(1)] })} /></label>
        {value.dates.slice(1).map((date, i) => <div key={i} className="reminder-date">
          <input type="date" required aria-label={`Tarikh peringatan ${i + 2}`} min={value.startDate} max={deadline} value={date}
            onChange={(e) => update({ dates: value.dates.map((d, index) => index === i + 1 ? e.target.value : d) })} />
          <button type="button" className="secondary" aria-label={`Buang tarikh ${i + 2}`}
            onClick={() => update({ dates: value.dates.filter((_, index) => index !== i + 1) })}>×</button>
        </div>)}
        <button type="button" className="link" disabled={!value.dates.length || value.dates.includes('')}
          onClick={() => update({ dates: [...value.dates, ''] })}>＋ Tambah tarikh</button>
      </>}
      {next && <p className="next-reminder">Peringatan seterusnya pada {dateLabel(next)}, {value.time}.</p>}
      <p>Peringatan tamat pada tarikh akhir. Sambungkan Google Calendar untuk menerimanya apabila Studyflow ditutup.</p>
    </>}
    {error && <p role="alert">{error}</p>}
  </fieldset>
}

export function TaskAlerts({ tasks, userId, ready }) {
  const [alerts, setAlerts] = useState([])
  useEffect(() => {
    if (!ready) return
    // Check at minute boundaries and catch up when a sleeping tab becomes visible.
    let previous = ''
    let timeout
    const check = () => {
      window.clearTimeout(timeout)
      const now = new Date()
      const { date, time } = reminderClock(now)
      const key = 'studyflow-alerts:' + userId
      const cached = readCachedJson(key, null)
      const seen = new Set(cached?.date === date && Array.isArray(cached.seen) ? cached.seen : [])
      if (!previous) {
        const last = reminderClock(new Date(now.getTime() - 60000))
        previous = last.date + last.time
      }
      const added = []
      for (const task of dueReminders(tasks, previous, now)) {
        const id = task.id + ':' + task.reminder.time
        if (seen.has(id)) continue
        seen.add(id)
        added.push({ id, taskId: task.id, date, schedule: JSON.stringify(task.reminder) })
      }
      if (added.length) writeCachedJson(key, { date, seen: [...seen] })
      setAlerts((items) => [...items.filter((item) => item.date === date &&
        tasks.some((task) => task.id === item.taskId && task.status === 'active' && !task.taskCalendarDeleteRequested &&
          task.deadline >= date && item.schedule === JSON.stringify(task.reminder))), ...added])
      previous = date + time
      timeout = window.setTimeout(check, 60000 - now.getTime() % 60000 + 50)
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', check)
    }
  }, [tasks, userId, ready])
  if (!alerts.length) return null
  return <aside className="task-alerts" aria-label="Peringatan tugasan" aria-live="polite">
    {alerts.map((alert) => {
      const task = tasks.find((item) => item.id === alert.taskId)
      return task && <div key={alert.id}><Bell /><span><strong>{task.title}</strong>
        <small>Tarikh akhir {dateLabel(task.deadline)}</small></span>
        <button type="button" aria-label={`Tutup peringatan ${task.title}`} onClick={() => setAlerts((items) => items.filter((item) => item.id !== alert.id))}>×</button></div>
    })}
  </aside>
}
