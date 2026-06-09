import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSharedGame } from './GameContext'
import * as THREE from 'three'

// Character state machine
class CharAnimState {
  constructor() {
    this.state = 'idle'
    this.animTime = 0
    this.lastState = 'idle'
    this.transitionTime = 0
  }

  update(dt, velocityY, isMoving) {
    this.animTime += dt
    const grounded = Math.abs(velocityY) < 0.01

    let newState
    if (!grounded && velocityY > 0.5) newState = 'jumping'
    else if (!grounded) newState = 'falling'
    else if (isMoving) newState = 'walking'
    else newState = 'idle'

    if (newState !== this.state) {
      this.lastState = this.state
      this.state = newState
      this.transitionTime = 0
    }
    this.transitionTime += dt
  }

  getBob() {
    if (this.state === 'walking') return Math.sin(this.animTime * 10) * 0.04
    if (this.state === 'jumping' || this.state === 'falling') return 0.02
    return 0
  }

  getSwing() {
    if (this.state === 'walking') return Math.sin(this.animTime * 10) * 0.3
    return 0
  }

  getSquash() {
    if (this.state === 'jumping') return 1 + Math.sin(this.animTime * 4) * 0.05
    if (this.state === 'falling') return 0.9 + Math.sin(this.animTime * 2) * 0.05
    if (this.state === 'walking') return 1 + Math.sin(this.animTime * 10) * 0.03
    return 1
  }
}

const animState = new CharAnimState()

export function Player() {
  const { characterPos, viewMode } = useSharedGame()
  const groupRef = useRef()
  const leftArmRef = useRef()
  const rightArmRef = useRef()
  const leftLegRef = useRef()
  const rightLegRef = useRef()
  const prevPos = useRef({ x: 0, z: 0 })

  useFrame((_, delta) => {
    if (!groupRef.current) return

    const { x, y, z } = characterPos.current
    groupRef.current.position.set(x, y, z)

    // Detect movement
    const dx = x - prevPos.current.x
    const dz = z - prevPos.current.z
    const isMoving = Math.sqrt(dx * dx + dz * dz) > 0.001

    // Update anim state (assume grounded for simplicity)
    animState.update(delta, y > 0.01 ? (prevPos.current.y > y ? -2 : 5) : 0, isMoving)

    // Apply body animations
    const bob = animState.getBob()
    groupRef.current.position.y += bob

    const squash = animState.getSquash()
    if (groupRef.current.children[0]) {
      // Body squash/stretch
      groupRef.current.children[0].scale.y = squash
      groupRef.current.children[0].scale.x = 2 - squash
      groupRef.current.children[0].scale.z = 2 - squash
    }

    // Arm swings
    const swing = animState.getSwing()
    if (leftArmRef.current) leftArmRef.current.rotation.x = swing
    if (rightArmRef.current) rightArmRef.current.rotation.x = -swing

    // Leg swings
    if (leftLegRef.current) leftLegRef.current.rotation.x = -swing * 0.8
    if (rightLegRef.current) rightLegRef.current.rotation.x = swing * 0.8

    prevPos.current = { x, z: z }
  })

  if (viewMode === 'first') return null

  return (
    <group ref={groupRef}>
      {/* Body - stylized capsule with belt */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <capsuleGeometry args={[0.3, 0.5, 8, 16]} />
        <meshStandardMaterial color="#4a90d9" roughness={0.5} />
      </mesh>

      {/* Shirt detail */}
      <mesh position={[0, 0.6, 0.32]} castShadow>
        <planeGeometry args={[0.2, 0.15]} />
        <meshStandardMaterial color="#3a7bc8" roughness={0.5} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.25, 0]} castShadow>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshStandardMaterial color="#f5d0a9" roughness={0.6} />
      </mesh>

      {/* Hair */}
      <mesh position={[0, 1.45, 0.05]} castShadow>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshStandardMaterial color="#4a3728" roughness={0.8} />
      </mesh>

      {/* Eyes */}
      <group>
        <mesh position={[-0.1, 1.3, 0.25]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh position={[0.1, 1.3, 0.25]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        {/* Eye shine */}
        <mesh position={[-0.08, 1.31, 0.27]}>
          <sphereGeometry args={[0.015, 6, 6]} />
          <meshStandardMaterial color="#fff" />
        </mesh>
        <mesh position={[0.12, 1.31, 0.27]}>
          <sphereGeometry args={[0.015, 6, 6]} />
          <meshStandardMaterial color="#fff" />
        </mesh>
      </group>

      {/* Mouth - smile */}
      <mesh position={[0, 1.18, 0.26]}>
        <torusGeometry args={[0.04, 0.01, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#c9706e" />
      </mesh>

      {/* Left Arm */}
      <group ref={leftArmRef} position={[-0.4, 0.9, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.3, 6, 8]} />
          <meshStandardMaterial color="#f5d0a9" roughness={0.6} />
        </mesh>
        {/* Sleeve */}
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.09, 0.1, 0.15, 8]} />
          <meshStandardMaterial color="#4a90d9" roughness={0.5} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group ref={rightArmRef} position={[0.4, 0.9, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.3, 6, 8]} />
          <meshStandardMaterial color="#f5d0a9" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.09, 0.1, 0.15, 8]} />
          <meshStandardMaterial color="#4a90d9" roughness={0.5} />
        </mesh>
      </group>

      {/* Left Leg */}
      <group ref={leftLegRef} position={[-0.15, 0.25, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.35, 6, 8]} />
          <meshStandardMaterial color="#2c3e50" roughness={0.7} />
        </mesh>
        {/* Shoe */}
        <mesh position={[0, -0.45, 0.02]}>
          <boxGeometry args={[0.12, 0.06, 0.2]} />
          <meshStandardMaterial color="#1a1a2e" roughness={0.9} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.15, 0.25, 0]}>
        <mesh position={[0, -0.25, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.35, 6, 8]} />
          <meshStandardMaterial color="#2c3e50" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.45, 0.02]}>
          <boxGeometry args={[0.12, 0.06, 0.2]} />
          <meshStandardMaterial color="#1a1a2e" roughness={0.9} />
        </mesh>
      </group>

      {/* Shadow */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.4, 0.4]} />
        <meshBasicMaterial color="#000" transparent opacity={0.2} depthWrite={false} />
      </mesh>
    </group>
  )
}
