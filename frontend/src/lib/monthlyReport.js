import { reminderClock } from './taskReminders.js'

export const reportMonths = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const reportGroups = [
  { key: 'completed', label: 'Tugasan Selesai', status: 'Selesai' },
  { key: 'incomplete', label: 'Tugasan Belum Selesai', status: 'Belum selesai' },
  { key: 'overdue', label: 'Tugasan Lewat', status: 'Lewat' },
]
export function completionDate(task, previous, now = new Date()) {
  if (task.status !== 'completed') return null
  return previous?.status === 'completed' ? previous.completedAt || null : now.toISOString()
}
const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s
export function monthlyReport(tasks, year, month, now = new Date()) {
  if (!Number.isInteger(year) || year < 1 || year > 9999 || !Number.isInteger(month) || month < 1 || month > 12) throw new Error('Pilih bulan dan tahun yang sah.')
  const prefix = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-`
  const today = reminderClock(now).date
  const groups = { completed: [], incomplete: [], overdue: [] }
  for (const task of tasks) {
    if (!validDate(task.deadline) || !task.deadline.startsWith(prefix)) continue
    // Pending deletions remain real records until the existing deletion succeeds.
    const group = task.status === 'completed' ? 'completed' : task.deadline < today ? 'overdue' : 'incomplete'
    groups[group].push(task)
  }
  for (const list of Object.values(groups)) list.sort((a, b) => a.deadline.localeCompare(b.deadline) || a.title.localeCompare(b.title))
  const completed = groups.completed.length, overdue = groups.overdue.length
  return {
    year, month, label: `${reportMonths[month - 1]} ${year}`, groups,
    total: completed + groups.incomplete.length + overdue, completed,
    incomplete: groups.incomplete.length + overdue, overdue,
    filename: `StudyFlow_Laporan_Tugasan_Bulanan_${reportMonths[month - 1]}_${year}.pdf`,
    generatedAt: now.toISOString(),
  }
}
export function reportDate(value) {
  if (!value) return 'Tidak direkodkan'
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) return 'Tidak direkodkan'
  const date = value.length === 10 ? value : reminderClock(new Date(value)).date
  if (!validDate(date)) return 'Tidak direkodkan'
  return `${Number(date.slice(8, 10))} ${reportMonths[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`
}
