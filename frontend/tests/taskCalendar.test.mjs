import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { classCalendarRange, classFingerprint, nextClassForCalendar } from '../src/lib/classCalendar.js'
import { finishTaskDeletion, nextTaskForCalendar, taskCalendarFingerprint } from '../src/lib/taskCalendar.js'

const task = { id: 'task-123', title: 'Proposal FYP', course: 'FYP301', deadline: '2026-12-20', priority: 'high', estimatedHours: 4, status: 'active' }

async function calendarFixture({ grant = true, respond, pages = [{ items: [] }] } = {}) {
  let prompts = 0
  const calls = []
  let listCount = 0
  globalThis.window = { google: { accounts: { oauth2: {
    hasGrantedAllScopes: () => grant,
    initTokenClient: ({ callback }) => ({ requestAccessToken() {
      prompts += 1
      callback({ access_token: 'test-token', expires_in: 3600 })
    } }),
    revoke: () => {},
  } } } }
  globalThis.fetch = async (url, options) => {
    const body = options.body ? JSON.parse(options.body) : undefined
    calls.push({ url, method: options.method, body })
    const status = respond?.(calls.at(-1), calls.length) || 200
    return {
      status, ok: status >= 200 && status < 300,
      json: async () => status < 300
        ? (options.method === 'GET' ? pages[listCount++] : { id: body?.id || (options.method === 'POST' ? 'new-reminder' : url.split('/').at(-1)), htmlLink: 'https://calendar.google.com/event/test' })
        : { error: { message: `Test error ${status}` } },
    }
  }
  const source = (await readFile(new URL('../src/lib/googleCalendar.js', import.meta.url), 'utf8'))
    .replaceAll('import.meta.env', '({ VITE_GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com" })')
    .replace("'./classCalendar.js'", JSON.stringify(new URL('../src/lib/classCalendar.js', import.meta.url).href))
    .replace("'./taskReminders.js'", JSON.stringify(new URL('../src/lib/taskReminders.js', import.meta.url).href))
  const module = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}#${Math.random()}`)
  return { module, calls, get prompts() { return prompts } }
}

test('new deadline is created as an all-day event; valid access is reused', async () => {
  const fixture = await calendarFixture()
  await fixture.module.connectGoogleCalendar()
  await fixture.module.connectGoogleCalendar()
  const event = await fixture.module.syncTaskDeadline(task, 'user-a')
  assert.equal(fixture.prompts, 1)
  assert.equal(fixture.calls[0].method, 'POST')
  assert.match(event.id, /^[a-v0-9]{5,1024}$/)
  assert.deepEqual(fixture.calls[0].body.start, { date: '2026-12-20' })
  assert.deepEqual(fixture.calls[0].body.end, { date: '2026-12-21' })
})

const scheduled = { ...task, deadline: '2099-01-08', reminder: { startDate: '2099-01-01', time: '18:30', frequency: 'daily' } }
const oldReminder = { id: 'old-reminder', extendedProperties: { private: { studyflowReminderTaskId: task.id } } }

test('custom alerts preserve the all-day deadline, suppress its default alerts and add one timed reminder series', async () => {
  const fixture = await calendarFixture()
  await fixture.module.connectGoogleCalendar()
  const result = await fixture.module.syncTaskDeadline(scheduled, 'user-a')
  assert.equal(result.reminderEventId, 'new-reminder')
  assert.notEqual(result.id, result.reminderEventId)
  assert.equal(fixture.calls[0].body.start.date, scheduled.deadline)
  assert.equal(fixture.calls[0].body.reminders.useDefault, false)
  assert.equal(new URL(fixture.calls[1].url).searchParams.get('privateExtendedProperty'), 'studyflowReminderTaskId=' + task.id)
  assert.equal(fixture.calls[2].body.extendedProperties.private.studyflowTaskId, task.id)
  assert.equal(fixture.calls[2].body.start.dateTime, '2099-01-01T10:30:00.000Z')
})

