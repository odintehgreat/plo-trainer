import { useEffect, useMemo, useRef, useState } from 'react'
import { prepareEquity, type Scenario, type EquityInput } from '../engine/scenario'
import type { EquityWorkerRequest, EquityWorkerResponse } from '../engine/workerTypes'

type Pending = { input: EquityInput; message: EquityWorkerRequest }
type Completed = { input: EquityInput; response: EquityWorkerResponse }

export function useEquity(scenario: Scenario, trials: number) {
  const { seats, board, deadCards } = scenario
  const preparation = useMemo(() => prepareEquity({ seats, board, deadCards }), [seats, board, deadCards, trials])
  const input = preparation.input
  const worker = useRef<Worker | null>(null)
  const ready = useRef(false)
  const pending = useRef<Pending | null>(null)
  const active = useRef<Pending | null>(null)
  const id = useRef(0)
  const [completed, setCompleted] = useState<Completed | null>(null)
  const [fatalError, setFatalError] = useState<string | null>(null)

  function dispatchLatest() {
    if (!ready.current || active.current || !pending.current || !worker.current) return
    active.current = pending.current
    pending.current = null
    worker.current.postMessage(active.current.message)
  }

  useEffect(() => {
    const instance = new Worker(new URL('../engine/equity.worker.ts', import.meta.url), { type: 'module' })
    worker.current = instance
    instance.onmessage = (event: MessageEvent<EquityWorkerResponse>) => {
      if (event.data.ready) {
        ready.current = true
        dispatchLatest()
        return
      }
      if (active.current?.message.id !== event.data.id) return
      const request = active.current
      active.current = null
      if (event.data.id === id.current) setCompleted({ input: request.input, response: event.data })
      dispatchLatest()
    }
    instance.onerror = (event) => {
      setFatalError(event.message || 'The equity worker could not complete the calculation.')
      ready.current = false
      active.current = null
      pending.current = null
    }
    return () => {
      instance.terminate()
      worker.current = null
      ready.current = false
      active.current = null
      pending.current = null
    }
  }, [])

  useEffect(() => {
    const newId = ++id.current
    pending.current = input ? { input, message: { id: newId, ...input, trials } } : null
    dispatchLatest()
  }, [input])

  const response = completed?.input === input ? completed?.response : undefined
  return {
    result: response?.result,
    error: fatalError ?? response?.error,
    reason: preparation.reason,
    calculating: !!input && !response && !fatalError,
    unknownCount: input?.players.filter(hand => hand.length === 0).length ?? 0,
    partialCount: input?.players.filter(hand => hand.length > 0 && hand.length < 4).length ?? 0,
  }
}
