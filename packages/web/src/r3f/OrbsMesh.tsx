import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import {
  LANE_STEP,
  PLAYER_OFFSET,
  PLAYER_Z,
  SPAWN_HORIZON,
  TUBE_RADIUS,
} from '../game/constants'
import { runtime } from '../game/runtime'
import { visuals } from '../game/visuals'
import { instancedArgs } from './instancing'

const MAX_ORBS = 128
const ORB_RADIUS = TUBE_RADIUS - PLAYER_OFFSET

/** スコアオーブ。プレイヤーと同じ軌道半径に置かれる */
export function OrbsMesh() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const mat = useRef<THREE.MeshBasicMaterial>(null!)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useLayoutEffect(() => {
    mesh.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  }, [])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    let n = 0
    for (const orb of runtime.orbs) {
      if (orb.taken || n >= MAX_ORBS) continue
      const z = PLAYER_Z - (orb.dist - runtime.traveled)
      if (z > 4 || z < -SPAWN_HORIZON - 20) continue
      const angle = orb.lane * LANE_STEP
      dummy.position.set(
        Math.cos(angle) * ORB_RADIUS,
        Math.sin(angle) * ORB_RADIUS,
        z,
      )
      dummy.rotation.set(t * 2.2, t * 3.1, 0)
      const pulse = 1 + Math.sin(t * 5 + orb.dist) * 0.15
      dummy.scale.setScalar(pulse)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(n++, dummy.matrix)
    }
    mesh.current.count = n
    mesh.current.instanceMatrix.needsUpdate = true
    mat.current.color.copy(visuals.primary)
  })

  return (
    <instancedMesh ref={mesh} args={instancedArgs(MAX_ORBS)} frustumCulled={false}>
      <icosahedronGeometry args={[0.2, 0]} />
      <meshBasicMaterial ref={mat} toneMapped={false} />
    </instancedMesh>
  )
}
