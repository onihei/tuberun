import type { ScoreEntry } from '@tuberun/shared'
import { create } from 'zustand'
import { getBestScore, getNickname } from '../lib/nickname'

export type View = 'welcome' | 'title' | 'game'
export type Phase = 'countdown' | 'playing' | 'paused' | 'gameover'

export interface BonusPopup {
  seq: number
  text: string
}

interface GameStore {
  view: View
  phase: Phase
  /** リスタートごとに増える。GamePage のカウントダウン effect の依存キー */
  runSeq: number
  name: string | null
  score: number
  combo: number
  zone: number
  best: number
  isNewRecord: boolean
  countdown: number | null
  flashSeq: number
  swipeCount: number
  bonus: BonusPopup | null
  lastRank: number | null
  topScores: ScoreEntry[]

  setView: (view: View) => void
  setName: (name: string) => void
  setPhase: (phase: Phase) => void
  setScore: (score: number) => void
  setCombo: (combo: number) => void
  setZone: (zone: number) => void
  setCountdown: (n: number | null) => void
  setBest: (best: number, isNew: boolean) => void
  setRank: (rank: number | null) => void
  setTopScores: (top: ScoreEntry[]) => void
  flash: () => void
  bumpSwipe: () => void
  pushBonus: (text: string) => void
  startRun: () => void
}

export const useGameStore = create<GameStore>()((set) => ({
  view: 'welcome',
  phase: 'countdown',
  runSeq: 0,
  name: getNickname(),
  score: 0,
  combo: 0,
  zone: 0,
  best: getBestScore(),
  isNewRecord: false,
  countdown: null,
  flashSeq: 0,
  swipeCount: 0,
  bonus: null,
  lastRank: null,
  topScores: [],

  setView: (view) => set({ view }),
  setName: (name) => set({ name }),
  setPhase: (phase) => set({ phase }),
  setScore: (score) => set({ score }),
  setCombo: (combo) => set({ combo }),
  setZone: (zone) => set({ zone }),
  setCountdown: (countdown) => set({ countdown }),
  setBest: (best, isNewRecord) => set({ best, isNewRecord }),
  setRank: (lastRank) => set({ lastRank }),
  setTopScores: (topScores) => set({ topScores }),
  flash: () => set((s) => ({ flashSeq: s.flashSeq + 1 })),
  bumpSwipe: () => set((s) => ({ swipeCount: s.swipeCount + 1 })),
  pushBonus: (text) =>
    set((s) => ({ bonus: { seq: (s.bonus?.seq ?? 0) + 1, text } })),
  startRun: () =>
    set((s) => ({
      runSeq: s.runSeq + 1,
      phase: 'countdown',
      score: 0,
      combo: 0,
      zone: 0,
      isNewRecord: false,
      lastRank: null,
      countdown: null,
      bonus: null,
      flashSeq: 0,
    })),
}))
