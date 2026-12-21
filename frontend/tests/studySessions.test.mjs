import test from 'node:test'
import assert from 'node:assert/strict'
import { recordStudySession } from '../src/lib/studySessions.js'
import { nextTaskForCalendar, taskCalendarFingerprint } from '../src/lib/taskCalendar.js'
import { isoDate } from '../src/lib/planner.js'

function fixture() {
  const task = { id: 'fyp', title: 'Laporan FYP', course: 'FYP301', status: 'active', deadline: isoDate(new Date(Date.now() + 86400000 * 3)), priority: 'high', estimatedHours: 2, googleEventId: 'deadline-fyp', taskCalendarSync: 'failed', taskSyncError: 'Previous sync error' }
  return {
    tasks: [task, { ...task, id: 'other', taskCalendarSync: 'synced', taskSyncError: null, taskCalendarFingerprint: taskCalendarFingerprint(task) }, { ...task, id: 'done', status: 'completed' }],
    sessions: [{ id: 'previous', date: isoDate(), duration: 25, completed: true }],
    suggestions: [{ id: 'suggested', taskId: 'fyp', status: 'suggested' }, { id: 'accepted', taskId: 'fyp', status: 'accepted', date: isoDate(), time: '10:00', duration: 45, googleEventId: 'study-event' }],
    availability: { days: [0, 1, 2, 3, 4, 5, 6], start: '18:00', end: '21:00', length: 45 },
    classSchedule: [], profile: { name: 'Pelajar' },
  }
}
const reflection = { id: 'reflection', taskId: 'fyp', date: isoDate(), duration: 35, completed: true, note: 'Laporan telah dihantar.', source: 'reflection' }

test('completed reflection updates task, dashboard counts, planning and Calendar queue together', () => {
  const before = fixture()
  const result = recordStudySession(before, reflection, { completeTask: true })
  assert.equal(result.sessions[0], reflection)
  assert.equal(result.sessions.length, 2)
  assert.equal(result.tasks.filter((task) => task.status === 'completed').length, 2)
  assert.equal(result.tasks.filter((task) => task.status === 'active').length, 1)
  const task = result.tasks.find((item) => item.id === 'fyp')
  assert.equal(task.taskCalendarSync, 'pending')
  assert.equal(task.taskSyncError, null)
  assert.equal(task.googleEventId, 'deadline-fyp')
  assert.equal(nextTaskForCalendar(result.tasks), task)
  assert.ok(!result.suggestions.some((item) => item.taskId === 'fyp' && item.status === 'suggested'))
  assert.equal(result.suggestions.find((item) => item.id === 'accepted').googleEventId, 'study-event')
  assert.equal(result.tasks[1], before.tasks[1])
  assert.equal(before.tasks[0].status, 'active')
  assert.equal(before.sessions.length, 1)
  assert.equal(result.profile, before.profile)
})

test('incomplete and general reflections only record learning history', () => {
  const before = fixture()
  for (const record of [{ ...reflection, completed: false }, { ...reflection, taskId: '' }]) {
    const result = recordStudySession(before, record, { completeTask: true })
    assert.equal(result.tasks, before.tasks)
    assert.equal(result.suggestions, before.suggestions)
    assert.equal(result.sessions[0], record)
  }
})

test('finishing focus timer does not automatically complete the whole task', () => {
  const before = fixture()
  const result = recordStudySession(before, { ...reflection, source: 'focus' })
  assert.equal(result.tasks, before.tasks)
  assert.equal(result.tasks[0].status, 'active')
  assert.equal(result.sessions[0].completed, true)
})

test('reflections do not resurrect deleted tasks or reopen previously completed tasks', () => {
  const before = fixture()
  for (const record of [{ ...reflection, taskId: 'removed' }, { ...reflection, taskId: 'done', completed: false }]) {
    assert.equal(recordStudySession(before, record, { completeTask: true }).tasks, before.tasks)
  }
  before.tasks[0].taskCalendarDeleteRequested = true
  assert.equal(recordStudySession(before, reflection, { completeTask: true }).tasks, before.tasks)
})

test('consecutive records retain latest history and completed task state', () => {
  const first = recordStudySession(fixture(), reflection, { completeTask: true })
  const second = recordStudySession(first, { ...reflection, id: 'second', completed: false }, { completeTask: true })
  assert.deepEqual(second.sessions.map((record) => record.id), ['second', 'reflection', 'previous'])
  assert.equal(second.tasks[0].status, 'completed')
})
