import type { EvaluatedHand, EquityResult } from 'pi-poker-eval'
import type { CardCode } from './cards'

export interface EquityWorkerRequest {
  id: number
  hero: CardCode[]
  villain: CardCode[]
  board: CardCode[]
}

export interface EquityWorkerResponse {
  id: number
  ready?: boolean
  result?: {
    equity: EquityResult
    hands: EvaluatedHand[]
  }
  error?: string
}
