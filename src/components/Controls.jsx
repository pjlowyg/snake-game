import React, { useRef, useEffect, useCallback } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useSharedGame } from './GameContext'

const KEYS = {
  forward: ['KeyW', 'ArrowUp'],
  backward: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['Space'],
}

export function Controls() {
  const { camera, gl } = useThree()
  const { characterPos, viewMode, setViewMode } = useSharedGame()
  const keys = useRef({ forward: false, backward: false, left: false, right: false, jump: false })
  const velocity = useRef(new THREE.Vector3())
  const euler = useRef(new THREE.Euler(0, Math.PI, 0, 'YXZ'))
  const [isLocked, setIsLocked] = React.useState(false)
  const zoom = useRef(5)
  const targetZoom = useRef(5)

  // Init
  useEffect(() => {
    characterPos.current = { x: 0, y: 0, z: 0 }
  }, [characterPos])

  const handleClick = useCallback(() => {
    if (!isLocked) gl.domElement.requestPointerLock()
  }, [isLocked, gl])

  const handlePointerLockChange = useCallback(() => {
    setIsLocked(document.pointerLockElement === gl.domElement)
  }, [gl])

  const handleMouseMove = useCallback((e) => {
    if (!isLocked) return
    euler.current.setFromQuaternion(camera.quaternion)
    euler.current.y -= e.movementX * 0.002
    euler.current.x -= e.movementY * 0.002
    euler.current.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.current.x))
    camera.quaternion.setFromEuler(euler.current)
  }, [isLocked, camera])

  const handleKeyDown = useCallback((e) => {
    if (!isLocked && e.code !== 'Space') return
    for (const [k, codes] of Object.entries(KEYS)) {
      if (codes.includes(e.code)) { keys.current[k] = true; break }
    }
  }, [isLocked])

  const handleKeyUp = useCallback((e) => {
    for (const [k, codes] of Object.entries(KEYS)) {
      if (codes.includes(e.code)) { keys.current[k] = false; break }
    }
  }, [])

  const handleWheel = useCallback((e) => {
    if (viewMode === 'third') {
      targetZoom.current = Math.max(2, Math.min(20, targetZoom.current + e.deltaY * 0.01))
    }
  }, [viewMode])

  const handleKeyPress = useCallback((e) => {
    if (e.key === 'v' || e.key === 'V') {
      setViewMode(prev => prev === 'first' ? 'third' : 'first')
    }
  }, [setViewMode])

  useEffect(() => {
    document.addEventListener('click', handleClick)
    document.addEventListener('pointerlockchange', handlePointerLockChange)
    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('keyup', handleKeyUp)
    document.addEventListener('wheel', handleWheel, { passive: true })
    document.addEventListener('keypress', handleKeyPress)
    return () => {
      document.removeEventListener('click', handleClick)
      document.removeEventListener('pointerlockchange', handlePointerLockChange)
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('keyup', handleKeyUp)
      document.removeEventListener('wheel', handleWheel)
      document.removeEventListener('keypress', handleKeyPress)
    }
  }, [handleClick, handlePointerLockChange, handleMouseMove, handleKeyDown, handleKeyUp, handleWheel, handleKeyPress])

  useFrame((state, delta) => {
    if (!isLocked) return

    const speed = 8
    const jumpForce = 6
    const gravity = -20
    const { forward, backward, left, right, jump } = keys.current

    const forwardDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion)
    forwardDir.y = 0; forwardDir.normalize()
    const rightDir = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
    rightDir.y = 0; rightDir.normalize()

    const moveDir = new THREE.Vector3()
    if (forward) moveDir.add(forwardDir)
    if (backward) moveDir.sub(forwardDir)
    if (left) moveDir.sub(rightDir)
    if (right) moveDir.add(rightDir)
    if (moveDir.lengthSq() > 0) moveDir.normalize()

    // Update character position
    characterPos.current.x += moveDir.x * speed * delta
    characterPos.current.z += moveDir.z * speed * delta

    // Jump & gravity
    if (jump && characterPos.current.y <= 0) {
      velocity.current.y = jumpForce
    }
    velocity.current.y += gravity * delta
    characterPos.current.y += velocity.current.y * delta
    if (characterPos.current.y < 0) {
      characterPos.current.y = 0
      velocity.current.y = 0
    }

    // Smooth zoom
    const diff = targetZoom.current - zoom.current
    if (Math.abs(diff) > 0.01) {
      zoom.current += diff * Math.min(1, delta * 6)
    }

    // Position camera
    if (viewMode === 'first') {
      camera.position.set(characterPos.current.x, characterPos.current.y + 1.6, characterPos.current.z)
    } else {
      const offset = new THREE.Vector3(0, 1.5, zoom.current)
      offset.applyQuaternion(camera.quaternion)
      camera.position.set(
        characterPos.current.x + offset.x,
        characterPos.current.y + Math.max(0.5, offset.y),
        characterPos.current.z + offset.z
      )
    }
  })

  return null
}
