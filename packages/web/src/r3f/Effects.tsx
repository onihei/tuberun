import {
  Bloom,
  ChromaticAberration,
  EffectComposer,
  Vignette,
} from '@react-three/postprocessing'
import { useFrame } from '@react-three/fiber'
import type { ChromaticAberrationEffect } from 'postprocessing'
import { useMemo, useRef, type Ref } from 'react'
import * as THREE from 'three'
import { visuals } from '../game/visuals'

export function Effects() {
  const chroma = useRef<ChromaticAberrationEffect>(null)
  const baseOffset = useMemo(() => new THREE.Vector2(0.0006, 0.0006), [])

  useFrame(() => {
    const eff = chroma.current
    if (!eff) return
    const v = 0.0006 + visuals.aberration * 0.011
    eff.offset.set(v, v)
  })

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        intensity={1.15}
        luminanceThreshold={0.22}
        luminanceSmoothing={0.25}
        radius={0.8}
      />
      <ChromaticAberration
        // wrapEffect の ref 型がクラス型になっているためキャストが必要
        ref={chroma as unknown as Ref<typeof ChromaticAberrationEffect>}
        offset={baseOffset}
        radialModulation
        modulationOffset={0.15}
      />
      <Vignette eskil={false} offset={0.22} darkness={0.78} />
    </EffectComposer>
  )
}
