import { rebuildSuggestions, uid } from './planner.js'
import { classCalendarRange } from './classCalendar.js'

const dayNames = ['ahad|sunday|sun', 'isnin|monday|mon|isn', 'selasa|tuesday|tue|sel', 'rabu|wednesday|wed|rab', 'khamis|thursday|thu|kha', 'jumaat|friday|fri|jum', 'sabtu|saturday|sat|sab']
const dayPatterns = dayNames.map((pattern) => new RegExp(`\\b(${pattern})\\b`, 'i'))
const monthNames = ['jan(?:uary|uari)?', 'feb(?:ruary|ruari)?', 'mar(?:ch)?|mac', 'apr(?:il)?', 'may|mei', 'jun(?:e)?', 'jul(?:y|ai)?', 'aug(?:ust)?|ogos|ogo', 'sep(?:tember)?', 'oct(?:ober)?|okt(?:ober)?', 'nov(?:ember)?', 'dec(?:ember)?|dis(?:ember)?']
const datePattern = new RegExp(`\\b(\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/.]\\d{1,2}[/.]\\d{4}|\\d{1,2}\\s+(?:${monthNames.join('|')})\\s+\\d{4})\\b`, 'i')
const timePattern = /\b(\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?|\d{4})\s*[-–—]\s*(\d{1,2}(?:[:.]\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?|\d{4})\b/ig

export function normalizeTime(value) {
  const text = value.toLowerCase().replace(/\s|\./g, (char) => char === '.' ? ':' : '')
  const period = /p:?m:?/.test(text) ? 'pm' : /a:?m:?/.test(text) ? 'am' : ''
  const digits = text.replace(/[apm]/g, '').replace(/:+$/, '')
  let hour, minute
  if (/^\d{4}$/.test(digits)) { hour = Number(digits.slice(0, 2)); minute = Number(digits.slice(2)) }
  else { const parts = digits.split(':'); hour = Number(parts[0]); minute = Number(parts[1] || 0) }
  if (period && (hour < 1 || hour > 12)) return ''
  if (period === 'pm' && hour < 12) hour += 12
  if (period === 'am' && hour === 12) hour = 0
  if (!Number.isInteger(hour) || hour > 23 || hour < 0 || !Number.isInteger(minute) || minute > 59 || minute < 0) return ''
  return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0')
}

export function normalizeDate(value) {
  let year, month, day
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) [year, month, day] = value.split('-').map(Number)
  else if (/^\d{1,2}[/.]\d{1,2}[/.]\d{4}$/.test(value)) [day, month, year] = value.split(/[/.]/).map(Number)
  else {
    const match = value.match(/^(\d{1,2})\s+(.+?)\s+(\d{4})$/)
    if (!match) return ''
    day = Number(match[1]); year = Number(match[3]); month = monthNames.findIndex((pattern) => new RegExp(`^(?:${pattern})$`, 'i').test(match[2])) + 1
  }
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : ''
}

export function timetableKey(item) { return [item.title.trim().toLowerCase(), item.course.trim().toLowerCase(), item.day, item.start, item.end].join('|') }
export function importedTaskKey(item) { return [item.title.trim().toLowerCase(), item.course.trim().toLowerCase(), item.deadline].join('|') }

export function validateClass(item) {
  if (!item.title.trim()) return 'Nama kelas diperlukan.'
  if (!Number.isInteger(Number(item.day)) || Number(item.day) < 0 || Number(item.day) > 6) return 'Pilih hari kelas.'
  if (!/^\d{2}:\d{2}$/.test(item.start) || normalizeTime(item.start) !== item.start || normalizeTime(item.end) !== item.end || !item.end) return 'Masa kelas tidak sah.'
  if (item.end <= item.start) return 'Waktu tamat kelas mesti selepas mula.'
  return ''
}
export function validateImportedTask(item) {
  if (!item.title.trim() || !item.course.trim()) return 'Nama tugasan dan kursus diperlukan.'
  if (!normalizeDate(item.deadline)) return 'Tarikh akhir tidak sah.'
  if (!['low', 'medium', 'high'].includes(item.priority)) return 'Pilih keutamaan.'
  if (!Number.isFinite(Number(item.estimatedHours)) || Number(item.estimatedHours) < 0.5) return 'Anggaran masa minimum ialah 0.5 jam.'
  return ''
}

