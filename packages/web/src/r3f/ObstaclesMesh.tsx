import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  LANE_STEP,
  PLAYER_Z,
  SPAWN_HORIZON,
  TUBE_RADIUS,
} from '../game/constants'
import { runtime } from '../game/runtime'
import { visuals } from '../game/visuals'
import { instancedArgs } from './instancing'

const MAX_CELLS = 256
// 外縁(+0.45)が壁面の最小距離(TUBE_RADIUS+0.12)·cos(π/8)≈2.88 を超えない半径
const CELL_RADIUS = TUBE_RADIUS - 0.6

/** 障害物。1レーン=1セルの板ポリブロックとして描画 */
export function ObstaclesMesh() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const mat = useRef<THREE.MeshStandardMaterial>(null!)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useLayoutEffect(() => {
    mesh.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  }, [])

  useFrame((state) => {
    let n = 0
    for (const o of runtime.obstacles) {
      const z = PLAYER_Z - (o.dist + o.depth / 2 - runtime.traveled)
      if (z > 6 || z < -SPAWN_HORIZON - 20) continue
      for (let i = 0; i < o.width && n < MAX_CELLS; i++) {
        const angle = (o.laneStart + i) * LANE_STEP
        dummy.position.set(
          Math.cos(angle) * CELL_RADIUS,
          Math.sin(angle) * CELL_RADIUS,
          z,
        )
        dummy.rotation.set(0, 0, angle + Math.PI / 2)
        dummy.scale.setScalar(1)
        dummy.updateMatrix()
        mesh.current.setMatrixAt(n++, dummy.matrix)
      }
    }
    mesh.current.count = n
    mesh.current.instanceMatrix.needsUpdate = true

    mat.current.emissive.copy(visuals.danger)
    mat.current.emissiveIntensity =
      1.3 + Math.sin(state.clock.elapsedTime * 6) * 0.35
  })

  return (
    <instancedMesh ref={mesh} args={instancedArgs(MAX_CELLS)} frustumCulled={false}>
      <boxGeometry args={[1.9, 0.9, 2.2]} />
      <meshStandardMaterial
        ref={mat}
        color="#13001a"
        flatShading
        metalness={0.3}
        roughness={0.5}
        emissive="#ff2bd6"
        emissiveIntensity={1.3}
      />
    </instancedMesh>
  )
}