test('a retry after a lost response updates the existing reminder instead of adding a duplicate', async () => {
  const fixture = await calendarFixture({ pages: [{ items: [oldReminder] }] })
  await fixture.module.connectGoogleCalendar()
  const result = await fixture.module.syncTaskDeadline({ ...scheduled, googleEventId: 'deadline' }, 'user-a')
  assert.equal(result.reminderEventId, oldReminder.id)
  assert.deepEqual(fixture.calls.map((item) => item.method), ['PUT', 'GET', 'PUT'])
  assert.ok(fixture.calls[2].url.endsWith('/old-reminder'))
})

test('completion and turning off reminders remove only the reminder series, and reopening schedules again', async () => {
  const fixture = await calendarFixture({ pages: [{ items: [oldReminder] }, { items: [] }, { items: [] }] })
  await fixture.module.connectGoogleCalendar()
  for (const patch of [{ status: 'completed' }, { reminder: null }]) {
    const result = await fixture.module.syncTaskDeadline({ ...scheduled, googleEventId: 'deadline', reminderEventId: oldReminder.id, ...patch }, 'user-a')
    assert.equal(result.reminderEventId, null)
    assert.equal(fixture.calls.at(-1).method, 'DELETE')
    assert.ok(fixture.calls.at(-1).url.endsWith('/old-reminder'))
  }
  const reopened = await fixture.module.syncTaskDeadline({ ...scheduled, googleEventId: 'deadline' }, 'user-a')
  assert.equal(reopened.reminderEventId, 'new-reminder')
  assert.equal(reopened.id, 'deadline')
})

test('a failed reminder write does not mark the task as synced', async () => {
  const fixture = await calendarFixture({ respond: (_, count) => count === 3 ? 500 : 200 })
  await fixture.module.connectGoogleCalendar()
  await assert.rejects(fixture.module.syncTaskDeadline(scheduled, 'user-a'), { status: 500 })
})

test('retry reuses the same stable ID and updates on conflict', async () => {
  const fixture = await calendarFixture({ respond: (_, count) => count === 2 ? 409 : 200 })
  await fixture.module.connectGoogleCalendar()
  const first = await fixture.module.syncTaskDeadline(task, 'user-a')
  await fixture.module.syncTaskDeadline({ ...task, title: 'Proposal baharu' }, 'user-a')
  assert.equal(fixture.calls[1].body.id, first.id)
  assert.equal(fixture.calls[2].method, 'PUT')
  assert.ok(fixture.calls[2].url.endsWith(first.id))
  assert.equal(fixture.calls[2].body.summary, 'Deadline: Proposal baharu')
})

test('different Studyflow users produce different event IDs', async () => {
  const fixture = await calendarFixture()
  await fixture.module.connectGoogleCalendar()
  const a = await fixture.module.syncTaskDeadline(task, 'user-a')
  const b = await fixture.module.syncTaskDeadline(task, 'user-b')
  assert.notEqual(a.id, b.id)
})

test('editing or completing a previously synced task updates its existing event', async () => {
  const fixture = await calendarFixture()
  await fixture.module.connectGoogleCalendar()
  await fixture.module.syncTaskDeadline({ ...task, googleEventId: 'legacy-event', status: 'completed' }, 'user-a')
  assert.equal(fixture.calls.length, 1)
  assert.equal(fixture.calls[0].method, 'PUT')
  assert.ok(fixture.calls[0].url.endsWith('/legacy-event'))
  assert.match(fixture.calls[0].body.summary, /^✓ Deadline:/)
})

test('missing existing event is recreated automatically', async () => {
  const fixture = await calendarFixture({ respond: (_, count) => count === 1 ? 404 : 200 })
  await fixture.module.connectGoogleCalendar()
  await fixture.module.syncTaskDeadline({ ...task, googleEventId: 'missing-event' }, 'user-a')
  assert.deepEqual(fixture.calls.map((call) => call.method), ['PUT', 'POST'])
})

test('background sync never opens an authorization popup', async () => {
  const fixture = await calendarFixture()
  await assert.rejects(fixture.module.syncTaskDeadline(task, 'user-a'), { status: 401 })
  assert.equal(fixture.prompts, 0)
  assert.equal(fixture.calls.length, 0)
})

