import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import {
  LANE_COUNT,
  LANE_STEP,
  TUBE_LENGTH,
  TUBE_RADIUS,
} from '../game/constants'
import { visuals } from '../game/visuals'
import { instancedArgs } from './instancing'

const WHITE = new THREE.Color('#ffffff')

/** 8角形チューブ本体（板ポリ感のあるフラットシェーディング）とレーン境界線 */
export function Tube() {
  const wallMat = useRef<THREE.MeshStandardMaterial>(null!)
  const lineMat = useRef<THREE.MeshBasicMaterial>(null!)
  const lines = useRef<THREE.InstancedMesh>(null!)

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    for (let k = 0; k < LANE_COUNT; k++) {
      const angle = (k + 0.5) * LANE_STEP
      const r = TUBE_RADIUS + 0.01
      dummy.position.set(
        Math.cos(angle) * r,
        Math.sin(angle) * r,
        -TUBE_LENGTH / 2 + 8,
      )
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      lines.current.setMatrixAt(k, dummy.matrix)
    }
    lines.current.instanceMatrix.needsUpdate = true
  }, [])

  useFrame(() => {
    wallMat.current.color.copy(visuals.bg).lerp(WHITE, 0.07)
    lineMat.current.color.copy(visuals.primary)
  })

  return (
    <>
      <mesh position={[0, 0, -TUBE_LENGTH / 2 + 8]} rotation={[Math.PI / 2, 0, 0]}>
        {/* thetaStart で半レーン回し、八角形の「面」をレーン中心に合わせる */}
        <cylinderGeometry
          args={[
            TUBE_RADIUS + 0.12,
            TUBE_RADIUS + 0.12,
            TUBE_LENGTH,
            LANE_COUNT,
            1,
            true,
            Math.PI / LANE_COUNT,
          ]}
        />
        <meshStandardMaterial
          ref={wallMat}
          color="#0d0d24"
          side={THREE.BackSide}
          flatShading
          metalness={0.5}
          roughness={0.45}
        />
      </mesh>
      <instancedMesh ref={lines} args={instancedArgs(LANE_COUNT)} frustumCulled={false}>
        <boxGeometry args={[0.03, 0.03, TUBE_LENGTH]} />
        <meshBasicMaterial
          ref={lineMat}
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </>
  )
}
