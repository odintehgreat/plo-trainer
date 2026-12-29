import { lazy,Suspense,useState } from 'react'
import {parseSession,sessionKey} from './engine/sessionArchive'
import { useIntelligence } from './hooks/useIntelligence'
import { presets } from './engine/presets'
import { ScenarioLibrary } from './components/ScenarioLibrary'
import { PreflopDrills } from './components/PreflopDrills'
import { ManualHandPanel } from './components/ManualHandPanel'
import { BettingPanel } from './components/BettingPanel'
import { StackPanel } from './components/StackPanel'
import { RangePreview } from './components/RangePreview'
import { PreflopPanel } from './components/PreflopPanel'
import { RunoutMatrix } from './components/RunoutMatrix'
import { CardPicker } from './components/CardPicker'
import { PokerTable } from './components/PokerTable'
import { EquityPanel } from './components/EquityPanel'
import { addSeat, assignedCards, clearCards, clearHand, dealNextStreet, MAX_SEATS, MIN_SEATS, moveSeat, position, presetScenario, randomizeHands, removeSeat, seatName, setCard, targetCard, type CardTarget } from './engine/scenario'
import type { CardCode } from './engine/cards'
import { useEquity } from './hooks/useEquity'
import './App.css'

const HandHistoryLab=lazy(()=>import('./components/HandHistoryLab').then(m=>({default:m.HandHistoryLab})))