test('expired API access is cleared so the user can reconnect', async () => {
  const fixture = await calendarFixture({ respond: () => 401 })
  await fixture.module.connectGoogleCalendar()
  await assert.rejects(fixture.module.syncTaskDeadline(task, 'user-a'), { status: 401 })
  assert.equal(fixture.module.hasGoogleCalendarAccess(), false)
})

test('denied Calendar permission is not treated as a connected account', async () => {
  const fixture = await calendarFixture({ grant: false })
  await assert.rejects(fixture.module.connectGoogleCalendar(), /Kebenaran Google Calendar/)
  assert.equal(fixture.module.hasGoogleCalendarAccess(), false)
})

test('API failure is propagated rather than reported as synced', async () => {
  const fixture = await calendarFixture({ respond: () => 500 })
  await fixture.module.connectGoogleCalendar()
  await assert.rejects(fixture.module.syncTaskDeadline(task, 'user-a'), { status: 500 })
  assert.equal(fixture.calls.length, 1)
})

test('queue skips synced and failed tasks, but processes interrupted and edited tasks', () => {
  const synced = { ...task, googleEventId: 'saved', taskCalendarSync: 'synced', taskCalendarFingerprint: taskCalendarFingerprint(task) }
  assert.equal(nextTaskForCalendar([synced]), undefined)
  assert.equal(nextTaskForCalendar([{ ...task, taskCalendarSync: 'failed' }]), undefined)
  const interrupted = { ...synced, taskCalendarSync: 'syncing' }
  assert.equal(nextTaskForCalendar([interrupted]), interrupted)
  const edited = { ...synced, deadline: '2026-12-25' }
  assert.equal(nextTaskForCalendar([edited]), edited)
  assert.equal(nextTaskForCalendar([task]), task)
})


test('deletion removes the saved deadline and associated sessions without a request body', async () => {
  const fixture = await calendarFixture({ respond: (call) => call.method === 'DELETE' ? 204 : 200 })
  await fixture.module.connectGoogleCalendar()
  await fixture.module.deleteTaskCalendarEvents({ ...task, googleEventId: 'legacy-event' }, 'user-a', [
    { taskId: task.id, googleEventId: 'study-session' },
    { taskId: 'unrelated', googleEventId: 'keep-this' },
  ])
  const deletes = fixture.calls.filter((call) => call.method === 'DELETE')
  assert.equal(deletes.length, 3)
  assert.ok(deletes.some((call) => call.url.endsWith('/legacy-event')))
  assert.ok(deletes.some((call) => call.url.endsWith('/study-session')))
  assert.ok(deletes.every((call) => call.body === undefined && !call.url.includes('keep-this')))
})

test('deletion discovers missing local IDs across all calendar result pages', async () => {
  const fixture = await calendarFixture({
    pages: [{ items: [{ id: 'recovered-event' }], nextPageToken: 'page-two' }, { items: [{ id: 'recovered-session' }] }],
  })
  await fixture.module.connectGoogleCalendar()
  await fixture.module.deleteTaskCalendarEvents(task, 'user-a')
  const reads = fixture.calls.filter((call) => call.method === 'GET')
  assert.equal(reads.length, 2)
  assert.equal(new URL(reads[0].url).searchParams.get('privateExtendedProperty'), 'studyflowTaskId=' + task.id)
  assert.equal(new URL(reads[1].url).searchParams.get('pageToken'), 'page-two')
  assert.ok(fixture.calls.some((call) => call.method === 'DELETE' && call.url.endsWith('/recovered-event')))
  assert.ok(fixture.calls.some((call) => call.method === 'DELETE' && call.url.endsWith('/recovered-session')))
})

test('already missing or deleted events do not prevent deletion retries', async () => {
  const fixture = await calendarFixture({ respond: (call, count) => call.method === 'DELETE' ? (count % 2 ? 410 : 404) : 200 })
  await fixture.module.connectGoogleCalendar()
  await assert.doesNotReject(fixture.module.deleteTaskCalendarEvents({ ...task, googleEventId: 'gone' }, 'user-a'))
})

