import { rebuildSuggestions } from './planner.js'

// Save reflection and task status together so every view reads the same result.
export function recordStudySession(data, record, { completeTask = false } = {}) {
  const completedTask = completeTask && record.completed && record.taskId
    ? data.tasks.find((task) => task.id === record.taskId && task.status !== 'completed' && !task.taskCalendarDeleteRequested)
    : null
  const tasks = completedTask ? data.tasks.map((task) => task.id === completedTask.id ? {
    ...task, status: 'completed', completedAt: new Date().toISOString(), taskCalendarSync: 'pending', taskSyncError: null,
  } : task) : data.tasks
  return {
    ...data,
    sessions: [record, ...data.sessions],
    tasks,
    suggestions: completedTask ? rebuildSuggestions(tasks, data.availability, data.suggestions, {
      allowOverdue: Boolean(data.planner?.allowOverdue), classes: data.classSchedule || [],
    }) : data.suggestions,
  }
}
