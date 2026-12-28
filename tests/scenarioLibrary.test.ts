import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseLibrary } from '../src/engine/scenarioLibrary.ts'
import { presetScenario } from '../src/engine/scenario.ts'
test('library round trip and rejection of invalid cards', () => {
  const scenario = presetScenario()
  const entry = { id: 'one', name: 'Example', scenario, trials: 30000 }
  assert.deepEqual(parseLibrary(JSON.stringify([entry])), [entry])
  assert.deepEqual(parseLibrary('broken'), [])
  scenario.board[0] = scenario.seats[0].cards[0]
  assert.deepEqual(parseLibrary(JSON.stringify([entry])), [])
})
