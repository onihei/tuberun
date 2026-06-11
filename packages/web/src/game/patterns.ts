import { LANE_COUNT, OBSTACLE_DEPTH } from './constants'
import type { Obstacle, ObstacleKind, Orb, PatternResult } from './types'

export const wrapLane = (l: number): number =>
  ((l % LANE_COUNT) + LANE_COUNT) % LANE_COUNT

function block(
  laneStart: number,
  width: number,
  dist: number,
  kind: ObstacleKind = 'block',
  rotSpeed = 0,
): Obstacle {
  return {
    kind,
    laneStart: kind === 'rotor' ? laneStart : wrapLane(Math.round(laneStart)),
    width,
    dist,
    depth: OBSTACLE_DEPTH,
    rotSpeed,
    passed: false,
  }
}

function orbLine(lane: number, start: number, count: number, spacing = 3): Orb[] {
  return Array.from({ length: count }, (_, i) => ({
    lane: wrapLane(lane),
    dist: start + i * spacing,
    taken: false,
    missed: false,
  }))
}

const pickLane = (rnd: () => number): number => Math.floor(rnd() * LANE_COUNT)

/** 単発ブロック1〜2個。空きレーンにオーブの誘導ライン付き */
function patternSingle(dist: number, difficulty: number, rnd: () => number): PatternResult {
  const lane = pickLane(rnd)
  const width = 1 + Math.round(rnd() * 1.4)
  const obstacles = [block(lane, width, dist)]
  if (difficulty > 0.35 && rnd() < 0.6) {
    obstacles.push(block(lane + width + 2 + Math.floor(rnd() * 2), 2, dist))
  }
  const freeLane = lane + width + 1
  return {
    obstacles,
    orbs: orbLine(freeLane, dist - 4, 4),
    length: 30 - difficulty * 10 + rnd() * 8,
  }
}

/** 壁（隙間2〜3レーン）。隙間へオーブで誘導する */
function patternWall(dist: number, difficulty: number, rnd: () => number): PatternResult {
  const gapWidth = difficulty < 0.4 ? 3 : 2
  const gapStart = pickLane(rnd)
  const wall = block(gapStart + gapWidth, LANE_COUNT - gapWidth, dist, 'wall')
  const gapCenter = gapStart + Math.floor(gapWidth / 2)
  return {
    obstacles: [wall],
    orbs: orbLine(gapCenter, dist - 7, 4, 3),
    length: 34 - difficulty * 12 + rnd() * 8,
  }
}

/** 壁3連、隙間が2レーンずつずれていくスラローム */
function patternSlalom(dist: number, difficulty: number, rnd: () => number): PatternResult {
  const gapWidth = difficulty < 0.6 ? 3 : 2
  const shift = rnd() < 0.5 ? -2 : 2
  const spacing = 20 - difficulty * 3
  const gapStart = pickLane(rnd)
  const obstacles: Obstacle[] = []
  const orbs: Orb[] = []
  for (let i = 0; i < 3; i++) {
    const g = gapStart + shift * i
    obstacles.push(block(g + gapWidth, LANE_COUNT - gapWidth, dist + spacing * i, 'wall'))
    orbs.push(...orbLine(g + Math.floor(gapWidth / 2), dist + spacing * i - 3, 2, 2.5))
  }
  return { obstacles, orbs, length: spacing * 2 + 30 - difficulty * 8 }
}

/** 回転バー。接近しながらレーンが流れる */
function patternRotor(dist: number, difficulty: number, rnd: () => number): PatternResult {
  const dir = rnd() < 0.5 ? -1 : 1
  const speed = (0.5 + difficulty * 0.9) * dir
  const obstacles = [block(pickLane(rnd), 3, dist, 'rotor', speed)]
  if (difficulty > 0.7 && rnd() < 0.5) {
    obstacles.push(block(pickLane(rnd), 3, dist + 16, 'rotor', -speed))
  }
  return { obstacles, orbs: [], length: 34 - difficulty * 8 + rnd() * 8 }
}

/** 2連ブロックの千鳥配置 */
function patternStagger(dist: number, difficulty: number, rnd: () => number): PatternResult {
  const lane = pickLane(rnd)
  const width = 2 + Math.round(rnd())
  const offset = 12 - difficulty * 3
  return {
    obstacles: [
      block(lane, width, dist),
      block(lane + 4, width, dist + offset),
    ],
    // lane+3 は width<=3 のとき両ブロックのどちらにも重ならない
    orbs: orbLine(lane + 3, dist + offset / 2, 3),
    length: offset + 26 - difficulty * 8 + rnd() * 6,
  }
}

interface WeightedPattern {
  fn: (dist: number, difficulty: number, rnd: () => number) => PatternResult
  weight: (difficulty: number) => number
}

const PATTERNS: WeightedPattern[] = [
  { fn: patternSingle, weight: (d) => 1.0 - d * 0.4 },
  { fn: patternWall, weight: () => 1.0 },
  { fn: patternStagger, weight: (d) => 0.4 + d * 0.6 },
  { fn: patternSlalom, weight: (d) => (d < 0.2 ? 0 : 0.3 + d * 0.7) },
  { fn: patternRotor, weight: (d) => (d < 0.3 ? 0 : 0.3 + d * 0.8) },
]

export function generatePattern(
  dist: number,
  difficulty: number,
  rnd: () => number = Math.random,
): PatternResult {
  const weights = PATTERNS.map((p) => p.weight(difficulty))
  const total = weights.reduce((a, b) => a + b, 0)
  let roll = rnd() * total
  for (let i = 0; i < PATTERNS.length; i++) {
    roll -= weights[i]
    if (roll <= 0) return PATTERNS[i].fn(dist, difficulty, rnd)
  }
  return patternSingle(dist, difficulty, rnd)
}
