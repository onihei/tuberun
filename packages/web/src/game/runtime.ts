import {
  BASE_SPEED,
  COLLECT_RANGE,
  DESPAWN_BEHIND,
  LANE_COUNT,
  MAX_SPEED,
  NEAR_MISS_SCORE,
  ORB_BASE_SCORE,
  ORB_COMBO_BONUS,
  ORB_COMBO_CAP,
  SPAWN_HORIZON,
  SPAWN_START,
  SPEED_RAMP,
  ZONE_LENGTH,
} from './constants'
import { generatePattern, wrapLane } from './patterns'
import type { Obstacle, SpawnFn } from './types'
import type { Orb } from './types'

export type RunPhase = 'idle' | 'countdown' | 'running' | 'crashed'

export interface RuntimeListeners {
  score?: (score: number) => void
  orb?: (combo: number, value: number) => void
  comboBreak?: () => void
  nearMiss?: (bonus: number) => void
  zone?: (zone: number) => void
  crash?: (score: number) => void
}

/** 判定をわずかに甘くして「見た目は当たってないのに死んだ」を防ぐ */
const COVER_MARGIN = 0.15

/**
 * 見た目どおりの連続区間で判定する。障害物セルは
 * [laneStart-0.5, laneStart+width-0.5] の円弧を占有する
 * （rotor の小数 laneStart もそのまま扱える。整数なら従来の整数判定と一致）。
 */
export function laneCovered(o: Obstacle, lane: number): boolean {
  const d = wrapLane(lane - o.laneStart + 0.5 - COVER_MARGIN)
  return d <= o.width - COVER_MARGIN * 2
}

/** プレイヤーレーンから障害物の占有レーン群までの最小円環距離 */
export function laneDistance(o: Obstacle, lane: number): number {
  const start = Math.round(o.laneStart)
  let min = LANE_COUNT
  for (let i = 0; i < o.width; i++) {
    const d = Math.abs(wrapLane(start + i) - lane)
    min = Math.min(min, d, LANE_COUNT - d)
  }
  return min
}

export class GameRuntime {
  phase: RunPhase = 'idle'
  traveled = 0
  speed = BASE_SPEED
  /** 連続整数（ラップしない）。表示側の回転連続性のため */
  lanePos = 0
  zone = 0
  score = 0
  combo = 0
  bestCombo = 0
  orbCount = 0
  nearMissCount = 0
  obstacles: Obstacle[] = []
  orbs: Orb[] = []
  listeners: RuntimeListeners = {}

  private orbScore = 0
  private nextSpawn = SPAWN_START
  private rnd: () => number = Math.random
  private spawner: SpawnFn

  constructor(spawner: SpawnFn = generatePattern) {
    this.spawner = spawner
  }

  get lane(): number {
    return wrapLane(this.lanePos)
  }

  get speed01(): number {
    return (this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)
  }

  get difficulty(): number {
    return Math.min(1, this.traveled / 2600)
  }

  reset(rnd: () => number = Math.random): void {
    this.phase = 'countdown'
    this.traveled = 0
    this.speed = BASE_SPEED
    this.lanePos = 0
    this.zone = 0
    this.score = 0
    this.combo = 0
    this.bestCombo = 0
    this.orbCount = 0
    this.nearMissCount = 0
    this.orbScore = 0
    this.obstacles = []
    this.orbs = []
    this.nextSpawn = SPAWN_START
    this.rnd = rnd
  }

  start(): void {
    if (this.phase === 'countdown') this.phase = 'running'
  }

  swipe(dir: -1 | 1): boolean {
    if (this.phase !== 'running') return false
    this.lanePos += dir
    return true
  }

  tick(dt: number): void {
    if (this.phase !== 'running' || dt <= 0) return

    this.speed =
      BASE_SPEED +
      (MAX_SPEED - BASE_SPEED) * (1 - Math.exp(-this.traveled / SPEED_RAMP))
    const prev = this.traveled
    this.traveled += this.speed * dt

    while (this.nextSpawn < this.traveled + SPAWN_HORIZON) {
      const p = this.spawner(this.nextSpawn, this.difficulty, this.rnd)
      this.obstacles.push(...p.obstacles)
      this.orbs.push(...p.orbs)
      this.nextSpawn += Math.max(12, p.length)
    }

    for (const o of this.obstacles) {
      if (o.rotSpeed !== 0) o.laneStart += o.rotSpeed * dt
    }

    const lane = this.lane
    for (const o of this.obstacles) {
      if (o.passed) continue
      // [prev, traveled] と [dist, dist+depth] の重なりで衝突判定
      if (prev <= o.dist + o.depth && this.traveled >= o.dist) {
        if (laneCovered(o, lane)) {
          this.crash()
          return
        }
      }
      if (this.traveled > o.dist + o.depth) {
        o.passed = true
        if (laneDistance(o, lane) === 1) {
          this.nearMissCount++
          this.orbScore += NEAR_MISS_SCORE
          this.listeners.nearMiss?.(NEAR_MISS_SCORE)
        }
      }
    }

    for (const orb of this.orbs) {
      if (orb.taken || orb.missed) continue
      if (Math.abs(orb.dist - this.traveled) <= COLLECT_RANGE && orb.lane === lane) {
        orb.taken = true
        this.combo++
        this.bestCombo = Math.max(this.bestCombo, this.combo)
        this.orbCount++
        const value =
          ORB_BASE_SCORE + ORB_COMBO_BONUS * Math.min(this.combo, ORB_COMBO_CAP)
        this.orbScore += value
        this.listeners.orb?.(this.combo, value)
      } else if (this.traveled - orb.dist > COLLECT_RANGE) {
        orb.missed = true
        if (this.combo > 0) {
          this.combo = 0
          this.listeners.comboBreak?.()
        }
      }
    }

    this.obstacles = this.obstacles.filter(
      (o) => o.dist + o.depth > this.traveled - DESPAWN_BEHIND,
    )
    this.orbs = this.orbs.filter((o) => o.dist > this.traveled - DESPAWN_BEHIND)

    const z = Math.floor(this.traveled / ZONE_LENGTH)
    if (z !== this.zone) {
      this.zone = z
      this.listeners.zone?.(z)
    }

    const s = Math.floor(this.traveled) + this.orbScore
    if (s !== this.score) {
      this.score = s
      this.listeners.score?.(s)
    }
  }

  private crash(): void {
    this.phase = 'crashed'
    this.listeners.crash?.(this.score)
  }
}

export const runtime = new GameRuntime()
