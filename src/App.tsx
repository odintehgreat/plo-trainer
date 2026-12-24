import { useEffect, useRef, useState } from 'react'
import type { EvaluatedHand, EquityResult } from 'pi-poker-eval'
import { CardPicker } from './components/CardPicker'
import { PlayingCard } from './components/PlayingCard'
import type { CardCode } from './engine/cards'
import type { EquityWorkerRequest, EquityWorkerResponse } from './engine/workerTypes'
import './App.css'

type Player = 'hero' | 'villain'
type CardTarget =
  | { type: 'hole'; player: Player; index: number }
  | { type: 'board'; index: number }

const preset = {
  hero: ['As', 'Ah', 'Jd', 'Th'] as CardCode[],
  villain: ['9s', '9c', 'Ks', 'Kc'] as CardCode[],
  board: ['9h', '8h', '2d'] as CardCode[],
}

const emptyCards = (length: number) => Array<CardCode | null>(length).fill(null)

function isCompleteHand(cards: (CardCode | null)[]): cards is CardCode[] {
  return cards.length === 4 && cards.every((card) => card !== null)
}

function canCalculate(
  hero: (CardCode | null)[],
  villain: (CardCode | null)[],
  board: (CardCode | null)[],
): boolean {
  const boardCount = board.filter(Boolean).length
  return (
    isCompleteHand(hero) &&
    isCompleteHand(villain) &&
    [0, 3, 4, 5].includes(boardCount)
  )
}

