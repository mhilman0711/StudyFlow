const dateText = (date) => date.toISOString().slice(0, 10)
const validDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && Number.isFinite(Date.parse(value)) && dateText(new Date(value)) === value

// Persist this range once: edits and retries must never restart the six-month period.
export function classCalendarRange(lesson, now = new Date()) {
  let start = lesson.calendarStartDate
  if (!validDate(start)) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: lesson.timeZone || 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(({ type, value }) => [type, value]))
    const monday = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)))
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
    start = dateText(monday)
  }
  const first = new Date(start)
  const boundary = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 6, 1))
  const lastDay = new Date(Date.UTC(boundary.getUTCFullYear(), boundary.getUTCMonth() + 1, 0)).getUTCDate()
  boundary.setUTCDate(Math.min(first.getUTCDate(), lastDay))
  boundary.setUTCDate(boundary.getUTCDate() - 1)
  const maximumEnd = dateText(boundary)
  const end = validDate(lesson.calendarEndDate) && lesson.calendarEndDate >= start && lesson.calendarEndDate <= maximumEnd ? lesson.calendarEndDate : maximumEnd
  return { calendarStartDate: start, calendarEndDate: end }
}

export const classFingerprint = (lesson) => JSON.stringify(['six-month-v1', lesson.title, lesson.course, lesson.day, lesson.start, lesson.end, lesson.timeZone || 'Asia/Kuala_Lumpur', lesson.calendarStartDate, lesson.calendarEndDate])
export const nextClassForCalendar = (classes) => classes.find((lesson) => lesson.calendarSync !== 'failed' && (
  lesson.calendarDeleteRequested || !lesson.googleEventId || lesson.calendarSync === 'pending' || lesson.calendarSync === 'syncing' || lesson.calendarFingerprint !== classFingerprint(lesson)
))
