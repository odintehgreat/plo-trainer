import type { Scenario } from '../engine/scenario'
import { seatName } from '../engine/scenario'
import type { EquityWorkerResponse } from '../engine/workerTypes'

interface Props {
  scenario: Scenario
  result?: EquityWorkerResponse['result']
  calculating: boolean
  error?: string | null
  reason?: string
  unknownCount: number
  partialCount: number
  progress?: number
  cached?: boolean
  cancelled?: boolean
  cancel: () => void
  restart: () => void
}

export function EquityPanel({ scenario, result, calculating, error, reason, unknownCount, partialCount, progress, cached, cancelled, cancel, restart }: Props) {
  return (
    <section className="equity-panel" aria-label="Equity results" aria-live="polite">
      <div className="equity-heading">
        <div><div className="eyebrow">SHOWDOWN EQUITY</div><h2>Equity breakdown</h2></div>
        {result && <span className="exact-tag">{result.equity.exact ? 'EXACT' : 'SIMULATED'}</span>}
      </div>
      {error ? <div className="equity-message error-message">{error} <button className="text-button" onClick={restart}>Retry</button></div>
        : reason ? <div className="equity-message">{reason}</div>
        : cancelled ? <div className="equity-message">Calculation cancelled. <button className="text-button" onClick={restart}>Calculate again</button></div>
        : calculating ? <div className="equity-message">Calculating equity… {progress !== undefined && <span>{Math.floor(progress * 100)}%</span>} <progress aria-label="Calculation progress" max={1} value={progress} /> <button className="text-button" onClick={cancel}>Cancel</button></div>
        : result ? <>
          <div className="equity-results multiway-results">
            {scenario.seats.map((seat, index) => {
              const stats = result.equity.players[index]
              const hero = seat.id === scenario.heroId
              return (
                <div className="equity-player" key={seat.id}>
                  <div className="equity-player-top">
                    <span className={`result-avatar${hero ? ' hero-avatar' : ' villain-result-avatar'}`}>{hero ? 'H' : index + 1}</span>
                    <span>{seatName(scenario, seat.id)}</span>
                    <strong>{(stats.equity * 100).toFixed(1)}%</strong>
                  </div>
                  <div className="equity-track"><span className={hero ? 'hero-fill' : 'villain-fill'} style={{ width: `${stats.equity * 100}%` }} /></div>
                  <small>{(stats.win * 100).toFixed(1)}% win · {(stats.tie * 100).toFixed(1)}% tie</small>
                </div>
              )
            })}
          </div>
          <p className="equity-note">{result.equity.runouts.toLocaleString()} {result.equity.exact ? 'runouts' : 'samples'}{unknownCount > 0 ? ` · ${unknownCount} uniformly random ${unknownCount === 1 ? 'hand' : 'hands'}` : ''}{partialCount > 0 ? ` · ${partialCount} partially known ${partialCount === 1 ? 'hand' : 'hands'} (missing cards sampled uniformly)` : ''} · {cached ? "Cached result" : result.durationMs.toFixed(0) + " ms"}{result.equity.exact ? '' : ` · 95% per-player sampling bound ±${(100 * Math.sqrt(Math.log(40) / (2 * result.equity.runouts))).toFixed(2)} percentage points (conservative)`} · {scenario.seats.some(seat=>seat.range!==undefined)?'Weighted ranges conditioned on non-overlapping cards; uniform board completion.':'Uniform unknown cards.'} Equal pot shares; no betting modeled.</p>
        </> : null}
    </section>
  )
}
