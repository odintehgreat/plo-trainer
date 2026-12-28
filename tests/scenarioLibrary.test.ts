import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseLibrary, exportLibrary, importLibrary } from '../src/engine/scenarioLibrary.ts'
import { presetScenario } from '../src/engine/scenario.ts'
test('library round trip and rejection of invalid cards', () => {
  const scenario = presetScenario()
  const entry = { id: 'one', name: 'Example', scenario, trials: 30000 }
  assert.deepEqual(parseLibrary(JSON.stringify([entry])), [entry])
  assert.deepEqual(parseLibrary('broken'), [])
  scenario.board[0] = scenario.seats[0].cards[0]
  assert.deepEqual(parseLibrary(JSON.stringify([entry])), [])
})

test('portable library round trip merges without overwriting existing IDs', () => {
  const entry = { id: 'one', name: 'Example', scenario: presetScenario(), trials: 30000 }
  assert.deepEqual(importLibrary(exportLibrary([entry]), [], () => 'two'), [entry])
  assert.deepEqual(importLibrary(exportLibrary([entry]), [entry], () => 'two'), [entry, { ...entry, id: 'two' }])
  assert.throws(() => importLibrary('{"version":2}', [], () => 'two'))
  assert.throws(() => importLibrary(exportLibrary([{ ...entry, trials: 1 }]), [], () => 'two'))
})
