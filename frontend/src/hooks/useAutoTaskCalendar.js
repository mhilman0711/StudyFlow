import { useEffect, useRef, useState } from 'react'
import { deleteTaskCalendarEvents, hasGoogleCalendarAccess, syncTaskDeadline } from '../lib/googleCalendar'
import { finishTaskDeletion, nextTaskForCalendar, taskCalendarFingerprint } from '../lib/taskCalendar'

export function useAutoTaskCalendar({ tasks, suggestions, calendarSessionBusy, setData, userId, connected, setConnected, ready, notify }) {
  const running = useRef(false)
  const mounted = useRef(true)
  const [wake, setWake] = useState(0)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  // Failed requests wait for an explicit reconnection or a network recovery, not a render loop.
  useEffect(() => {
    const retry = () => setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) => task.taskCalendarSync === 'failed'
        ? { ...task, taskCalendarSync: 'pending', taskSyncError: null } : task),
    }))
    if (connected) retry()
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [connected, setData])

  useEffect(() => {
    if (!ready || !connected || running.current || !navigator.onLine) return
    const task = nextTaskForCalendar(tasks)
    if (!task) return
    if (task.taskCalendarDeleteRequested && calendarSessionBusy) return
    if (!hasGoogleCalendarAccess()) { setConnected(false); return }
    running.current = true
    const fingerprint = taskCalendarFingerprint(task)
    const patchTask = (patch) => {
      if (!mounted.current) return
      setData((current) => ({
        ...current,
        tasks: current.tasks.map((item) => item.id === task.id ? patch(item) : item),
      }))
    }
    patchTask((item) => ({ ...item, taskCalendarSync: 'syncing', taskSyncError: null }))

    const operation = task.taskCalendarDeleteRequested
      ? deleteTaskCalendarEvents(task, userId, suggestions)
      : syncTaskDeadline(task, userId)
    operation.then((event) => {
      if (task.taskCalendarDeleteRequested) {
        if (mounted.current) {
          setData((current) => finishTaskDeletion(current, task.id))
          notify('Tugasan dan acara Google Calendar dipadam.')
        }
        return
      }
      patchTask((item) => ({
        ...item,
        googleEventId: event.id,
        googleEventLink: event.htmlLink,
        reminderEventId: event.reminderEventId || null,
        taskCalendarFingerprint: fingerprint,
        taskCalendarSync: taskCalendarFingerprint(item) === fingerprint ? 'synced' : 'pending',
        taskCalendarSyncedAt: new Date().toISOString(),
        taskSyncError: null,
      }))
    }).catch((error) => {
      patchTask((item) => ({
        ...item,
        taskCalendarSync: (!task.taskCalendarDeleteRequested && item.taskCalendarDeleteRequested)
          ? 'pending' : taskCalendarFingerprint(item) === fingerprint ? 'failed' : 'pending',
        taskSyncError: error.message,
      }))
      if (mounted.current) {
        if (error.status === 401 || error.status === 403) setConnected(false)
        notify(task.taskCalendarDeleteRequested
          ? 'Tugasan belum dipadam. Semak sambungan Google Calendar.'
          : 'Tugasan disimpan tetapi Google Calendar belum dikemas kini.', true)
      }
    }).finally(() => {
      running.current = false
      if (mounted.current) setWake((value) => value + 1)
    })
  }, [tasks, suggestions, calendarSessionBusy, connected, ready, userId, setData, setConnected, wake])
}
