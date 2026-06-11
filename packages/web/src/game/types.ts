export type ObstacleKind = 'block' | 'wall' | 'rotor'

export interface Obstacle {
  kind: ObstacleKind
  /** 占有レーンの開始位置。rotor は小数のまま回転する */
  laneStart: number
  /** 占有レーン数（laneStart から連続、mod LANE_COUNT） */
  width: number
  /** コース上の位置（メートル） */
  dist: number
  depth: number
  /** レーン/秒。rotor のみ非ゼロ */
  rotSpeed: number
  passed: boolean
}

export interface Orb {
  lane: number
  dist: number
  taken: boolean
  missed: boolean
}

export interface PatternResult {
  obstacles: Obstacle[]
  orbs: Orb[]
  /** このパターンが消費するコース長（次のスポーン位置までの距離） */
  length: number
}

export type SpawnFn = (
  dist: number,
  difficulty: number,
  rnd: () => number,
) => PatternResult
