import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import { World } from './World'
import { Vegetation } from './Vegetation'
import { Animals } from './Animals'
import { Player } from './Player'
import { Lighting } from './Lighting'
import { Controls } from './Controls'

export function SceneSetup() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <Canvas
        shadows
        camera={{
          fov: 75,
          near: 0.1,
          far: 1000,
          position: [0, 5, 10],
        }}
        gl={{
          antialias: true,
          toneMapping: 1,
        }}
        onCreated={({ scene }) => {
          scene.fog = new THREE.FogExp2(0x87CEEB, 0.0025)
          scene.background = new THREE.Color(0x87CEEB)
        }}
      >
        <Suspense fallback={null}>
          <Controls />
          <Lighting />
          <World />
          <Vegetation />
          <Animals />
          <Player />
        </Suspense>
      </Canvas>
    </div>
  )
}
