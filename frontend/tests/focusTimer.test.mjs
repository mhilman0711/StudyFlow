import test from 'node:test'
import assert from 'node:assert/strict'
import { focusTimerReducer as reduce, initialFocusTimer, validFocusMinutes } from '../src/lib/focusTimer.js'

test('custom minutes determine countdown and completed duration', () => {
  let timer = reduce(initialFocusTimer, { type: 'duration', value: '1' })
  timer = reduce(timer, { type: 'toggle' })
  for (let second = 0; second < 60; second++) timer = reduce(timer, { type: 'tick' })
  assert.deepEqual(timer, { minutes: 1, seconds: 0, running: false })
  assert.equal(reduce(timer, { type: 'tick' }), timer)
})

test('pause and resume preserve time; reset returns to custom minutes', () => {
  let timer = reduce(initialFocusTimer, { type: 'duration', value: '45' })
  timer = reduce(timer, { type: 'toggle' })
  timer = reduce(timer, { type: 'tick' })
  timer = reduce(timer, { type: 'toggle' })
  assert.equal(timer.seconds, 2699)
  assert.equal(reduce(timer, { type: 'tick' }), timer)
  timer = reduce(timer, { type: 'toggle' })
  assert.equal(reduce(timer, { type: 'tick' }).seconds, 2698)
  assert.deepEqual(reduce(timer, { type: 'reset' }), { minutes: 45, seconds: 2700, running: false })
})

test('editing paused duration resets countdown; running sessions reject edits', () => {
  const running = { minutes: 45, seconds: 1500, running: true }
  assert.equal(reduce(running, { type: 'duration', value: 60 }), running)
  assert.deepEqual(reduce({ ...running, running: false }, { type: 'duration', value: 60 }), { minutes: 60, seconds: 3600, running: false })
})

test('empty, fractional and out-of-range durations cannot replace timer', () => {
  for (const value of ['', ' ', 'abc', 0, -1, 241, 1.5, Infinity]) {
    assert.equal(validFocusMinutes(value), false)
    assert.equal(reduce(initialFocusTimer, { type: 'duration', value }), initialFocusTimer)
  }
  assert.equal(validFocusMinutes(1), true)
  assert.equal(validFocusMinutes(240), true)
})
