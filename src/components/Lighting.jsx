import React from 'react'
import { Sky } from '@react-three/drei'

export function Lighting() {
  return (
    <>
      {/* Soft ambient light */}
      <ambientLight intensity={0.5} color="#b0d0ff" />

      {/* Main directional light (sun) */}
      <directionalLight
        position={[60, 40, 30]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={4096}
        shadow-mapSize-height={4096}
        shadow-camera-far={120}
        shadow-camera-left={-60}
        shadow-camera-right={60}
        shadow-camera-top={60}
        shadow-camera-bottom={-60}
        shadow-bias={-0.0005}
      >
        <orthographicCamera attach="shadow-camera" args={[-60, 60, 60, -60, 0.1, 120]} />
      </directionalLight>

      {/* Hemisphere light for sky/ground color blend */}
      <hemisphereLight
        args={['#87CEEB', '#5a9e4e', 0.4]}
      />

      {/* Fill light */}
      <directionalLight
        position={[-30, 20, -20]}
        intensity={0.3}
        color="#c8e0ff"
      />

      {/* Sky dome */}
      <Sky
        sunPosition={[60, 40, 30]}
        turbidity={8}
        rayleigh={2}
        mieCoefficient={0.005}
        mieDirectionalG={0.7}
      />
    </>
  )
}