test('deletion errors are propagated and the task is retained for retry', async () => {
  const fixture = await calendarFixture({ respond: (call) => call.method === 'DELETE' ? 500 : 200 })
  await fixture.module.connectGoogleCalendar()
  await assert.rejects(fixture.module.deleteTaskCalendarEvents(task, 'user-a'), { status: 500 })
})

test('a pending deletion is selected even when its existing event was fully synced', () => {
  const deleting = { ...task, googleEventId: 'saved', taskCalendarSync: 'synced', taskCalendarFingerprint: taskCalendarFingerprint(task), taskCalendarDeleteRequested: true }
  assert.equal(nextTaskForCalendar([deleting]), deleting)
  assert.equal(nextTaskForCalendar([{ ...deleting, taskCalendarSync: 'failed' }]), undefined)
})

test('successful deletion removes only the target task and its suggestions, retaining study history', () => {
  const data = { tasks: [task, { ...task, id: 'keep' }], suggestions: [{ taskId: task.id }, { taskId: 'keep' }], sessions: [{ taskId: task.id, duration: 25 }] }
  const result = finishTaskDeletion(data, task.id)
  assert.deepEqual(result.tasks.map((item) => item.id), ['keep'])
  assert.deepEqual(result.suggestions, [{ taskId: 'keep' }])
  assert.equal(result.sessions, data.sessions)
})


const lesson = { id: 'class-123', title: 'Kelas A', course: 'DCU', day: 1, start: '09:00', end: '10:00' }

test('classes use a weekly recurrence with the correct weekday and Malaysia timezone', async () => {
  const { module } = await calendarFixture()
  const event = module.buildClassEvent(lesson, new Date('2026-12-14T01:00:00Z'))
  assert.equal(event.start.dateTime, '2026-12-14T09:00:00')
  assert.equal(event.end.dateTime, '2026-12-14T10:00:00')
  assert.equal(event.start.timeZone, 'Asia/Kuala_Lumpur')
  assert.deepEqual(event.recurrence, ['RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=26'])
  assert.equal(module.buildClassEvent({ ...lesson, day: 0 }, new Date('2026-12-14T01:00:00Z')).start.dateTime, '2026-12-20T09:00:00')
})

test('class sync creates an event and retry updates the same stable ID', async () => {
  const fixture = await calendarFixture({ respond: (_, count) => count === 2 ? 409 : 200 })
  await fixture.module.connectGoogleCalendar()
  const first = await fixture.module.syncClassEvent(lesson, 'user-a')
  await fixture.module.syncClassEvent(lesson, 'user-a')
  assert.equal(fixture.calls[1].body.id, first.id)
  assert.equal(fixture.calls[2].method, 'PUT')
  assert.ok(fixture.calls[2].url.endsWith(first.id))
})

test('editing a class updates its existing recurring event', async () => {
  const fixture = await calendarFixture()
  await fixture.module.connectGoogleCalendar()
  await fixture.module.syncClassEvent({ ...lesson, start: '11:00', end: '12:00', googleEventId: 'existing-class' }, 'user-a')
  assert.equal(fixture.calls[0].method, 'PUT')
  assert.match(fixture.calls[0].body.start.dateTime, /T11:00:00$/)
  assert.match(fixture.calls[0].body.recurrence[0], /^RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=2[67]$/)
})

test('class deletion deletes the master series and tolerates already deleted events', async () => {
  const fixture = await calendarFixture({ respond: (_, count) => count === 1 ? 204 : 410 })
  await fixture.module.connectGoogleCalendar()
  await fixture.module.deleteClassEvent({ ...lesson, googleEventId: 'existing-class' }, 'user-a')
  assert.equal(fixture.calls.length, 2)
  assert.ok(fixture.calls.every((call) => call.method === 'DELETE'))
  assert.ok(fixture.calls[0].url.endsWith('/existing-class'))
})

test('classes without Calendar access remain pending without background popups', async () => {
  const fixture = await calendarFixture()
  await assert.rejects(fixture.module.syncClassEvent(lesson, 'user-a'), { status: 401 })
  assert.equal(fixture.prompts, 0)
  assert.equal(fixture.calls.length, 0)
})

