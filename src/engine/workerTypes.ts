import type { EvaluatedHand, EquityResult } from 'pi-poker-eval'
import type { ActionInference } from './actionPolicy'
import type { EquityInput } from './scenario'

export interface EquityWorkerRequest extends EquityInput {
  id: number
  trials: number
  actionInference?: ActionInference
}

export interface EquityWorkerResponse {
  id: number
  ready?: boolean
  progress?: number
  result?: {
    equity: EquityResult
    durationMs: number
    effectiveSamples?: number
    hands: (EvaluatedHand | null)[]
  }
  error?: string
}
