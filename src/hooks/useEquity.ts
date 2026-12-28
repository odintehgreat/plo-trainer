import { useEffect, useMemo, useRef, useState } from 'react'
import { prepareEquity, type Scenario, type EquityInput } from '../engine/scenario'
import type { ActionInference } from '../engine/actionPolicy'
import type { EquityWorkerResponse } from '../engine/workerTypes'
type Result = NonNullable<EquityWorkerResponse['result']>
type Status = { key: string; result?: Result; error?: string; progress?: number; cached?: boolean; cancelled?: boolean }
export function useEquity(scenario: Scenario, trials: number, actionInference?:ActionInference) {
  const { seats, board, deadCards } = scenario
  const preparation = useMemo(() => prepareEquity({ seats, board, deadCards }), [seats, board, deadCards])
  const input = preparation.input
  const key = input ? JSON.stringify([input, trials, actionInference]) : ''
  const cache = useRef(new Map<string, Result>())
  const worker = useRef<Worker | null>(null)
  const sequence = useRef(0)
  const [status, setStatus] = useState<Status | null>(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    if (!key) return
    const [workerInput,workerTrials,workerInference]=JSON.parse(key) as [EquityInput,number,ActionInference|null]
    const hit = cache.current.get(key)
    if (hit) { cache.current.delete(key); cache.current.set(key, hit); setStatus({ key, result: hit, cached: true }); return }
    const id = ++sequence.current
    setStatus({ key })
    let instance: Worker
    try { instance = new Worker(new URL('../engine/equity.worker.ts', import.meta.url), { type: 'module' }) }
    catch (error) { setStatus({ key, error: String(error) }); return }
    worker.current = instance
    instance.onmessage = (event: MessageEvent<EquityWorkerResponse>) => {
      if (worker.current !== instance) return
      const data = event.data
      if (data.ready) { instance.postMessage({ id, ...workerInput, trials:workerTrials, actionInference:workerInference??undefined }); return }
      if (data.id !== id) return
      if (data.progress !== undefined) { setStatus({ key, progress: data.progress }); return }
      if (data.result) {
        cache.current.set(key, data.result)
        if (cache.current.size > 32) cache.current.delete(cache.current.keys().next().value!)
      }
      setStatus({ key, result: data.result, error: data.error })
      instance.terminate(); worker.current = null
    }
    instance.onerror = event => {
      if (worker.current !== instance) return
      setStatus({ key, error: event.message || 'Equity worker failed.' })
      instance.terminate(); worker.current = null
    }
    return () => { instance.terminate(); if (worker.current === instance) worker.current = null }
  }, [key, retry])
  const current = status?.key === key ? status : null
  return {
    result: current?.result, error: current?.error, reason: preparation.reason,
    progress: current?.progress, cached: current?.cached, cancelled: current?.cancelled,
    calculating: !!input && !current?.result && !current?.error && !current?.cancelled,
    cancel: () => { worker.current?.terminate(); worker.current = null; setStatus({ key, cancelled: true }) },
    restart: () => { setStatus(null); setRetry(n => n + 1) },
    unknownCount: input?.players.filter((hand,i) => hand.length === 0 && input.ranges?.[i]==null).length ?? 0,
    partialCount: input?.players.filter((hand,i) => hand.length > 0 && hand.length < 4 && input.ranges?.[i]==null).length ?? 0,
  }
}
