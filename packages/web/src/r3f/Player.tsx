import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PLAYER_OFFSET, PLAYER_Z, TUBE_RADIUS } from '../game/constants'
import { runtime } from '../game/runtime'
import { visuals } from '../game/visuals'

const BASE_Y = -(TUBE_RADIUS - PLAYER_OFFSET)

/** 自機。ワールドが回転するので自機は画面下に固定され、バンクだけする */
export function Player() {
  const group = useRef<THREE.Group>(null!)
  const exhaust = useRef<THREE.Mesh>(null!)
  const exhaustMat = useRef<THREE.MeshBasicMaterial>(null!)
  const light = useRef<THREE.PointLight>(null!)
  const roll = useRef(0)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const g = group.current
    g.visible = runtime.phase !== 'crashed'

    // ワールド回転の角速度から逆方向へバンク
    const targetRoll = THREE.MathUtils.clamp(-visuals.worldAngVel * 0.16, -0.65, 0.65)
    roll.current = THREE.MathUtils.damp(roll.current, targetRoll, 8, dt)
    g.rotation.z = roll.current
    g.position.y = BASE_Y + Math.sin(t * 2.4) * 0.045
    g.position.x = roll.current * -0.35

    // エンジン排気のゆらぎ
    exhaust.current.scale.y = 0.8 + Math.random() * 0.55
    exhaustMat.current.color.copy(visuals.primary)
    light.current.color.copy(visuals.primary)
  })

  return (
    <group ref={group} position={[0, BASE_Y, PLAYER_Z]}>
      {/* 機首（前方 = -z へ向ける）。軸回りのスピンは Y 成分で与える */}
      <mesh rotation={[-Math.PI / 2, Math.PI / 4, 0]}>
        <coneGeometry args={[0.3, 1.05, 4]} />
        <meshStandardMaterial
          color="#dff6ff"
          flatShading
          metalness={0.6}
          roughness={0.25}
          emissive="#3ec8ff"
          emissiveIntensity={0.55}
        />
      </mesh>
      {/* 左右フィン */}
      <mesh position={[0.3, -0.08, 0.22]} rotation={[0, 0, -0.5]}>
        <boxGeometry args={[0.42, 0.05, 0.36]} />
        <meshStandardMaterial color="#9adcff" flatShading metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[-0.3, -0.08, 0.22]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={[0.42, 0.05, 0.36]} />
        <meshStandardMaterial color="#9adcff" flatShading metalness={0.5} roughness={0.3} />
      </mesh>
      {/* 排気 */}
      <mesh ref={exhaust} position={[0, 0, 0.75]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.14, 0.7, 6]} />
        <meshBasicMaterial
          ref={exhaustMat}
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <pointLight ref={light} intensity={14} distance={22} position={[0, 0.6, 0.4]} />
    </group>
  )
}