// Conservative row-based extraction. Anything uncertain remains in raw text for manual review.
export function parseScheduleText(text) {
  const classes = [], tasks = [], unrecognized = []
  let contextDay = -1
  for (const original of text.split(/\r?\n/)) {
    const line = original.replace(/[|]/g, ' ').replace(/\s+/g, ' ').trim()
    if (!line || /^---/.test(line)) continue
    const days = dayPatterns.flatMap((pattern, day) => pattern.test(line) ? [day] : [])
    if (days.length === 1) contextDay = days[0]
    if (days.length > 1) { contextDay = -1; unrecognized.push(line); continue }
    const courseMatch = line.match(/\b[A-Z]{2,6}\s?\d{2,5}[A-Z]?\b/i)
    const course = courseMatch?.[0].replace(/\s/g, '').toUpperCase() || ''
    const ranges = [...line.matchAll(timePattern)]
    if (ranges.length && contextDay >= 0) {
      let title = line.replace(timePattern, '').replace(courseMatch?.[0] || /$^/, '')
      for (const pattern of dayPatterns) title = title.replace(pattern, '')
      title = title.replace(/^[\s:;,\-]+|[\s:;,\-]+$/g, '').trim() || course || 'Kelas'
      for (const range of ranges) {
        const entry = { title, course, day: contextDay, start: normalizeTime(range[1]), end: normalizeTime(range[2]), selected: true, source: original }
        if (!validateClass(entry)) classes.push(entry)
        else unrecognized.push(line)
      }
      continue
    }
    const date = line.match(datePattern)
    if (date && !ranges.length) {
      const deadline = normalizeDate(date[0])
      let title = line.replace(date[0], '').replace(courseMatch?.[0] || /$^/, '').replace(/\b(deadline|due date|tarikh akhir|due)\s*:?/ig, '').replace(/^[\s:;,\-]+|[\s:;,\-]+$/g, '').trim()
      if (deadline && title && !/^\W*(tarikh|date|semester|sesi|session)\b/i.test(title)) {
        tasks.push({ title, course, deadline, priority: 'medium', estimatedHours: 2, selected: true, source: original })
        continue
      }
    }
    if (!(days.length === 1 && line.split(' ').length <= 2)) unrecognized.push(line)
  }
  return { classes: [...new Map(classes.map((item) => [timetableKey(item), item])).values()], tasks: [...new Map(tasks.map((item) => [importedTaskKey(item), item])).values()], unrecognized }
}

export function mergeScheduleImport(current, imported, options = {}) {
  const classes = [...(current.classSchedule || [])]
  const tasks = [...current.tasks]
  const classKeys = new Set(classes.map(timetableKey))
  const taskKeys = new Set(tasks.map(importedTaskKey))
  for (const item of imported.classes) {
    const error = validateClass(item)
    if (error) throw new Error(error)
    const key = timetableKey(item)
    if (classKeys.has(key)) continue
    classes.push({ id: uid(), title: item.title.trim(), course: item.course.trim(), day: Number(item.day), start: item.start, end: item.end, sourceFile: imported.fileName || '', timeZone: 'Asia/Kuala_Lumpur', ...classCalendarRange(item, options.now), calendarSync: 'pending' })
    classKeys.add(key)
  }
  for (const item of imported.tasks) {
    const error = validateImportedTask(item)
    if (error) throw new Error(error)
    const key = importedTaskKey(item)
    if (taskKeys.has(key)) continue
    tasks.push({ id: uid(), title: item.title.trim(), course: item.course.trim(), deadline: item.deadline, priority: item.priority, estimatedHours: Number(item.estimatedHours), status: 'active', taskCalendarSync: 'pending', sourceFile: imported.fileName || '' })
    taskKeys.add(key)
  }
  return {
    ...current, tasks, classSchedule: classes,
    suggestions: rebuildSuggestions(tasks, current.availability, current.suggestions, {
      ...options, classes, allowOverdue: Boolean(current.planner?.allowOverdue),
    }),
  }
}
