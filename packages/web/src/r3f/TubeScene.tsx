import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { LANE_STEP } from '../game/constants'
import { runtime } from '../game/runtime'
import { visuals } from '../game/visuals'
import { useGameStore } from '../stores/game-store'
import { CrashParticles } from './CrashParticles'
import { ObstaclesMesh } from './ObstaclesMesh'
import { OrbsMesh } from './OrbsMesh'
import { Player } from './Player'
import { Rings } from './Rings'
import { SpeedLines } from './SpeedLines'
import { Tube } from './Tube'

const CAMERA_BASE_Y = -0.7
const BASE_FOV = 74
const FOV_SPREAD = 17

export function TubeScene() {
  const world = useRef<THREE.Group>(null!)
  const worldAngle = useRef(-Math.PI / 2)
  const flowSpeed = useRef(11)

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30)
    visuals.tick(dt)

    const storePhase = useGameStore.getState().phase
    const running = runtime.phase === 'running' && storePhase === 'playing'

    // シミュレーション進行（スローモーション倍率込み）
    if (running) runtime.tick(dt * visuals.timeScale)

    // リング/スピードラインのスクロール速度
    const targetFlow =
      storePhase === 'paused'
        ? 0
        : runtime.phase === 'running' || runtime.phase === 'countdown'
          ? runtime.speed * visuals.timeScale
          : runtime.phase === 'crashed'
            ? 0
            : 11 // タイトル画面の巡航
    flowSpeed.current = THREE.MathUtils.damp(flowSpeed.current, targetFlow, 3, dt)
    visuals.flowSpeed = flowSpeed.current
    visuals.flow += flowSpeed.current * dt

    // ワールド回転: プレイ中はレーン目標へスナップ、タイトル中はゆっくり旋回
    const prevAngle = worldAngle.current
    if (runtime.phase === 'idle') {
      worldAngle.current += dt * 0.22
    } else {
      // リセットやタイトル巡航で角度が離れていても最寄りの等価角へ寄せる
      let target = -Math.PI / 2 - runtime.lanePos * LANE_STEP
      target +=
        Math.round((worldAngle.current - target) / (Math.PI * 2)) * Math.PI * 2
      worldAngle.current = THREE.MathUtils.damp(worldAngle.current, target, 11, dt)
    }
    world.current.rotation.z = worldAngle.current
    visuals.worldAngVel = dt > 0 ? (worldAngle.current - prevAngle) / dt : 0

    // カメラ: 速度でFOVが開き、イベントでシェイクする
    const cam = state.camera as THREE.PerspectiveCamera
    const speedBoost = running ? runtime.speed01 : 0
    const targetFov = BASE_FOV + speedBoost * FOV_SPREAD + visuals.aberration * 6
    cam.fov = THREE.MathUtils.damp(cam.fov, targetFov, 4, dt)
    const shake = visuals.shake * visuals.shake * 0.3
    cam.position.x = (Math.random() - 0.5) * shake
    cam.position.y = CAMERA_BASE_Y + (Math.random() - 0.5) * shake
    cam.updateProjectionMatrix()

    // ゾーンカラーを背景・フォグへ反映
    const scene = state.scene
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(visuals.bg)
    }
    if (scene.fog) scene.fog.color.copy(visuals.bg)
  })

  return (
    <>
      <color attach="background" args={['#04001a']} />
      <fog attach="fog" args={['#04001a', 26, 190]} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 6, 8]} intensity={0.7} />
      <group ref={world}>
        <Tube />
        <Rings />
        <ObstaclesMesh />
        <OrbsMesh />
      </group>
      <Player />
      <SpeedLines />
      <CrashParticles />
    </>
  )
}
