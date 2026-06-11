export const LANE_COUNT = 8
export const LANE_STEP = (Math.PI * 2) / LANE_COUNT

export const TUBE_RADIUS = 3
export const TUBE_LENGTH = 260
export const PLAYER_Z = -7
/** チューブ内壁からプレイヤー（と軌道上のオーブ）中心までの距離 */
export const PLAYER_OFFSET = 0.6

export const BASE_SPEED = 17
export const MAX_SPEED = 58
/** speed = BASE + (MAX-BASE) * (1 - exp(-traveled / SPEED_RAMP)) */
export const SPEED_RAMP = 1600

export const SPAWN_START = 70
export const SPAWN_HORIZON = 190
export const DESPAWN_BEHIND = 30

export const ZONE_LENGTH = 400

export const OBSTACLE_DEPTH = 2.2
export const ORB_BASE_SCORE = 20
export const ORB_COMBO_BONUS = 5
export const ORB_COMBO_CAP = 20
export const NEAR_MISS_SCORE = 30
export const COLLECT_RANGE = 1.4
