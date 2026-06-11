import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { runtime } from '../game/runtime'
import { visuals } from '../game/visuals'
import { instancedArgs } from './instancing'

const LINE_COUNT = 70
const LOOP = 80
const WHITE = new THREE.Color('#ffffff')

/** 高速感を出す光のストリーク */
export function SpeedLines() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const mat = useRef<THREE.MeshBasicMaterial>(null!)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const seeds = useMemo(
    () =>
      Array.from({ length: LINE_COUNT }, () => ({
        angle: Math.random() * Math.PI * 2,
        radius: 1.3 + Math.random() * 1.3,
        offset: Math.random() * LOOP,
      })),
    [],
  )

  useLayoutEffect(() => {
    mesh.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  }, [])

  useFrame(() => {
    const s01 = runtime.phase === 'running' ? runtime.speed01 : 0.15
    for (let i = 0; i < LINE_COUNT; i++) {
      const seed = seeds[i]
      const z = 3 - ((seed.offset + visuals.flow * 1.7) % LOOP)
      dummy.position.set(
        Math.cos(seed.angle) * seed.radius,
        Math.sin(seed.angle) * seed.radius,
        z,
      )
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 0.7 + s01 * 2.6)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
    mat.current.color.copy(visuals.primary).lerp(WHITE, 0.55)
    mat.current.opacity = 0.2 + s01 * 0.4
  })

  return (
    <instancedMesh ref={mesh} args={instancedArgs(LINE_COUNT)} frustumCulled={false}>
      <boxGeometry args={[0.025, 0.025, 2.4]} />
      <meshBasicMaterial
        ref={mat}
        transparent
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  )
}
