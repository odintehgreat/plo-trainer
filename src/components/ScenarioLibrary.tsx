import { useState } from 'react'
import { LIBRARY_KEY, parseLibrary, type SavedScenario } from '../engine/scenarioLibrary'
import type { Scenario } from '../engine/scenario'
export function ScenarioLibrary({ scenario, trials, onLoad }: { scenario: Scenario; trials: number; onLoad: (entry: SavedScenario) => void }) {
  const [entries, setEntries] = useState(() => { try { return parseLibrary(localStorage.getItem(LIBRARY_KEY)) } catch { return [] } })
  const [name, setName] = useState('')
  const [selected, setSelected] = useState('')
  const [error, setError] = useState('')
  const entry = entries.find(item => item.id === selected)
  function persist(next: SavedScenario[]) {
    try { localStorage.setItem(LIBRARY_KEY, JSON.stringify(next)); setEntries(next); setError(''); return true }
    catch { setError('Unable to save to browser storage.'); return false }
  }
  function save(source: Scenario, quality: number, title: string) {
    const item = { id: crypto.randomUUID(), name: title, scenario: structuredClone(source), trials: quality }
    if (persist([...entries, item])) { setSelected(item.id); setName('') }
  }
  return <section className="table-controls" aria-label="Scenario library">
    <div className="control-row"><strong>Scenario library</strong><input aria-label="Scenario name" placeholder="Name this scenario" maxLength={100} value={name} onChange={event => setName(event.target.value)} /><button className="text-button" disabled={!name.trim()} onClick={() => save(scenario, trials, name.trim())}>Save current</button></div>
    <div className="control-row"><select aria-label="Saved scenario" value={selected} onChange={event => setSelected(event.target.value)}><option value="">Choose saved scenario</option>{entries.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
    <button className="text-button" disabled={!entry} onClick={() => entry && onLoad(structuredClone(entry))}>Load</button>
    <button className="text-button" disabled={!entry} onClick={() => entry && save(entry.scenario, entry.trials, (entry.name + ' (copy)').slice(0, 100))}>Duplicate</button>
    <button className="text-button" disabled={!entry} onClick={() => { if (entry && persist(entries.filter(item => item.id !== entry.id))) setSelected('') }}>Delete</button></div>
    {error && <p role="alert">{error}</p>}
  </section>
}