function App() {
  const [mode,setMode]=useState<'practice'|'sandbox'|'drills'|'histories'>('practice')
  const [scenario, setScenario] = useState(() => {
    // Restore the saved practice roster so per-seat settings remain accessible after reload.
    try { const saved=parseSession(localStorage.getItem(sessionKey)); if(saved)return clearCards(saved.hand.scenario) } catch { /* optional local storage */ }
    return clearCards(presetScenario())
  })
  const [selectedId, setSelectedId] = useState(scenario.heroId)
  const [target, setTarget] = useState<CardTarget | null>(null)
  const [fourColor, setFourColor] = useState(true)
  const [trials, setTrials] = useState(30_000)
  const equity = useEquity(scenario, trials)
  const deadCards = scenario.deadCards ?? []
  const assigned = assignedCards(scenario)
  const selectedHole = scenario.seats.find(seat=>seat.id===selectedId)?.cards.filter((card):card is CardCode=>card!==null)??[]
  const selectedIndex = scenario.seats.findIndex(seat => seat.id === selectedId)
  const boardCount = scenario.board.filter(Boolean).length
  const selectedCard = target ? targetCard(scenario, target) : null
  const [activeDraw, setActiveDraw] = useState<'straight' | 'flush' | 'straight-nut' | 'flush-nut' | null>(null)
  const analysis=useIntelligence(scenario,selectedId)
  const draws=analysis.result?.draws??[]
  const improvements=analysis.result?.improvements??[]
  const blockers=analysis.result?.blockers
  const vulnerability=analysis.result?.vulnerability
  const highlightedDraw = draws.find(draw=>draw.kind===activeDraw || `${draw.kind}-nut`===activeDraw)
  const highlightedOuts = activeDraw?.endsWith('-nut') ? highlightedDraw?.nutOuts : highlightedDraw?.outs

  function chooseTarget(next: CardTarget) {
    setTarget(next)
    if (next.type === 'hole') setSelectedId(next.seatId)
  }

  function chooseCard(card: CardCode) {
    if (!target) return
    const next = setCard(scenario, target, card)
    if (next === scenario && selectedCard !== card) return
    setScenario(next)
    // Advance through an unfinished hand or flop, without overwriting known cards.
    const limit = target.type === 'hole' ? 4 : target.index < 3 ? 3 : target.index + 1
    let following: CardTarget | null = null
    for (let index = target.index + 1; index < limit; index++) {
      const candidate = { ...target, index }
      if (targetCard(next, candidate) === null) { following = candidate; break }
    }
    setTarget(following)
  }

  function addPlayer() {
    const next = addSeat(scenario)
    if (next === scenario) return
    setScenario(next)
    setSelectedId(next.seats[next.seats.length - 1].id)
    setTarget(null)
  }

  function removePlayer() {
    const next = removeSeat(scenario, selectedId)
    if (next === scenario) return
    setScenario(next)
    setSelectedId(next.seats[Math.min(selectedIndex, next.seats.length - 1)].id)
    setTarget(null)
  }

  const [presetIndex, setPresetIndex] = useState(0)
  function loadPreset() {
    setScenario(presets[presetIndex].create())
    setSelectedId(1)
    setTarget(null)
  }

  function selectSeat(id: number) {
    setSelectedId(id)
    setTarget(null)
  }

  const targetName = target?.type === 'hole' ? `${seatName(scenario, target.seatId)} · card ${target.index + 1}` :
    target?.type === 'dead' ? `Dead card ${target.index + 1}` : target?.type === 'board' ? `Board · card ${target.index + 1}` : 'Select a card slot on the table'

  return (
    <main className={`app-shell${fourColor ? ' four-color' : ''}`}>
      <header className="topbar">
        <a className="brand" href="#" aria-label="PLOmetry home"><span className="brand-mark">P</span><span>PLO<span className="brand-light">metry</span></span></a>
        <nav className="control-row" aria-label="Workspace"><button className="text-button" aria-pressed={mode==='practice'} onClick={()=>{setMode('practice');setTarget(null)}}>Practice</button><button className="text-button" aria-pressed={mode==='sandbox'} onClick={()=>setMode('sandbox')}>Equity sandbox</button><button className="text-button" aria-pressed={mode==='drills'} onClick={()=>setMode('drills')}>Preflop drills</button><button className="text-button" aria-pressed={mode==='histories'} onClick={()=>setMode('histories')}>Hand histories</button></nav>
      </header>
      <div className="practice-workspace" hidden={mode!=='practice'}><details className="analysis-section"><summary>Table setup · {scenario.seats.length} players</summary><div className="control-row"><button className="text-button" disabled={scenario.seats.length===MAX_SEATS} onClick={addPlayer}>Add player</button><label>Seat <select value={selectedId} onChange={e=>selectSeat(Number(e.target.value))}>{scenario.seats.map(s=><option key={s.id} value={s.id}>{seatName(scenario,s.id)}</option>)}</select></label><button className="text-button" disabled={scenario.seats.length===MIN_SEATS} onClick={removePlayer}>Remove</button><button className="text-button" onClick={()=>setScenario({...scenario,heroId:selectedId})}>Set hero</button><button className="text-button" onClick={()=>setScenario({...scenario,dealerId:selectedId})}>Set dealer</button></div><StackPanel scenario={scenario} selectedId={selectedId} onChange={setScenario}/><p>Setup changes apply to the next deal.</p></details><ManualHandPanel scenario={scenario} active={mode==='practice'}/></div>
      {mode==='histories'&&<div className="practice-workspace"><Suspense fallback={<p role="status">Loading hand-history lab…</p>}><HandHistoryLab/></Suspense></div>}
      {mode==='drills'&&<div className="practice-workspace"><PreflopDrills fourColor={fourColor}/></div>}
      <div className="workspace" hidden={mode!=='sandbox'}>
        <section className="main-panel">
          <div className="page-heading">
            <div><h1>Equity sandbox</h1><p>Build a table, choose cards and compare showdown equity.</p></div>
            <div><select aria-label="Educational preset" value={presetIndex} onChange={event => setPresetIndex(Number(event.target.value))}>{presets.map((preset,index)=><option key={preset.name} value={index}>{preset.name}</option>)}</select><button className="text-button" type="button" onClick={loadPreset}>Load preset</button><p>{presets[presetIndex].lesson}</p></div>
          </div>
          <section className="table-controls" aria-label="Table configuration">
            <div className="control-row">
              <strong>Players <span className="seat-count">{scenario.seats.length}/10</span></strong>
              <button className="text-button" type="button" disabled={scenario.seats.length === MAX_SEATS || (scenario.seats.length + 1) * 4 + 5 + deadCards.length > 52} onClick={addPlayer}>+ Add player</button>
              <button className="text-button" type="button" onClick={() => { setScenario(randomizeHands(scenario)); setTarget(null) }}>Randomize all hands</button>
              <button className="text-button" type="button" onClick={() => { setScenario(clearCards(scenario)); setTarget(null) }}>Clear cards</button>
            </div>
            <div className="control-row">
              <label className="seat-select">Edit seat
                <select value={selectedId} onChange={event => selectSeat(Number(event.target.value))}>
                  {scenario.seats.map((seat, index) => <option key={seat.id} value={seat.id}>{`${index + 1} · ${seatName(scenario, seat.id)} · ${position(scenario, seat.id)}`}</option>)}
                </select>
              </label>
              <button className="text-button" type="button" disabled={selectedId === scenario.heroId} onClick={() => setScenario({ ...scenario, heroId: selectedId })}>Set hero</button>
              <button className="text-button" type="button" disabled={selectedId === scenario.dealerId} onClick={() => setScenario({ ...scenario, dealerId: selectedId })}>Set dealer</button>
              <button className="text-button" type="button" disabled={selectedIndex === 0} onClick={() => setScenario(moveSeat(scenario, selectedId, -1))} aria-label="Move seat earlier">←</button>
              <button className="text-button" type="button" disabled={selectedIndex === scenario.seats.length - 1} onClick={() => setScenario(moveSeat(scenario, selectedId, 1))} aria-label="Move seat later">→</button>
              <button className="text-button" type="button" onClick={removePlayer} disabled={scenario.seats.length === MIN_SEATS}>Remove</button>
            </div>
            <div className="control-row">
              <button className="text-button" type="button" onClick={() => { setScenario(randomizeHands(scenario, selectedId)); setTarget(null) }}>Randomize selected hand</button>
              <button className="text-button" type="button" onClick={() => { setScenario(clearHand(scenario, selectedId)); setTarget(null) }}>Make selected hand random</button>
              <button className="text-button" type="button" disabled={boardCount === 5} onClick={() => { setScenario(dealNextStreet(scenario)); setTarget(null) }}>Deal {boardCount < 3 ? 'flop' : boardCount === 3 ? 'turn' : 'river'}</button>
              <button className="text-button" type="button" disabled={boardCount === 0} onClick={() => { setScenario({ ...scenario, board: Array(5).fill(null) }); setTarget(null) }}>Clear board</button>
            </div>
          </section>
          <PokerTable scenario={scenario} fourColor={fourColor} target={target} selectedId={selectedId} intelligence={analysis.result?.board??null} drawCards={highlightedDraw ? [...highlightedDraw.hole,...highlightedDraw.board] : undefined} onTarget={chooseTarget} onSelectSeat={selectSeat} />
          <EquityPanel scenario={scenario} {...equity} />
          <StackPanel scenario={scenario} selectedId={selectedId} onChange={setScenario}/>
          <BettingPanel key={JSON.stringify([scenario.dealerId,scenario.blinds,scenario.seats.map(s=>[s.id,s.stack])])} scenario={scenario}/>
          {selectedHole.length===4 && <details className="analysis-section" open={boardCount===0}><summary>{seatName(scenario,selectedId)} · Starting hand structure</summary><PreflopPanel hole={selectedHole}/></details>}
          <details className="analysis-section"><summary>{seatName(scenario,selectedId)} · Range builder</summary><RangePreview key={selectedId} position={position(scenario,selectedId)} blocked={assigned.filter(card=>!selectedHole.includes(card))} fixed={selectedHole} rules={scenario.seats.find(seat=>seat.id===selectedId)?.range} onChange={range=>setScenario(current=>({...current,seats:current.seats.map(seat=>seat.id===selectedId?{...seat,range}:seat)}))}/></details>
          {analysis.pending && <p role="status">Analyzing hands and draws…</p>}
          {analysis.error && <p role="alert">{analysis.error}</p>}
          {blockers && <details className="analysis-section"><summary>Nut blockers</summary>
            <strong>Nut blockers · {blockers.category}</strong>
            <p>{blockers.removed} of {blockers.total} strongest possible two-card combinations blocked by the selected hand.</p>
            {blockers.cards.map(item=><p key={item.card}>{item.card}: blocks {item.count} combinations</p>)}
            <p>Other assigned and dead cards are excluded before measuring removal. Individual counts may overlap; two-card combinations are not four-card range frequencies.</p>
          </details>}
          {vulnerability && vulnerability.total>0 && <details className="analysis-section"><summary>River vulnerability</summary>
            <strong>Current lead · river vulnerability</strong>
            <p>Retains outright lead: {(100*vulnerability.ahead/vulnerability.total).toFixed(1)}% · Ties: {(100*vulnerability.tied/vulnerability.total).toFixed(1)}% · Loses: {(100*vulnerability.behind/vulnerability.total).toFixed(1)}%</p>
            <p>Exact enumeration of {vulnerability.total} remaining board runouts against fully known opponents. A tie also ends the outright lead.</p>
          </details>}
          {!!analysis.result?.runouts.length && <details className="analysis-section"><summary>Next-card outcome matrix</summary><RunoutMatrix key={JSON.stringify([scenario,selectedId])} runouts={analysis.result.runouts} onApply={card=>{setScenario(setCard(scenario,{type:'board',index:boardCount},card));setTarget(null)}} /></details>}
          {improvements.length>0 && <details className="analysis-section"><summary>Redraws and backdoors</summary>
            <strong>{seatName(scenario,selectedId)} · Hand improvements</strong>
            {improvements.map(item=><p key={item.label}>{item.label}: {item.count}/{item.total} ({(100*item.count/item.total).toFixed(1)}%)</p>)}
            <p>Runner-runner counts unordered turn/river pairs where neither card alone reaches the target category. Improvements are not necessarily winning hands.</p>
          </details>}
          {draws.length>0 && <details className="analysis-section"><summary>Draw analysis</summary>
            <strong>{seatName(scenario,selectedId)} · Next-card draws</strong>
            <div className="control-row">{draws.map(draw=><button key={draw.kind} className="text-button" type="button" aria-pressed={activeDraw===draw.kind} onClick={()=>setActiveDraw(draw.kind)} onMouseEnter={()=>setActiveDraw(draw.kind)}>{draw.label} · {draw.outs.length}/{draw.availableCount} ({(100*draw.outs.length/draw.availableCount).toFixed(1)}%)</button>)}
            {draws.filter(draw=>draw.nutOuts.length>0).map(draw=><button key={`${draw.kind}-nut`} className="text-button" type="button" aria-pressed={activeDraw===`${draw.kind}-nut`} onClick={()=>setActiveDraw(draw.kind==='straight'?'straight-nut':'flush-nut')}>{draw.kind==='straight'?'Straight':'Flush'} completions to board nuts · {draw.nutOuts.length}/{draw.availableCount} ({(100*draw.nutOuts.length/draw.availableCount).toFixed(1)}%)</button>)}
            <button className="text-button" onClick={()=>setActiveDraw(null)}>Clear highlight</button></div>
            {highlightedDraw && <p>{highlightedDraw.label}: {highlightedOuts?.join(' ')}. {(['ahead','tied','behind','uncertain'] as const).map(outcome=>outcome+': '+(analysis.result?.runouts.filter(r=>highlightedOuts?.includes(r.card)&&r.outcome===outcome).length??0)).join(' · ')}. Highlighted cards show contributing combinations and available completions.</p>}
            <p>Next-card probabilities assume uniform unknown cards. Nut completions make the theoretical board nuts on the next street, not necessarily at showdown. Draws can overlap; known cards and dead cards are excluded.</p>
          </details>}
          <section className="table-controls" aria-label="Dead cards and calculation settings">
            <div className="control-row"><strong>Dead cards ({deadCards.length})</strong>
              {deadCards.map((card, index) => <button key={card} type="button" className="text-button" onClick={() => chooseTarget({ type: 'dead', index })}>{card}</button>)}
              <button type="button" className="text-button" disabled={deadCards.length >= 47 - 4 * scenario.seats.length} onClick={() => chooseTarget({ type: 'dead', index: deadCards.length })}>+ Dead card</button>
              <button type="button" className="text-button" disabled={!deadCards.length} onClick={() => { setScenario({ ...scenario, deadCards: [] }); setTarget(null) }}>Clear dead cards</button>
            </div>
            <div className="control-row"><label className="seat-select">Simulation quality <select value={trials} onChange={event => setTrials(Number(event.target.value))}><option value={5000}>Fast · 5,000</option><option value={30000}>Standard · 30,000</option><option value={100000}>High precision · 100,000</option></select></label></div>
          </section>
          <ScenarioLibrary scenario={scenario} trials={trials} onLoad={entry => { setScenario(entry.scenario); setTrials(entry.trials); setSelectedId(entry.scenario.heroId); setTarget(null) }} />
        </section>
        <aside className={`sidebar${target ? ' picker-open' : ''}`} aria-label="Card selection">
          <div className="sidebar-heading">
            <h2>Card picker</h2>
            {target && <button className="text-button" type="button" onClick={() => setTarget(null)}>Done</button>}
          </div>
          <div className="active-target">
            <span className={`target-indicator${target ? ' target-active' : ''}`} />
            <span>{targetName}</span>
            {target && selectedCard && <button className="text-button clear-slot" type="button" onClick={() => { setScenario(setCard(scenario, target, null)); setTarget(null) }}>Clear</button>}
          </div>
          <CardPicker blockedCards={assigned} allowedCard={selectedCard} fourColor={fourColor} onChoose={chooseCard} enabled={target !== null} highlightedCards={highlightedOuts} />
          <div className="picker-footer">
            <div><strong>{52 - assigned.length}</strong><span> cards unassigned</span></div>
            <button className={`toggle-control${fourColor ? ' toggle-on' : ''}`} type="button" role="switch" aria-checked={fourColor} onClick={() => setFourColor(current => !current)}><span className="toggle-track"><i /></span><span>4-color deck</span></button>
          </div>
          <div className="picker-hint">PLO uses exactly two hole cards and three board cards.</div>
        </aside>
      </div>
    </main>
  )
}

export default App
