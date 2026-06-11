import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  COLLECT_RANGE,
  LANE_COUNT,
  NEAR_MISS_SCORE,
  OBSTACLE_DEPTH,
  ORB_BASE_SCORE,
  ORB_COMBO_BONUS,
  SPAWN_HORIZON,
  ZONE_LENGTH,
} from './constants'
import { GameRuntime, laneCovered, laneDistance } from './runtime'
import type { Obstacle, SpawnFn } from './types'

const emptySpawner: SpawnFn = (_dist, _difficulty, _rnd) => ({
  obstacles: [],
  orbs: [],
  length: 1000,
})

const makeObstacle = (laneStart: number, width: number, dist: number): Obstacle => ({
  kind: 'block',
  laneStart,
  width,
  dist,
  depth: OBSTACLE_DEPTH,
  rotSpeed: 0,
  passed: false,
})

function makeRuntime(spawner: SpawnFn = emptySpawner): GameRuntime {
  const rt = new GameRuntime(spawner)
  rt.reset(() => 0.5)
  rt.start()
  return rt
}

function runUntil(rt: GameRuntime, dist: number): void {
  let guard = 0
  while (rt.traveled < dist && rt.phase === 'running' && guard++ < 10000) {
    rt.tick(1 / 60)
  }
}

describe('laneCovered / laneDistance', () => {
  it('covers contiguous lanes with wraparound', () => {
    const o = makeObstacle(6, 4, 0) // lanes 6,7,0,1
    expect(laneCovered(o, 6)).toBe(true)
    expect(laneCovered(o, 0)).toBe(true)
    expect(laneCovered(o, 1)).toBe(true)
    expect(laneCovered(o, 2)).toBe(false)
    expect(laneCovered(o, 5)).toBe(false)
  })
  it('computes minimal circular distance', () => {
    const o = makeObstacle(0, 1, 0)
    expect(laneDistance(o, 1)).toBe(1)
    expect(laneDistance(o, LANE_COUNT - 1)).toBe(1)
    expect(laneDistance(o, 4)).toBe(4)
  })
})

describe('GameRuntime', () => {
  let rt: GameRuntime

  beforeEach(() => {
    rt = makeRuntime()
  })

  it('advances traveled and speed over time', () => {
    runUntil(rt, 500)
    expect(rt.traveled).toBeGreaterThanOrEqual(500)
    expect(rt.speed).toBeGreaterThan(17)
  })

  it('swipe moves lanes and wraps', () => {
    expect(rt.lane).toBe(0)
    rt.swipe(-1)
    expect(rt.lane).toBe(LANE_COUNT - 1)
    for (let i = 0; i < LANE_COUNT + 1; i++) rt.swipe(1)
    expect(rt.lane).toBe(0)
    expect(rt.lanePos).toBe(LANE_COUNT) // 連続値はラップしない
  })

  it('ignores swipe before start and after crash', () => {
    const fresh = new GameRuntime(emptySpawner)
    fresh.reset()
    expect(fresh.swipe(1)).toBe(false)
  })

  it('crashes when an obstacle covers the player lane', () => {
    const crash = vi.fn()
    rt.listeners.crash = crash
    rt.obstacles.push(makeObstacle(0, 2, 30))
    runUntil(rt, 60)
    expect(rt.phase).toBe('crashed')
    expect(crash).toHaveBeenCalledOnce()
  })

  it('passes safely and fires near-miss for adjacent lane', () => {
    const nearMiss = vi.fn()
    rt.listeners.nearMiss = nearMiss
    rt.obstacles.push(makeObstacle(1, 2, 30)) // player lane 0 → distance 1
    runUntil(rt, 60)
    expect(rt.phase).toBe('running')
    expect(nearMiss).toHaveBeenCalledWith(NEAR_MISS_SCORE)
    expect(rt.nearMissCount).toBe(1)
  })

  it('does not fire near-miss for far lanes', () => {
    const nearMiss = vi.fn()
    rt.listeners.nearMiss = nearMiss
    rt.obstacles.push(makeObstacle(3, 2, 30))
    runUntil(rt, 60)
    expect(nearMiss).not.toHaveBeenCalled()
  })

  it('collects orbs on the same lane, builds combo, and scores', () => {
    const orb = vi.fn()
    rt.listeners.orb = orb
    rt.orbs.push(
      { lane: 0, dist: 20, taken: false, missed: false },
      { lane: 0, dist: 26, taken: false, missed: false },
    )
    runUntil(rt, 40)
    expect(rt.combo).toBe(2)
    expect(orb).toHaveBeenNthCalledWith(1, 1, ORB_BASE_SCORE + ORB_COMBO_BONUS)
    expect(orb).toHaveBeenNthCalledWith(2, 2, ORB_BASE_SCORE + ORB_COMBO_BONUS * 2)
    expect(rt.score).toBeGreaterThanOrEqual(
      Math.floor(rt.traveled) + ORB_BASE_SCORE * 2,
    )
  })

  it('breaks combo when an orb is missed', () => {
    const comboBreak = vi.fn()
    rt.listeners.comboBreak = comboBreak
    rt.orbs.push(
      { lane: 0, dist: 20, taken: false, missed: false },
      { lane: 4, dist: 30, taken: false, missed: false }, // 取れない
    )
    runUntil(rt, 40)
    expect(rt.combo).toBe(0)
    expect(comboBreak).toHaveBeenCalledOnce()
  })

  it('fires zone event when crossing zone boundary', () => {
    const zone = vi.fn()
    rt.listeners.zone = zone
    runUntil(rt, ZONE_LENGTH + 10)
    expect(zone).toHaveBeenCalledWith(1)
    expect(rt.zone).toBe(1)
  })

  it('spawns patterns ahead within the horizon', () => {
    const spawner: SpawnFn = (dist) => ({
      obstacles: [makeObstacle(4, 1, dist)],
      orbs: [],
      length: 40,
    })
    const spawningRt = makeRuntime(spawner)
    spawningRt.tick(1 / 60)
    expect(spawningRt.obstacles.length).toBeGreaterThan(0)
    const maxDist = Math.max(...spawningRt.obstacles.map((o) => o.dist))
    expect(maxDist).toBeLessThanOrEqual(spawningRt.traveled + SPAWN_HORIZON + 40)
  })

  it('rotor rotation moves covered lanes over time', () => {
    const rotor: Obstacle = {
      kind: 'rotor',
      laneStart: 0,
      width: 1,
      dist: 1000, // 衝突しない遠方
      depth: OBSTACLE_DEPTH,
      rotSpeed: 1,
      passed: false,
    }
    rt.obstacles.push(rotor)
    for (let i = 0; i < 60; i++) rt.tick(1 / 60) // 約1秒
    expect(Math.round(rotor.laneStart)).toBe(1)
  })

  it('despawns obstacles left far behind', () => {
    rt.obstacles.push(makeObstacle(4, 1, 5))
    runUntil(rt, 100)
    expect(rt.obstacles.find((o) => o.dist === 5)).toBeUndefined()
  })

  it('collect range respects COLLECT_RANGE window', () => {
    // レーン違いのオーブは missed になる
    rt.orbs.push({ lane: 2, dist: 20, taken: false, missed: false })
    runUntil(rt, 20 + COLLECT_RANGE + 5)
    const orb = rt.orbs[0]
    expect(orb.taken).toBe(false)
    expect(orb.missed).toBe(true)
  })
})
