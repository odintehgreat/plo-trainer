import { calculateActionEquity } from './actionEquity'
import { calculatePartialEquity } from './partialEquity'
import type { EquityWorkerRequest, EquityWorkerResponse } from './workerTypes'
import evaluatorWasmUrl from 'pi-poker-eval/pi_poker_eval_bg.wasm?url'

const wasmHost = globalThis as typeof globalThis & {
  __piPokerWasmBytes?: ArrayBuffer
}
const wasmResponse = await fetch(evaluatorWasmUrl)
if (!wasmResponse.ok) {
  throw new Error(`Unable to load the poker evaluator (${wasmResponse.status}).`)
}
wasmHost.__piPokerWasmBytes = await wasmResponse.arrayBuffer()

const { equity, evaluate } = await import('pi-poker-eval')

self.postMessage({ id: 0, ready: true } satisfies EquityWorkerResponse)

self.onmessage = (event: MessageEvent<EquityWorkerRequest>) => {
  const { id, players, board, deadCards, ranges, trials, actionInference } = event.data
  let response: EquityWorkerResponse
  try {
    const started = performance.now()
    const requestNumber = id
    const conditioned=actionInference ? calculateActionEquity({players,board,deadCards},actionInference,id,completed=>equity({variant:'PLO',...completed,method:{type:'auto',maxExact:20000,trials:1,seed:id}}),trials,progress=>self.postMessage({id,progress} satisfies EquityWorkerResponse)) : undefined
    const result = conditioned?.equity ?? ((ranges?.some(range=>range!==null) || deadCards?.length || players.some(hand => hand.length > 0 && hand.length < 4))
      ? calculatePartialEquity({ players, board, deadCards, ranges }, id, completed => equity({
        variant: 'PLO', ...completed, method: { type: 'auto', maxExact: 20_000, trials: 1, seed: id },
      }), trials, progress => self.postMessage({ id, progress } satisfies EquityWorkerResponse))
      : equity({
      variant: 'PLO',
      players,
      board,
      method: {
        type: 'auto',
        maxExact: 20_000,
        trials,
        seed: requestNumber,
      },
    })
    )
    response = {
      id,
      result: {
        equity: result,
        effectiveSamples:conditioned?.effectiveSamples,
        durationMs: performance.now() - started,
        hands: players.map(hand => hand.length === 4 ? evaluate('PLO', hand, board) : null),
      },
    }
  } catch (error) {
    response = {
      id,
      error: error instanceof Error ? error.message : 'Equity calculation failed.',
    }
  }
  self.postMessage(response)
}