function App() {
  const [hero, setHero] = useState<(CardCode | null)[]>(preset.hero)
  const [villain, setVillain] = useState<(CardCode | null)[]>(preset.villain)
  const [board, setBoard] = useState<(CardCode | null)[]>([
    ...preset.board,
    null,
    null,
  ])
  const [target, setTarget] = useState<CardTarget | null>(null)
  const [fourColor, setFourColor] = useState(false)
  const [calculation, setCalculation] = useState<{
    equity: EquityResult
    hands: EvaluatedHand[]
  } | null>(null)
  const [calculating, setCalculating] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const workerReady = useRef(false)
  const pendingRequest = useRef<EquityWorkerRequest | null>(null)
  const requestId = useRef(0)

  useEffect(() => {
    const worker = new Worker(
      new URL('./engine/equity.worker.ts', import.meta.url),
      { type: 'module' },
    )
    workerRef.current = worker
    worker.onmessage = (event: MessageEvent<EquityWorkerResponse>) => {
      if (event.data.ready) {
        workerReady.current = true
        if (pendingRequest.current) {
          worker.postMessage(pendingRequest.current)
          pendingRequest.current = null
        }
        return
      }
      if (event.data.id !== requestId.current) return
      if (event.data.error) {
        setError(event.data.error)
        setCalculation(null)
        setCalculating(false)
      } else if (event.data.result) {
        setError(null)
        setCalculation(event.data.result)
        setCalculating(false)
      }
    }
    worker.onerror = (event) => {
      setError(event.message || 'The equity worker could not complete the calculation.')
      setCalculation(null)
      setCalculating(false)
    }
    return () => {
      worker.terminate()
      workerRef.current = null
      workerReady.current = false
      pendingRequest.current = null
    }
  }, [])

  useEffect(() => {
    const selectedBoard = board.filter((card): card is CardCode => card !== null)
    const id = ++requestId.current

    if (!canCalculate(hero, villain, board)) {
      pendingRequest.current = null
      return
    }

    const message: EquityWorkerRequest = {
      id,
      hero: hero.filter((card): card is CardCode => card !== null),
      villain: villain.filter((card): card is CardCode => card !== null),
      board: selectedBoard,
    }
    pendingRequest.current = message
    if (workerReady.current) {
      workerRef.current?.postMessage(message)
      pendingRequest.current = null
    }
  }, [hero, villain, board])

  const assignedCards = [...hero, ...villain, ...board].filter(
    (card): card is CardCode => card !== null,
  )
  const boardCount = board.filter(Boolean).length
  const boardIsIncomplete = boardCount > 0 && boardCount < 3
  const handBadges = calculation?.hands ?? []

  function chooseCard(card: CardCode) {
    if (!target) return
    let nextHero = hero
    let nextVillain = villain
    let nextBoard = board
    if (target.type === 'hole') {
      if (target.player === 'hero') {
        nextHero = hero.map((existing, index) =>
          index === target.index ? card : existing,
        )
        setHero(nextHero)
      } else {
        nextVillain = villain.map((existing, index) =>
          index === target.index ? card : existing,
        )
        setVillain(nextVillain)
      }
    } else {
      nextBoard = board.map((existing, index) =>
        index === target.index ? card : existing,
      )
      setBoard(nextBoard)
    }
    setTarget(null)
    setCalculation(null)
    setError(null)
    setCalculating(canCalculate(nextHero, nextVillain, nextBoard))
  }

  function clearSpot() {
    setHero(emptyCards(4))
    setVillain(emptyCards(4))
    setBoard(emptyCards(5))
    setTarget({ type: 'hole', player: 'hero', index: 0 })
    setCalculation(null)
    setError(null)
    setCalculating(false)
  }

  function loadPreset() {
    setHero([...preset.hero])
    setVillain([...preset.villain])
    setBoard([...preset.board, null, null])
    setTarget(null)
    setCalculation(null)
    setError(null)
    setCalculating(true)
  }

  function renderHoleCards(player: Player, cards: (CardCode | null)[]) {
    return (
      <div className="hole-cards">
        {cards.map((card, index) => {
          const isSelected =
            target?.type === 'hole' &&
            target.player === player &&
            target.index === index
          return (
            <PlayingCard
              key={`${player}-${index}`}
              card={card}
              fourColor={fourColor}
              selected={isSelected}
              label={`${player === 'hero' ? 'Hero' : 'Villain'} card ${index + 1}`}
              onClick={() =>
                setTarget({ type: 'hole', player, index })
              }
            />
          )
        })}
      </div>
    )
  }

  return (
    <main className={`app-shell${fourColor ? ' four-color' : ''}`}>
      <header className="topbar">
        <a className="brand" href="#" aria-label="River Lab home">
          <span className="brand-mark">R</span>
          <span>RIVER<span className="brand-light">LAB</span></span>
        </a>
        <div className="topbar-right">
          <span className="status-dot" />
          <span className="topbar-caption">PLO EQUITY SANDBOX</span>
          <span className="topbar-version">PHASE 01</span>
        </div>
      </header>

      <div className="workspace">
        <section className="main-panel">
          <div className="page-heading">
            <div>
              <div className="eyebrow">OMAHA · CASH GAME</div>
              <h1>Equity sandbox</h1>
              <p>Set the cards. See where you stand.</p>
            </div>
            <button className="text-button" type="button" onClick={loadPreset}>
              <span aria-hidden="true">↺</span> Load preset
            </button>
          </div>

          <section className="table-section" aria-label="Poker table">
            <div className="table-meta">
              <span><i className="live-dot" /> HAND SIMULATOR</span>
              <span>OMAHA · POT LIMIT</span>
            </div>

            <div className="felt-table">
              <div className="felt-inner">
                <div className="table-logo">
                  <span className="table-logo-icon">♠</span>
                  <span>RIVER LAB</span>
                  <small>POT LIMIT OMAHA</small>
                </div>

                <div className="seat seat-villain">
                  <div className="seat-label">
                    <span className="seat-avatar">V</span>
                    <span className="seat-name">Villain <small>SEAT 2</small></span>
                    <span className="seat-stack">100 BB</span>
                  </div>
                  {renderHoleCards('villain', villain)}
                  <div className="hand-badge">
                    <span className="badge-dot" />
                    {handBadges[1]?.description ?? 'Waiting for cards'}
                  </div>
                </div>

                <div className="board-area">
                  <div className="board-label">COMMUNITY CARDS</div>
                  <div className="community-cards">
                    {board.map((card, index) => {
                      const isSelected =
                        target?.type === 'board' && target.index === index
                      return (
                        <PlayingCard
                          key={`board-${index}`}
                          card={card}
                          fourColor={fourColor}
                          selected={isSelected}
                          label={`Community card ${index + 1}`}
                          onClick={() => setTarget({ type: 'board', index })}
                          compact
                        />
                      )
                    })}
                  </div>
                  <div className="pot-label">
                    <span className="pot-icon">◈</span>
                    POT <strong>12.5 BB</strong>
                  </div>
                </div>

                <div className="seat seat-hero">
                  <div className="seat-label">
                    <span className="seat-avatar hero-avatar">H</span>
                    <span className="seat-name">Hero <small>SEAT 1</small></span>
                    <span className="seat-stack">100 BB</span>
                  </div>
                  {renderHoleCards('hero', hero)}
                  <div className="hand-badge hero-hand-badge">
                    <span className="badge-dot" />
                    {handBadges[0]?.description ?? 'Waiting for cards'}
                  </div>
                </div>
              </div>
            </div>
            <div className="table-caption">
              <span>Click any card slot, then choose a card below.</span>
              <span>FLOP <b>{boardCount >= 3 ? 'DEALT' : 'NOT DEALT'}</b></span>
            </div>
          </section>

          <section className="equity-panel" aria-label="Equity results">
            <div className="equity-heading">
              <div>
                <div className="eyebrow">HAND VS HAND</div>
                <h2>Equity breakdown</h2>
              </div>
              <span className="exact-tag">
                <span className="live-dot" />
                {calculation?.equity.exact ? 'EXACT' : 'LIVE'}
              </span>
            </div>
            {boardIsIncomplete ? (
              <div className="equity-message">Add the rest of the flop to calculate equity.</div>
            ) : error ? (
              <div className="equity-message error-message">{error}</div>
            ) : calculation ? (
              <div className="equity-results">
                <div className="equity-player">
                  <div className="equity-player-top">
                    <span className="result-avatar">H</span>
                    <span>Hero</span>
                    <strong>{(calculation.equity.players[0].equity * 100).toFixed(1)}%</strong>
                  </div>
                  <div className="equity-track"><span className="hero-fill" style={{ width: `${calculation.equity.players[0].equity * 100}%` }} /></div>
                  <small>{(calculation.equity.players[0].win * 100).toFixed(1)}% win <i>·</i> {(calculation.equity.players[0].tie * 100).toFixed(1)}% tie</small>
                </div>
                <div className="equity-player">
                  <div className="equity-player-top">
                    <span className="result-avatar villain-result-avatar">V</span>
                    <span>Villain</span>
                    <strong>{(calculation.equity.players[1].equity * 100).toFixed(1)}%</strong>
                  </div>
                  <div className="equity-track"><span className="villain-fill" style={{ width: `${calculation.equity.players[1].equity * 100}%` }} /></div>
                  <small>{(calculation.equity.players[1].win * 100).toFixed(1)}% win <i>·</i> {(calculation.equity.players[1].tie * 100).toFixed(1)}% tie</small>
                </div>
                <div className="runout-note">
                  {calculating ? 'Updating…' : `${calculation.equity.runouts.toLocaleString()} runouts`}
                </div>
              </div>
            ) : (
              <div className="equity-message">
                {calculating ? 'Calculating equity…' : 'Fill both four-card hands to calculate equity.'}
              </div>
            )}
          </section>
        </section>

        <aside className="sidebar">
          <div className="sidebar-heading">
            <div>
              <div className="eyebrow">BUILD YOUR SPOT</div>
              <h2>Card picker</h2>
            </div>
            <button className="reset-button" type="button" onClick={clearSpot} aria-label="Clear all cards">↺</button>
          </div>

          <div className="active-target">
            <span className={`target-indicator${target ? ' target-active' : ''}`} />
            {target ? (
              <span>Placing card in <strong>
                {target.type === 'board'
                  ? `Board ${target.index + 1}`
                  : `${target.player === 'hero' ? 'Hero' : 'Villain'} ${target.index + 1}`}
              </strong></span>
            ) : <span>Select a card slot on the table</span>}
          </div>

          <CardPicker
            blockedCards={assignedCards}
            allowedCard={target?.type === 'hole'
              ? (target.player === 'hero' ? hero[target.index] : villain[target.index])
              : target?.type === 'board' ? board[target.index] : null}
            fourColor={fourColor}
            onChoose={chooseCard}
          />

          <div className="picker-footer">
            <div>
              <strong>{52 - assignedCards.length}</strong>
              <span> cards remaining</span>
            </div>
            <button
              className={`toggle-control${fourColor ? ' toggle-on' : ''}`}
              type="button"
              role="switch"
              aria-checked={fourColor}
              onClick={() => setFourColor((current) => !current)}
            >
              <span className="toggle-track"><i /></span>
              <span>4-color deck</span>
            </button>
          </div>

          <div className="picker-hint">
            <span className="hint-icon">i</span>
            PLO hands use exactly 2 hole cards and 3 board cards.
          </div>
        </aside>
      </div>

      <footer className="app-footer">
        <span>RIVER LAB <i>·</i> PLO EQUITY SANDBOX</span>
        <span>POWERED BY PI-POKER-EVAL</span>
      </footer>
    </main>
  )
}

export default App
