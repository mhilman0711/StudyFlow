export function taskCalendarFingerprint(task) {
  const fields = [task.title, task.course, task.deadline, task.priority, task.estimatedHours, task.status]
  // Keep fingerprints for existing tasks unchanged until reminders are configured.
  if (task.reminder !== undefined) fields.push(task.reminder)
  return JSON.stringify(fields)
}

export function nextTaskForCalendar(tasks) {
  return tasks.find((task) => task.taskCalendarSync !== 'failed' && (task.taskCalendarDeleteRequested ||
    task.taskCalendarSync === 'pending' || task.taskCalendarSync === 'syncing' || !task.googleEventId ||
    (task.taskCalendarFingerprint && task.taskCalendarFingerprint !== taskCalendarFingerprint(task))
  ))
}

export function finishTaskDeletion(data, taskId) {
  return {
    ...data,
    tasks: data.tasks.filter((task) => task.id !== taskId),
    suggestions: data.suggestions.filter((item) => item.taskId !== taskId),
  }
}
