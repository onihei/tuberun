import * as THREE from 'three'

export interface ZonePalette {
  primary: string
  danger: string
  bg: string
}

export const ZONE_PALETTES: ZonePalette[] = [
  { primary: '#22e4ff', danger: '#ff2bd6', bg: '#04001a' },
  { primary: '#ffb300', danger: '#a44cff', bg: '#150018' },
  { primary: '#7dff3c', danger: '#ff3b6b', bg: '#001512' },
  { primary: '#ff5e5e', danger: '#ffd02e', bg: '#170206' },
  { primary: '#c084ff', danger: '#2bff9e', bg: '#0a0020' },
]

class Visuals {
  /** シミュレーション時間倍率（クラッシュスローモーション用） */
  timeScale = 1
  private timeScaleTarget = 1
  /** カメラシェイク強度 0..1 */
  shake = 0
  /** 色収差スパイク 0..1 */
  aberration = 0
  /** リング/スピードラインのスクロール量（タイトル画面でも進む） */
  flow = 0
  /** 演出用の流れ速度（TubeScene が毎フレーム更新） */
  flowSpeed = 11
  /** クラッシュパーティクルのトリガー（インクリメントで発火） */
  burstSeq = 0
  /** ワールド回転の角速度（プレイヤーのバンク表現用、TubeScene が更新） */
  worldAngVel = 0

  readonly primary = new THREE.Color(ZONE_PALETTES[0].primary)
  readonly danger = new THREE.Color(ZONE_PALETTES[0].danger)
  readonly bg = new THREE.Color(ZONE_PALETTES[0].bg)
  private readonly targetPrimary = new THREE.Color(ZONE_PALETTES[0].primary)
  private readonly targetDanger = new THREE.Color(ZONE_PALETTES[0].danger)
  private readonly targetBg = new THREE.Color(ZONE_PALETTES[0].bg)

  setZone(zone: number): void {
    const p = ZONE_PALETTES[zone % ZONE_PALETTES.length]
    this.targetPrimary.set(p.primary)
    this.targetDanger.set(p.danger)
    this.targetBg.set(p.bg)
  }

  kick(shake: number, aberration = 0): void {
    this.shake = Math.min(1, this.shake + shake)
    this.aberration = Math.min(1, this.aberration + aberration)
  }

  slowMo(scale: number): void {
    this.timeScale = scale
    this.timeScaleTarget = scale
  }

  resumeTime(): void {
    this.timeScaleTarget = 1
  }

  burst(): void {
    this.burstSeq++
  }

  reset(zone = 0): void {
    this.timeScale = 1
    this.timeScaleTarget = 1
    this.shake = 0
    this.aberration = 0
    this.worldAngVel = 0
    this.setZone(zone)
  }

  tick(dt: number): void {
    const lerp = Math.min(1, dt * 2.2)
    this.primary.lerp(this.targetPrimary, lerp)
    this.danger.lerp(this.targetDanger, lerp)
    this.bg.lerp(this.targetBg, lerp)
    this.shake = Math.max(0, this.shake - dt * 2.4)
    this.aberration = Math.max(0, this.aberration - dt * 2.0)
    this.timeScale +=
      (this.timeScaleTarget - this.timeScale) * Math.min(1, dt * 3)
  }
}

export const visuals = new Visuals()
