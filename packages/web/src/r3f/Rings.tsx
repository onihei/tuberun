import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { LANE_STEP, TUBE_RADIUS } from '../game/constants'
import { visuals } from '../game/visuals'
import { instancedArgs } from './instancing'

const RING_COUNT = 30
const RING_SPACING = 8

/** 流れていくネオンの8角形リング。速度感の主役 */
export function Rings() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const mat = useRef<THREE.MeshBasicMaterial>(null!)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useLayoutEffect(() => {
    mesh.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  }, [])

  useFrame(() => {
    const offset = visuals.flow % RING_SPACING
    for (let i = 0; i < RING_COUNT; i++) {
      const z = 2 + offset - (i + 1) * RING_SPACING
      dummy.position.set(0, 0, z)
      // レーン中心と頂点を合わせるオフセット + わずかなねじれ
      dummy.rotation.set(0, 0, LANE_STEP / 2 + visuals.flow * 0.003)
      dummy.scale.setScalar(1)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
    mat.current.color.copy(visuals.primary)
  })

  return (
    <instancedMesh ref={mesh} args={instancedArgs(RING_COUNT)} frustumCulled={false}>
      {/* 八角形の角(半径×1.0+管厚)が壁面の最小距離(2.88)に埋まらない半径にする */}
      <torusGeometry args={[TUBE_RADIUS - 0.25, 0.045, 6, 8]} />
      <meshBasicMaterial ref={mat} toneMapped={false} />
    </instancedMesh>
  )
}
