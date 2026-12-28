import type { EvaluatedHand, EquityResult } from 'pi-poker-eval'
import type { EquityInput } from './scenario'

export interface EquityWorkerRequest extends EquityInput {
  id: number
  trials: number
}

export interface EquityWorkerResponse {
  id: number
  ready?: boolean
  progress?: number
  result?: {
    equity: EquityResult
    durationMs: number
    hands: (EvaluatedHand | null)[]
  }
  error?: string
}
