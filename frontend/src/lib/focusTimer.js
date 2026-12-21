export const validFocusMinutes = (value) => String(value).trim() !== '' && Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 240
export const initialFocusTimer = { minutes: 25, seconds: 1500, running: false }

export function focusTimerReducer(state, action) {
  switch (action.type) {
    case 'duration':
      if (state.running || !validFocusMinutes(action.value)) return state
      return { minutes: Number(action.value), seconds: Number(action.value) * 60, running: false }
    case 'toggle':
      return state.seconds > 0 ? { ...state, running: !state.running } : state
    case 'tick': {
      if (!state.running) return state
      const seconds = Math.max(0, state.seconds - 1)
      return { ...state, seconds, running: seconds > 0 }
    }
    case 'reset':
      return { ...state, seconds: state.minutes * 60, running: false }
    default:
      return state
  }
}
