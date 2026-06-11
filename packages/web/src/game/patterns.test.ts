import { describe, expect, it } from 'vitest'
import { LANE_COUNT } from './constants'
import { generatePattern, wrapLane } from './patterns'
import { laneCovered } from './runtime'
import type { Obstacle } from './types'

function seededRnd(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

/** 同じ dist 帯に重なる障害物群が全レーンを塞いでいないこと */
function hasEscapeLane(obstacles: Obstacle[], at: number): boolean {
  const overlapping = obstacles.filter(
    (o) => at >= o.dist - 0.01 && at <= o.dist + o.depth + 0.01,
  )
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (overlapping.every((o) => !laneCovered(o, lane))) return true
  }
  return false
}

describe('generatePattern', () => {
  it('always leaves at least one free lane at every obstacle depth', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rnd = seededRnd(seed)
      const difficulty = (seed % 11) / 10
      const p = generatePattern(100, difficulty, rnd)
      for (const o of p.obstacles) {
        expect(hasEscapeLane(p.obstacles, o.dist + 0.1)).toBe(true)
      }
    }
  })

  it('returns positive length and sane obstacle shapes', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rnd = seededRnd(seed * 7919)
      const p = generatePattern(50, 1, rnd)
      expect(p.length).toBeGreaterThan(0)
      for (const o of p.obstacles) {
        expect(o.width).toBeGreaterThanOrEqual(1)
        expect(o.width).toBeLessThan(LANE_COUNT)
        expect(o.depth).toBeGreaterThan(0)
      }
    }
  })

  it('places orbs on lanes not covered by obstacles at the same depth', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const rnd = seededRnd(seed * 31)
      const p = generatePattern(80, (seed % 6) / 5, rnd)
      for (const orb of p.orbs) {
        const overlapping = p.obstacles.filter(
          (o) =>
            o.rotSpeed === 0 &&
            orb.dist >= o.dist - 0.01 &&
            orb.dist <= o.dist + o.depth + 0.01,
        )
        for (const o of overlapping) {
          expect(laneCovered(o, orb.lane)).toBe(false)
        }
      }
    }
  })
})

describe('wrapLane', () => {
  it('wraps negative and overflow lanes', () => {
    expect(wrapLane(-1)).toBe(LANE_COUNT - 1)
    expect(wrapLane(LANE_COUNT)).toBe(0)
    expect(wrapLane(LANE_COUNT * 3 + 2)).toBe(2)
  })
})
