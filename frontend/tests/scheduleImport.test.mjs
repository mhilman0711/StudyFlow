import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeScheduleImport, normalizeDate, normalizeTime, parseScheduleText, validateClass, validateImportedTask } from '../src/lib/scheduleImport.js'
import { planStudySessions, sessionClassConflicts } from '../src/lib/planner.js'

const now = new Date(2026, 11, 14, 8)
const availability = { days: [1, 2, 3, 4, 5], start: '09:00', end: '17:00', length: 45 }
const task = { id: 'task', title: 'Proposal', course: 'FYP301', deadline: '2026-12-20', priority: 'high', estimatedHours: 4, status: 'active' }

test('Malay and English class rows and task deadlines are separated correctly', () => {
  const result = parseScheduleText('Isnin CSC210 Struktur Data 09:00 - 11:00\nTuesday WEB202 Web Design 2:00 PM - 4:00 PM\nFYP301 Hantar proposal 20/12/2026')
  assert.equal(result.classes.length, 2)
  assert.deepEqual(result.classes.map((row) => [row.day, row.start, row.end]), [[1, '09:00', '11:00'], [2, '14:00', '16:00']])
  assert.equal(result.tasks[0].deadline, '2026-12-20')
  assert.equal(result.tasks[0].title, 'Hantar proposal')
})

test('standalone weekday heading applies to subsequent class rows', () => {
  const result = parseScheduleText('Rabu\nCSC210 Struktur Data 0900-1100\nWEB202 Web 11.30-13.00')
  assert.equal(result.classes.length, 2)
  assert.ok(result.classes.every((row) => row.day === 3))
})

test('ambiguous timetable grid headers are not assigned an invented weekday', () => {
  const result = parseScheduleText('Monday Tuesday Wednesday\nCSC210 09:00 - 11:00')
  assert.equal(result.classes.length, 0)
  assert.ok(result.unrecognized.length)
})

test('time formats convert correctly and invalid clock values are rejected', () => {
  assert.equal(normalizeTime('12:00 AM'), '00:00')
  assert.equal(normalizeTime('12:00 PM'), '12:00')
  assert.equal(normalizeTime('9.30 a.m.'), '09:30')
  assert.equal(normalizeTime('1400'), '14:00')
  assert.equal(normalizeTime('25:00'), '')
  assert.equal(normalizeTime('14:99'), '')
})

test('numeric, ISO and Malay/English dates are validated against the calendar', () => {
  assert.equal(normalizeDate('20/12/2026'), '2026-12-20')
  assert.equal(normalizeDate('20 Disember 2026'), '2026-12-20')
  assert.equal(normalizeDate('20 December 2026'), '2026-12-20')
  assert.equal(normalizeDate('2026-12-20'), '2026-12-20')
  assert.equal(normalizeDate('31/02/2026'), '')
})

test('unrecognized OCR text remains available, and duplicate rows are detected only once', () => {
  const line = 'Isnin CSC210 Struktur Data 09:00 - 11:00'
  const result = parseScheduleText(`${line}\n${line}\nUnreadable OCR content`)
  assert.equal(result.classes.length, 1)
  assert.ok(result.unrecognized.includes('Unreadable OCR content'))
})

test('invalid classes and missing task metadata cannot be imported', () => {
  assert.ok(validateClass({ title: 'Kelas', day: 1, start: '11:00', end: '09:00' }))
  assert.ok(validateImportedTask({ ...task, course: '' }))
  assert.ok(validateImportedTask({ ...task, estimatedHours: -1 }))
})

test('import is idempotent and raw PDF text is not stored in the payload', () => {
  const imported = parseScheduleText('Isnin CSC210 Struktur Data 09:00 - 11:00\nFYP301 Hantar proposal 20/12/2026')
  const current = { tasks: [], suggestions: [], availability, profile: { name: 'Hilman' } }
  const first = mergeScheduleImport(current, imported, { now })
  const second = mergeScheduleImport(first, imported, { now })
  assert.equal(second.tasks.length, 1)
  assert.equal(second.classSchedule.length, 1)
  assert.equal(second.tasks[0].taskCalendarSync, 'pending')
  assert.equal(second.tasks[0].source, undefined)
  assert.equal(second.classSchedule[0].source, undefined)
  assert.deepEqual(second.profile, current.profile)
})

test('study sessions move after imported classes including overlapping classes', () => {
  const result = planStudySessions([task], availability, { now, classes: [
    { day: 1, start: '09:00', end: '11:00' }, { day: 1, start: '10:00', end: '12:00' },
  ] })
  assert.equal(result.suggestions[0].time, '12:00')
})

test('a full class day moves study to the next available weekday', () => {
  const result = planStudySessions([task], availability, { now, classes: [{ day: 1, start: '08:00', end: '19:00' }] })
  assert.equal(result.suggestions[0].date, '2026-12-15')
  assert.equal(result.suggestions[0].time, '09:00')
})

test('import keeps existing tasks and accepted calendar event IDs', () => {
  const accepted = { id: 'accepted', taskId: 'old', date: '2026-12-14', time: '12:00', duration: 45, status: 'accepted', googleEventId: 'existing-event' }
  const current = { tasks: [task], suggestions: [accepted], availability }
  const result = mergeScheduleImport(current, { classes: [{ title: 'Kelas', course: 'CSC210', day: 1, start: '09:00', end: '11:00' }], tasks: [] }, { now })
  assert.equal(result.tasks[0], task)
  assert.equal(result.suggestions[0].googleEventId, 'existing-event')
  assert.equal(result.suggestions[1].time, '11:00')
})


test('edited sessions detect class overlap but allow exact adjacent boundaries', () => {
  const classes = [{ day: 1, start: '09:00', end: '11:00' }]
  assert.equal(sessionClassConflicts({ date: '2026-12-14', time: '10:30', duration: 45 }, classes).length, 1)
  assert.equal(sessionClassConflicts({ date: '2026-12-14', time: '11:00', duration: 45 }, classes).length, 0)
  assert.equal(sessionClassConflicts({ date: '2026-12-15', time: '10:30', duration: 45 }, classes).length, 0)
})
