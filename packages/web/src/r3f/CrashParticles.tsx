import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PLAYER_OFFSET, PLAYER_Z, TUBE_RADIUS } from '../game/constants'
import { visuals } from '../game/visuals'
import { instancedArgs } from './instancing'

const COUNT = 42

interface Particle {
  pos: THREE.Vector3
  vel: THREE.Vector3
  spin: THREE.Vector3
  rot: THREE.Euler
  life: number
}

/** クラッシュ時の破片バースト */
export function CrashParticles() {
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const mat = useRef<THREE.MeshBasicMaterial>(null!)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const lastSeq = useRef(0)
  const particles = useMemo<Particle[]>(
    () =>
      Array.from({ length: COUNT }, () => ({
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        spin: new THREE.Vector3(),
        rot: new THREE.Euler(),
        life: 0,
      })),
    [],
  )

  useLayoutEffect(() => {
    mesh.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  }, [])

  useFrame((_state, dt) => {
    if (visuals.burstSeq !== lastSeq.current) {
      lastSeq.current = visuals.burstSeq
      for (const p of particles) {
        p.pos.set(0, -(TUBE_RADIUS - PLAYER_OFFSET), PLAYER_Z)
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(Math.random() * 2 - 1)
        const speed = 3.5 + Math.random() * 6.5
        p.vel.set(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
          Math.cos(phi) * speed + 4, // 手前へ飛ばして迫力を出す
        )
        p.spin.set(Math.random() * 8, Math.random() * 8, Math.random() * 8)
        p.life = 1
      }
    }

    for (let i = 0; i < COUNT; i++) {
      const p = particles[i]
      if (p.life > 0) {
        p.life -= dt / 1.3
        p.pos.addScaledVector(p.vel, dt)
        p.vel.multiplyScalar(1 - dt * 0.9)
        p.rot.x += p.spin.x * dt
        p.rot.y += p.spin.y * dt
        p.rot.z += p.spin.z * dt
      }
      const s = Math.max(0, p.life) * 0.26
      dummy.position.copy(p.pos)
      dummy.rotation.copy(p.rot)
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
    mat.current.color.copy(visuals.danger)
  })

  return (
    <instancedMesh ref={mesh} args={instancedArgs(COUNT)} frustumCulled={false}>
      <tetrahedronGeometry args={[1, 0]} />
      <meshBasicMaterial
        ref={mat}
        transparent
        opacity={0.95}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  )
}
