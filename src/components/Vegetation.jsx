import React, { useRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSharedGame } from './GameContext'
import * as THREE from 'three'

const CHUNK_SIZE = 32
const VIEW_DISTANCE = 4
const FLOWER_DENSITY = 0.015
const TREE_DENSITY = 0.003

// Seeded pseudo-random
function seededRandom(seed) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) & 0x7fffffff
    return (s % 10000) / 10000
  }
}

// Create a simple flower mesh
function createFlower(type, rng) {
  const group = new THREE.Group()

  const colors = [0xff6b8a, 0xffd93d, 0xc084fc] // pink, yellow, purple
  const color = colors[type % 3]

  // Stem
  const stemGeo = new THREE.CylinderGeometry(0.02, 0.03, 0.2, 4)
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4a7c3f, roughness: 0.8 })
  const stem = new THREE.Mesh(stemGeo, stemMat)
  stem.position.y = 0.1
  group.add(stem)

  // Petals
  const petalCount = 5 + type
  for (let i = 0; i < petalCount; i++) {
    const angle = (i / petalCount) * Math.PI * 2
    const petalGeo = new THREE.SphereGeometry(0.04 + rng() * 0.02, 4, 4)
    const petalMat = new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
    const petal = new THREE.Mesh(petalGeo, petalMat)
    petal.position.set(Math.cos(angle) * 0.06, 0.2 + rng() * 0.02, Math.sin(angle) * 0.06)
    group.add(petal)
  }

  // Center
  const centerGeo = new THREE.SphereGeometry(0.03, 6, 6)
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xffdd44, roughness: 0.5 })
  const center = new THREE.Mesh(centerGeo, centerMat)
  center.position.y = 0.2
  group.add(center)

  return group
}

// Create a simple low-poly tree
function createTree(scale = 1) {
  const group = new THREE.Group()

  // Trunk
  const trunkGeo = new THREE.CylinderGeometry(0.1 * scale, 0.15 * scale, 0.8 * scale, 6)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8B6B4A, roughness: 0.9 })
  const trunk = new THREE.Mesh(trunkGeo, trunkMat)
  trunk.position.y = 0.4 * scale
  trunk.castShadow = true
  group.add(trunk)

  // Foliage layers
  const foliageColors = [0x3da85e, 0x4cb96e, 0x5cc87e]
  for (let i = 0; i < 3; i++) {
    const r = (0.5 - i * 0.1) * scale
    const foliageGeo = new THREE.SphereGeometry(r, 6, 6)
    const foliageMat = new THREE.MeshStandardMaterial({
      color: foliageColors[i],
      roughness: 0.8,
    })
    const foliage = new THREE.Mesh(foliageGeo, foliageMat)
    foliage.position.set(0, (0.8 + i * 0.3) * scale, 0)
    foliage.scale.y = 0.7
    foliage.castShadow = true
    group.add(foliage)
  }

  return group
}

// Create a small bush
function createBush(rng) {
  const group = new THREE.Group()
  const color = 0x4a9e5e
  const count = 3 + Math.floor(rng() * 3)
  for (let i = 0; i < count; i++) {
    const r = 0.1 + rng() * 0.1
    const geo = new THREE.SphereGeometry(r, 5, 5)
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set((rng() - 0.5) * 0.3, r * 0.5, (rng() - 0.5) * 0.3)
    mesh.scale.y = 0.6
    group.add(mesh)
  }
  return group
}

export function Vegetation() {
  const { characterPos } = useSharedGame()
  const groupRef = useRef()
  const chunksRef = useRef(new Map())
  const lastChunkPos = useRef({ x: Infinity, z: Infinity })

  const generateVegetationForChunk = (cx, cz) => {
    const group = new THREE.Group()
    const rng = seededRandom(cx * 31 + cz * 17)
    const baseX = cx * CHUNK_SIZE
    const baseZ = cz * CHUNK_SIZE

    // Flowers
    const flowerCount = Math.floor(CHUNK_SIZE * CHUNK_SIZE * FLOWER_DENSITY)
    for (let i = 0; i < flowerCount; i++) {
      const x = rng() * CHUNK_SIZE + baseX
      const z = rng() * CHUNK_SIZE + baseZ
      const type = Math.floor(rng() * 3)
      const flower = createFlower(type, rng)
      flower.position.set(x, 0, z)
      group.add(flower)
    }

    // Trees
    const treeCount = Math.floor(CHUNK_SIZE * CHUNK_SIZE * TREE_DENSITY)
    for (let i = 0; i < treeCount; i++) {
      const x = rng() * CHUNK_SIZE + baseX
      const z = rng() * CHUNK_SIZE + baseZ
      const scale = 0.8 + rng() * 0.7
      const tree = createTree(scale)
      tree.position.set(x, 0, z)
      group.add(tree)
    }

    // Bushes
    const bushCount = Math.floor(CHUNK_SIZE * CHUNK_SIZE * 0.005)
    for (let i = 0; i < bushCount; i++) {
      const x = rng() * CHUNK_SIZE + baseX
      const z = rng() * CHUNK_SIZE + baseZ
      const bush = createBush(rng)
      bush.position.set(x, 0, z)
      group.add(bush)
    }

    return group
  }

  useEffect(() => {
    const cx = 0, cz = 0
    for (let dx = -VIEW_DISTANCE; dx <= VIEW_DISTANCE; dx++) {
      for (let dz = -VIEW_DISTANCE; dz <= VIEW_DISTANCE; dz++) {
        const vegGroup = generateVegetationForChunk(cx + dx, cz + dz)
        groupRef.current.add(vegGroup)
        chunksRef.current.set(`${cx+dx},${cz+dz}`, vegGroup)
      }
    }
    lastChunkPos.current = { x: cx, z: cz }
  }, [])

  useFrame(() => {
    const { x, z } = characterPos.current
    const pcx = Math.floor(x / CHUNK_SIZE)
    const pcz = Math.floor(z / CHUNK_SIZE)

    if (pcx === lastChunkPos.current.x && pcz === lastChunkPos.current.z) return

    const newKeys = new Set()
    for (let dx = -VIEW_DISTANCE; dx <= VIEW_DISTANCE; dx++) {
      for (let dz = -VIEW_DISTANCE; dz <= VIEW_DISTANCE; dz++) {
        newKeys.add(`${pcx + dx},${pcz + dz}`)
      }
    }

    for (const [key, vegGroup] of chunksRef.current) {
      if (!newKeys.has(key)) {
        groupRef.current.remove(vegGroup)
        vegGroup.traverse(child => {
          if (child.isMesh) {
            child.geometry?.dispose()
            child.material?.dispose()
          }
        })
        chunksRef.current.delete(key)
      }
    }

    for (const key of newKeys) {
      if (!chunksRef.current.has(key)) {
        const [cx, cz] = key.split(',').map(Number)
        const vegGroup = generateVegetationForChunk(cx, cz)
        groupRef.current.add(vegGroup)
        chunksRef.current.set(key, vegGroup)
      }
    }

    lastChunkPos.current = { x: pcx, z: pcz }
  })

  useEffect(() => {
    return () => {
      for (const [, vegGroup] of chunksRef.current) {
        vegGroup.traverse(child => {
          if (child.isMesh) {
            child.geometry?.dispose()
            child.material?.dispose()
          }
        })
      }
      chunksRef.current.clear()
    }
  }, [])

  return <group ref={groupRef} />
}
