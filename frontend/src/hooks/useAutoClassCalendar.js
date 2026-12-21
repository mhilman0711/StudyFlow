import { useEffect, useRef, useState } from 'react'
import { deleteClassEvent, hasGoogleCalendarAccess, syncClassEvent } from '../lib/googleCalendar'
import { classCalendarRange, classFingerprint, nextClassForCalendar } from '../lib/classCalendar'
import { rebuildSuggestions } from '../lib/planner'

export function useAutoClassCalendar({ classes, setData, userId, connected, setConnected, ready, notify }) {
  const running = useRef(false)
  const alive = useRef(true)
  const [wake, setWake] = useState(0)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  useEffect(() => {
    const retry = () => setData((current) => ({ ...current, classSchedule: (current.classSchedule || []).map((item) => item.calendarSync === 'failed' ? { ...item, calendarSync: 'pending', calendarError: null } : item) }))
    if (connected) retry()
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [connected, setData])
  useEffect(() => {
    if (!ready || !connected || running.current || !navigator.onLine) return
    const queued = nextClassForCalendar(classes)
    if (!queued) return
    const range = classCalendarRange(queued)
    const lesson = { ...queued, ...range }
    if (!hasGoogleCalendarAccess()) { setConnected(false); return }
    running.current = true
    const fingerprint = classFingerprint(lesson)
    const patch = (apply) => { if (alive.current) setData((current) => ({ ...current, classSchedule: (current.classSchedule || []).map((item) => item.id === lesson.id ? apply(item) : item) })) }
    patch((item) => ({ ...item, ...range, calendarSync: 'syncing', calendarError: null }))
    const operation = lesson.calendarDeleteRequested ? deleteClassEvent(lesson, userId) : syncClassEvent(lesson, userId)
    operation.then((event) => {
      if (lesson.calendarDeleteRequested) {
        if (alive.current) setData((current) => {
          const classes = current.classSchedule.filter((item) => item.id !== lesson.id)
          return { ...current, classSchedule: classes, suggestions: rebuildSuggestions(current.tasks, current.availability, current.suggestions, { classes, allowOverdue: Boolean(current.planner?.allowOverdue) }) }
        })
      } else patch((item) => ({ ...item, googleEventId: event.id, googleEventLink: event.htmlLink, calendarFingerprint: fingerprint, calendarSync: item.calendarDeleteRequested || classFingerprint(item) !== fingerprint ? 'pending' : 'synced', calendarError: null }))
    }).catch((error) => {
      patch((item) => ({ ...item, calendarSync: !lesson.calendarDeleteRequested && item.calendarDeleteRequested ? 'pending' : classFingerprint(item) === fingerprint ? 'failed' : 'pending', calendarError: error.message }))
      if (alive.current) {
        if ([401, 403].includes(error.status)) setConnected(false)
        notify(lesson.calendarDeleteRequested
          ? 'Kelas belum dipadam. Semak sambungan Google Calendar.'
          : 'Kelas disimpan tetapi Google Calendar belum dikemas kini.', true)
      }
    }).finally(() => { running.current = false; if (alive.current) setWake((value) => value + 1) })
  }, [classes, setData, userId, connected, setConnected, ready, wake])
}
