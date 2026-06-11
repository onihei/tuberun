import { Canvas } from '@react-three/fiber'
import { Effects } from './Effects'
import { TubeScene } from './TubeScene'

export function GameCanvas() {
  return (
    <Canvas
      className="game-canvas"
      gl={{
        antialias: false,
        powerPreference: 'high-performance',
        stencil: false,
      }}
      dpr={[1, 1.75]}
      // rotation を明示しないと R3F が原点へ lookAt してしまい真上を向く
      camera={{
        position: [0, -0.7, 0],
        rotation: [0, 0, 0],
        fov: 74,
        near: 0.1,
        far: 400,
      }}
    >
      <TubeScene />
      <Effects />
    </Canvas>
  )
}
