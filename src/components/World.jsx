import React, { useRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSharedGame } from './GameContext'
import * as THREE from 'three'

const CHUNK_SIZE = 32
const VIEW_DISTANCE = 4  // 9x9 = 81 chunks visible
const SEGMENTS = 8

function createChunkMesh(cx, cz) {
  const geometry = new THREE.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE, SEGMENTS, SEGMENTS)
  const material = new THREE.MeshStandardMaterial({
    color: '#7ec850',
    roughness: 1,
    metalness: 0,
    receiveShadow: true,
  })

  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(cx * CHUNK_SIZE + CHUNK_SIZE / 2, 0, cz * CHUNK_SIZE + CHUNK_SIZE / 2)
  mesh.userData = { cx, cz }
  return mesh
}

export function World() {
  const { characterPos } = useSharedGame()
  const groupRef = useRef()
  const chunksRef = useRef(new Map())
  const lastChunkPos = useRef({ x: Infinity, z: Infinity })
  const grassCanvas = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#7ec850'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2000; i++) {
      const shade = Math.random() * 30 - 15
      ctx.fillStyle = `rgb(${126+shade},${200+shade},${80+shade})`
      ctx.fillRect(Math.random()*256, Math.random()*256, 2, 2)
    }
    const texture = new THREE.CanvasTexture(canvas)
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.repeat.set(4, 4)
    return texture
  }, [])

  // Initial chunk load
  useEffect(() => {
    const group = groupRef.current
    if (!group) return
    const cx = 0, cz = 0
    for (let dx = -VIEW_DISTANCE; dx <= VIEW_DISTANCE; dx++) {
      for (let dz = -VIEW_DISTANCE; dz <= VIEW_DISTANCE; dz++) {
        const chunk = createChunkMesh(cx + dx, cz + dz)
        chunk.material.map = grassCanvas
        group.add(chunk)
        chunksRef.current.set(`${cx+dx},${cz+dz}`, chunk)
      }
    }
    lastChunkPos.current = { x: cx, z: cz }
  }, [grassCanvas])

  useFrame(() => {
    const { x, z } = characterPos.current
    const pcx = Math.floor(x / CHUNK_SIZE)
    const pcz = Math.floor(z / CHUNK_SIZE)

    if (pcx === lastChunkPos.current.x && pcz === lastChunkPos.current.z) return

    const group = groupRef.current
    if (!group) return

    const newChunks = new Set()
    for (let dx = -VIEW_DISTANCE; dx <= VIEW_DISTANCE; dx++) {
      for (let dz = -VIEW_DISTANCE; dz <= VIEW_DISTANCE; dz++) {
        newChunks.add(`${pcx + dx},${pcz + dz}`)
      }
    }

    // Remove distant chunks
    for (const [key, mesh] of chunksRef.current) {
      if (!newChunks.has(key)) {
        group.remove(mesh)
        mesh.geometry.dispose()
        mesh.material.dispose()
        chunksRef.current.delete(key)
      }
    }

    // Add new chunks
    for (const key of newChunks) {
      if (!chunksRef.current.has(key)) {
        const [cx, cz] = key.split(',').map(Number)
        const chunk = createChunkMesh(cx, cz)
        chunk.material.map = grassCanvas
        group.add(chunk)
        chunksRef.current.set(key, chunk)
      }
    }

    lastChunkPos.current = { x: pcx, z: pcz }
  })

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      for (const [, mesh] of chunksRef.current) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
      chunksRef.current.clear()
    }
  }, [])

  return <group ref={groupRef} />
}
