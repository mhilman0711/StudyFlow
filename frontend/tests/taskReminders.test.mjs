import test from 'node:test'
import assert from 'node:assert/strict'
import { buildReminderEvent, dueReminders, firstReminderDate, nextReminderDate, reminderClock, reminderError } from '../src/lib/taskReminders.js'
import { nextTaskForCalendar, taskCalendarFingerprint } from '../src/lib/taskCalendar.js'

const reminder = { frequency: 'daily', startDate: '2026-12-17', time: '09:00' }
const task = { id: 'report', title: 'Laporan', course: 'FYP', reminder, status: 'active', deadline: '2026-12-24' }
const before = new Date('2026-12-16T12:00:00Z')

test('daily notifications follow Malaysia time and include the deadline, even across UTC midnight', () => {
  assert.deepEqual(reminderClock(new Date('2026-12-16T16:00Z')), { date: '2026-12-17', time: '00:00' })
  const event = buildReminderEvent({ ...task, reminder: { ...reminder, time: '01:15' } }, before)
  assert.equal(event.start.dateTime, '2026-12-16T17:15:00.000Z')
  assert.equal(event.start.timeZone, 'Asia/Kuala_Lumpur')
  assert.deepEqual(event.recurrence, ['RRULE:FREQ=DAILY;UNTIL=20261223T171500Z'])
  assert.deepEqual(event.reminders.overrides, [{ method: 'popup', minutes: 0 }])
  assert.equal(nextReminderDate(reminder, task.deadline, new Date('2026-12-24T01:00Z')), task.deadline)
  assert.equal(buildReminderEvent(task, new Date('2026-12-24T01:01Z')), null)
})

test('a weekly reminder starts only on the first selected weekday and skips passed times', () => {
  const weekly = { ...reminder, frequency: 'weekdays', days: [1, 5] }
  const event = buildReminderEvent({ ...task, reminder: weekly }, before)
  assert.equal(event.start.dateTime, '2026-12-18T01:00:00.000Z')
  assert.deepEqual(event.recurrence, ['RRULE:FREQ=WEEKLY;BYDAY=MO,FR;UNTIL=20261224T010000Z'])
  assert.equal(nextReminderDate(weekly, task.deadline, new Date('2026-12-18T01:01Z')), '2026-12-21')
  assert.equal(firstReminderDate(weekly, reminder.startDate), null)
})

test('specific dates only generate selected occurrences without duplicates', () => {
  const dates = { ...reminder, frequency: 'dates', dates: ['2026-12-24', '2026-12-19', '2026-12-19'] }
  const event = buildReminderEvent({ ...task, reminder: dates }, before)
  assert.equal(event.start.dateTime, '2026-12-19T01:00:00.000Z')
  assert.deepEqual(event.recurrence, ['RDATE:20261224T010000Z'])
  const last = buildReminderEvent({ ...task, reminder: dates }, new Date('2026-12-23T09:00Z'))
  assert.equal(last.start.dateTime, '2026-12-24T01:00:00.000Z')
  assert.equal(last.recurrence, undefined)
})

test('reject invalid dates, empty choices, invalid times and selections outside the task period', () => {
  for (const change of [{ startDate: '2026-12-25' }, { startDate: '2026-02-30' }, { time: '24:01' },
    { frequency: 'weekdays', days: [] }, { frequency: 'dates', dates: [] },
    { frequency: 'dates', dates: ['2026-12-25'] }]) {
    assert.ok(reminderError({ ...reminder, ...change }, task.deadline))
  }
})

test('app alerts fire once per due time and respect selected days, task state and deadline', () => {
  const done = { ...task, status: 'completed' }
  const deleting = { ...task, taskCalendarDeleteRequested: true }
  const monday = { ...task, reminder: { ...reminder, frequency: 'weekdays', days: [1] } }
  const tasks = [task, done, deleting, monday, { ...task, reminder: null }]
  const now = new Date('2026-12-17T01:02Z')
  assert.deepEqual(dueReminders(tasks, '2026-12-1708:59', now), [task])
  assert.deepEqual(dueReminders(tasks, '2026-12-1709:00', now), [])
  assert.deepEqual(dueReminders(tasks, '', before), [])
  assert.deepEqual(dueReminders(tasks, '', new Date('2026-12-25T02:00Z')), [])
  assert.deepEqual(dueReminders(tasks, '', new Date('2026-12-21T02:00Z')), [task, monday])
  assert.equal(buildReminderEvent(done, before), null)
  assert.equal(buildReminderEvent(deleting, before), null)
})

test('editing only the reminder queues a Calendar update', () => {
  const synced = { ...task, googleEventId: 'event', taskCalendarSync: 'synced', taskCalendarFingerprint: taskCalendarFingerprint(task) }
  assert.equal(nextTaskForCalendar([synced]), undefined)
  for (const change of [null, { ...reminder, time: '15:00' }, { ...reminder, frequency: 'weekdays', days: [1] }]) {
    const edit = { ...synced, reminder: change }
    assert.equal(nextTaskForCalendar([edit]), edit)
  }
})