test('invalid OCR time intervals are rejected before an API call', async () => {
  const fixture = await calendarFixture()
  await fixture.module.connectGoogleCalendar()
  await assert.rejects(fixture.module.syncClassEvent({ ...lesson, start: '25:00' }, 'user-a'), /Semak nama/)
  await assert.rejects(fixture.module.syncClassEvent({ ...lesson, end: '08:00' }, 'user-a'), /Semak nama/)
  assert.equal(fixture.calls.length, 0)
})

test('existing imported classes are selected automatically; edited and deleted classes are queued', () => {
  assert.equal(nextClassForCalendar([lesson]), lesson)
  const synced = { ...lesson, googleEventId: 'class-event', calendarSync: 'synced', calendarFingerprint: classFingerprint(lesson) }
  assert.equal(nextClassForCalendar([synced]), undefined)
  const edited = { ...synced, start: '09:30' }
  assert.equal(nextClassForCalendar([edited]), edited)
  const deleting = { ...synced, calendarDeleteRequested: true }
  assert.equal(nextClassForCalendar([deleting]), deleting)
  assert.equal(nextClassForCalendar([{ ...deleting, calendarSync: 'failed' }]), undefined)
})


test('class period is fixed to six calendar months and survives edits and later syncs', () => {
  const range = classCalendarRange(lesson, new Date('2026-12-14T01:00:00Z'))
  assert.deepEqual(range, { calendarStartDate: '2026-12-14', calendarEndDate: '2027-06-13' })
  assert.deepEqual(classCalendarRange({ ...lesson, ...range, day: 2 }, new Date('2027-08-01')), range)
  assert.equal(classCalendarRange({ calendarStartDate: '2026-08-31' }).calendarEndDate, '2027-02-27')
  assert.equal(classCalendarRange({ calendarStartDate: '2023-08-31' }).calendarEndDate, '2024-02-28')
  assert.equal(classCalendarRange({ ...range, calendarEndDate: '2030-12-31' }).calendarEndDate, '2027-06-13')
  // UTC Sunday is already Monday in Malaysia.
  assert.equal(classCalendarRange(lesson, new Date('2026-12-13T17:00:00Z')).calendarStartDate, '2026-12-14')
})

test('each weekday including early Tuesday stops before the six-month boundary', async () => {
  const { module } = await calendarFixture()
  const range = classCalendarRange(lesson, new Date('2026-12-14T01:00:00Z'))
  for (let weekday = 0; weekday < 7; weekday++) {
    const bounded = { ...lesson, ...range, day: weekday, start: '01:00', end: '02:00' }
    const event = module.buildClassEvent(bounded, new Date('2028-01-01'))
    const count = Number(event.recurrence[0].match(/COUNT=(\d+)/)[1])
    const last = new Date(event.start.dateTime.slice(0, 10))
    last.setUTCDate(last.getUTCDate() + (count - 1) * 7)
    assert.ok(last.toISOString().slice(0, 10) <= range.calendarEndDate)
    last.setUTCDate(last.getUTCDate() + 7)
    assert.ok(last.toISOString().slice(0, 10) > range.calendarEndDate)
  }
})

test('previous endless series is queued and updated in place with a bounded recurrence', async () => {
  const legacy = { ...lesson, googleEventId: 'old-endless-series', calendarSync: 'synced', calendarFingerprint: JSON.stringify([lesson.title, lesson.course, lesson.day, lesson.start, lesson.end, 'Asia/Kuala_Lumpur']) }
  assert.equal(nextClassForCalendar([legacy]), legacy)
  const fixture = await calendarFixture()
  await fixture.module.connectGoogleCalendar()
  const range = classCalendarRange(legacy, new Date('2026-12-14T01:00:00Z'))
  const bounded = { ...legacy, ...range }
  await fixture.module.syncClassEvent(bounded, 'user-a')
  assert.equal(fixture.calls.length, 1)
  assert.ok(fixture.calls[0].url.endsWith('/old-endless-series'))
  assert.equal(fixture.calls[0].method, 'PUT')
  assert.deepEqual(fixture.calls[0].body.recurrence, ['RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=26'])
  assert.equal(nextClassForCalendar([{ ...bounded, calendarFingerprint: classFingerprint(bounded) }]), undefined)
})
