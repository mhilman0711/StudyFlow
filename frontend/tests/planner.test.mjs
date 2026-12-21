import test from 'node:test'
import assert from 'node:assert/strict'
import { planStudySessions, rebuildSuggestions } from '../src/lib/planner.js'

const now = new Date(2026, 11, 14, 10, 0)
const availability = { days: [1, 2, 3, 4, 5], start: '18:00', end: '21:00', length: 45 }
const task = { id: 'fyp', title: 'Proposal', course: 'FYP301', deadline: '2026-12-18', priority: 'high', estimatedHours: 4, status: 'active' }

test('overdue tasks explain the empty plan instead of silently disappearing', () => {
  const result = planStudySessions([{ ...task, deadline: '2026-11-29' }], availability, { now })
  assert.equal(result.suggestions.length, 0)
  assert.equal(result.issues[0].code, 'OVERDUE')
})

test('an explicit catch-up plan schedules overdue tasks without changing their deadlines', () => {
  const overdue = { ...task, deadline: '2026-11-29' }
  const result = planStudySessions([overdue], availability, { now, allowOverdue: true })
  assert.equal(result.suggestions.length, 1)
  assert.equal(result.suggestions[0].date, '2026-12-14')
  assert.match(result.suggestions[0].reason, /susulan/)
  assert.equal(overdue.deadline, '2026-11-29')
})

test('overdue high-priority tasks do not crowd out eligible tasks before the six-task limit', () => {
  const overdue = Array.from({ length: 7 }, (_, index) => ({ ...task, id: 'late-' + index, deadline: '2026-11-01' }))
  const result = planStudySessions([...overdue, { ...task, id: 'valid', priority: 'low' }], availability, { now })
  assert.equal(result.suggestions.length, 1)
  assert.equal(result.suggestions[0].taskId, 'valid')
})

test('multiple urgent tasks can use different slots on the same day before their deadline', () => {
  const tasks = Array.from({ length: 3 }, (_, index) => ({ ...task, id: String(index), deadline: '2026-12-14' }))
  const result = planStudySessions(tasks, availability, { now })
  assert.equal(result.suggestions.length, 3)
  assert.deepEqual(result.suggestions.map((item) => item.time), ['18:00', '18:45', '19:30'])
  assert.ok(result.suggestions.every((item) => item.date === '2026-12-14'))
})

test('accepted sessions survive settings changes and their slots are not double-booked', () => {
  const accepted = { id: 'accepted', taskId: 'other', status: 'accepted', date: '2026-12-14', time: '18:00', duration: 45, googleEventId: 'keep-event' }
  const result = rebuildSuggestions([task], availability, [accepted], { now })
  assert.equal(result[0], accepted)
  assert.equal(result[1].time, '18:45')
})

test('future accepted tasks are not suggested again', () => {
  const accepted = [{ taskId: task.id, status: 'accepted', date: '2026-12-14', time: '18:00', duration: 45 }]
  assert.equal(planStudySessions([task], availability, { now, accepted }).suggestions.length, 0)
})

test('invalid availability has a specific reason and never falls back to unselected weekdays', () => {
  for (const [settings, code] of [
    [{ ...availability, days: [] }, 'NO_DAYS'],
    [{ ...availability, end: '17:00' }, 'INVALID_WINDOW'],
    [{ ...availability, end: '18:15' }, 'SHORT_WINDOW'],
  ]) {
    const result = planStudySessions([task], settings, { now })
    assert.equal(result.suggestions.length, 0)
    assert.equal(result.issues[0].code, code)
  }
})

test('today slots that have passed are skipped, and session end stays in the available window', () => {
  const result = planStudySessions([task], { ...availability, start: '09:00', end: '10:30' }, { now })
  assert.equal(result.suggestions[0].date, '2026-12-15')
  const short = planStudySessions([task], { ...availability, end: '18:30', length: 90 }, { now })
  assert.equal(short.suggestions[0].duration, 30)
})

test('completed tasks and tasks pending deletion cannot produce new study suggestions', () => {
  const result = planStudySessions([{ ...task, status: 'completed' }, { ...task, id: 'deleting', taskCalendarDeleteRequested: true }], availability, { now })
  assert.equal(result.activeCount, 0)
  assert.equal(result.suggestions.length, 0)
})

test('no available weekday before deadline produces a clear no-slot reason', () => {
  const result = planStudySessions([{ ...task, deadline: '2026-12-14' }], { ...availability, days: [2] }, { now })
  assert.equal(result.issues[0].code, 'NO_SLOT')
})


test('classes outside their semester period do not block study slots', () => {
  const classes = [{ day: 1, start: '18:00', end: '21:00', calendarStartDate: '2026-06-01', calendarEndDate: '2026-11-30' }]
  const result = planStudySessions([task], availability, { now, classes })
  assert.equal(result.suggestions[0].date, '2026-12-14')
  assert.equal(result.suggestions[0].time, '18:00')
})
