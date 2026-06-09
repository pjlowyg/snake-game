import React, { useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSharedGame } from './GameContext'
import * as THREE from 'three'

const CHUNK_SIZE = 32
const VIEW_DISTANCE = 4
const BIRD_DENSITY = 0.001
const ANIMAL_DENSITY = 0.0008

function seededRandom(seed) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) & 0x7fffffff
    return (s % 10000) / 10000
  }
}

function createBirdMesh() {
  const group = new THREE.Group()
  const bodyGeo = new THREE.SphereGeometry(0.12, 6, 6)
  bodyGeo.scale(1.5, 0.8, 1)
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x8B7355, roughness: 0.7 })
  group.add(new THREE.Mesh(bodyGeo, bodyMat))

  const wingGeo = new THREE.BoxGeometry(0.3, 0.02, 0.15)
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x6B5B3E, roughness: 0.8 })
  const leftWing = new THREE.Mesh(wingGeo, wingMat)
  leftWing.position.set(-0.15, 0.05, 0)
  leftWing.name = 'leftWing'
  group.add(leftWing)

  const rightWing = new THREE.Mesh(wingGeo.clone(), wingMat)
  rightWing.position.set(0.15, 0.05, 0)
  rightWing.name = 'rightWing'
  group.add(rightWing)

  const beak = new THREE.Mesh(
    new THREE.ConeGeometry(0.03, 0.06, 4),
    new THREE.MeshStandardMaterial({ color: 0xFF8C00 })
  )
  beak.position.set(0, 0, 0.18)
  beak.rotation.x = Math.PI / 4
  group.add(beak)

  return group
}

function createRabbitMesh() {
  const group = new THREE.Group()
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xD4C5A9, roughness: 0.8 })

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), bodyMat)
  body.scale.set(1.2, 0.8, 1)
  body.position.y = 0.1
  group.add(body)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), bodyMat)
  head.position.set(0, 0.2, 0.15)
  group.add(head)

  const earMat = new THREE.MeshStandardMaterial({ color: 0xC4B5A0, roughness: 0.8 })
  for (let side = -1; side <= 1; side += 2) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 4), earMat)
    ear.position.set(side * 0.04, 0.3, 0.12)
    ear.rotation.x = -0.2
    ear.rotation.z = side * 0.2
    group.add(ear)
  }

  return group
}

export function Animals() {
  const { characterPos } = useSharedGame()
  const groupRef = useRef()
  const birdsRef = useRef([])
  const animalsRef = useRef([])
  const loadedChunks = useRef(new Set())
  const lastChunkPos = useRef({ x: Infinity, z: Infinity })
  const timeRef = useRef(0)

  const generateChunk = (cx, cz) => {
    const rng = seededRandom(cx * 13 + cz * 7)
    const birdCount = Math.floor(CHUNK_SIZE * CHUNK_SIZE * BIRD_DENSITY)
    const animalCount = Math.floor(CHUNK_SIZE * CHUNK_SIZE * ANIMAL_DENSITY)

    for (let i = 0; i < birdCount; i++) {
      const pos = new THREE.Vector3(
        rng() * CHUNK_SIZE + cx * CHUNK_SIZE,
        8 + rng() * 12,
        rng() * CHUNK_SIZE + cz * CHUNK_SIZE,
      )
      const mesh = createBirdMesh()
      mesh.position.copy(pos)
      mesh.userData.chunkKey = `${cx},${cz}`
      groupRef.current.add(mesh)

      birdsRef.current.push({
        position: pos,
        target: new THREE.Vector3(pos.x + (rng() - 0.5) * 20, pos.y + (rng() - 0.5) * 5, pos.z + (rng() - 0.5) * 20),
        wingPhase: rng() * Math.PI * 2,
        state: 'flying',
        stateTimer: rng() * 5,
        mesh,
      })
    }

    for (let i = 0; i < animalCount; i++) {
      const pos = new THREE.Vector3(
        rng() * CHUNK_SIZE + cx * CHUNK_SIZE,
        0,
        rng() * CHUNK_SIZE + cz * CHUNK_SIZE,
      )
      const mesh = createRabbitMesh()
      mesh.position.copy(pos)
      mesh.userData.chunkKey = `${cx},${cz}`
      groupRef.current.add(mesh)

      animalsRef.current.push({
        position: pos,
        target: new THREE.Vector3(pos.x + (rng() - 0.5) * 10, 0, pos.z + (rng() - 0.5) * 10),
        state: 'idle',
        stateTimer: rng() * 3,
        mesh,
      })
    }
  }

  const removeChunk = (cx, cz) => {
    const key = `${cx},${cz}`

    birdsRef.current = birdsRef.current.filter(bird => {
      if (bird.mesh.userData.chunkKey === key) {
        groupRef.current.remove(bird.mesh)
        bird.mesh.traverse(c => { if (c.isMesh) { c.geometry?.dispose(); c.material?.dispose() } })
        return false
      }
      return true
    })

    animalsRef.current = animalsRef.current.filter(animal => {
      if (animal.mesh.userData.chunkKey === key) {
        groupRef.current.remove(animal.mesh)
        animal.mesh.traverse(c => { if (c.isMesh) { c.geometry?.dispose(); c.material?.dispose() } })
        return false
      }
      return true
    })

    loadedChunks.current.delete(key)
  }

  const syncChunks = () => {
    const { x, z } = characterPos.current
    const pcx = Math.floor(x / CHUNK_SIZE)
    const pcz = Math.floor(z / CHUNK_SIZE)

    if (pcx === lastChunkPos.current.x && pcz === lastChunkPos.current.z) return
    lastChunkPos.current = { x: pcx, z: pcz }

    const visible = new Set()
    for (let dx = -VIEW_DISTANCE; dx <= VIEW_DISTANCE; dx++) {
      for (let dz = -VIEW_DISTANCE; dz <= VIEW_DISTANCE; dz++) {
        visible.add(`${pcx + dx},${pcz + dz}`)
      }
    }

    // Remove chunks no longer visible
    for (const key of loadedChunks.current) {
      if (!visible.has(key)) {
        const [cx, cz] = key.split(',').map(Number)
        removeChunk(cx, cz)
      }
    }

    // Add new chunks
    for (const key of visible) {
      if (!loadedChunks.current.has(key)) {
        const [cx, cz] = key.split(',').map(Number)
        generateChunk(cx, cz)
        loadedChunks.current.add(key)
      }
    }
  }

  useEffect(() => {
    syncChunks()
    lastChunkPos.current = { x: 0, z: 0 }
  }, [])

  useEffect(() => {
    return () => {
      for (const bird of birdsRef.current) {
        bird.mesh.traverse(c => { if (c.isMesh) { c.geometry?.dispose(); c.material?.dispose() } })
      }
      for (const animal of animalsRef.current) {
        animal.mesh.traverse(c => { if (c.isMesh) { c.geometry?.dispose(); c.material?.dispose() } })
      }
    }
  }, [])

  useFrame((_, delta) => {
    timeRef.current += delta
    syncChunks()

    const px = characterPos.current.x
    const pz = characterPos.current.z

    // Update birds
    for (const bird of birdsRef.current) {
      bird.stateTimer += delta

      if (bird.stateTimer > 5) {
        bird.state = ['flying', 'circling', 'gliding'][Math.floor(Math.random() * 3)]
        bird.stateTimer = 0
        bird.target.set(
          bird.position.x + (Math.random() - 0.5) * 30,
          8 + Math.random() * 12,
          bird.position.z + (Math.random() - 0.5) * 30,
        )
      }

      const dx = bird.target.x - bird.position.x
      const dy = bird.target.y - bird.position.y
      const dz = bird.target.z - bird.position.z
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)

      if (dist > 0.5) {
        const speed = bird.state === 'gliding' ? 2 : 4
        bird.position.x += (dx / dist) * speed * delta
        bird.position.y += (dy / dist) * speed * delta
        bird.position.z += (dz / dist) * speed * delta
      }

      bird.wingPhase += delta * (bird.state === 'gliding' ? 2 : 6)
      bird.mesh.position.copy(bird.position)

      if (Math.abs(dx) > 0.1 || Math.abs(dz) > 0.1) {
        bird.mesh.lookAt(bird.target.x, bird.position.y, bird.target.z)
      }

      const wingAngle = Math.sin(bird.wingPhase) * 0.4
      const leftWing = bird.mesh.getObjectByName('leftWing')
      const rightWing = bird.mesh.getObjectByName('rightWing')
      if (leftWing) leftWing.rotation.z = wingAngle
      if (rightWing) rightWing.rotation.z = -wingAngle
    }

    // Update animals
    for (const animal of animalsRef.current) {
      animal.stateTimer += delta
      const distToPlayer = Math.sqrt(
        (animal.position.x - px) ** 2 + (animal.position.z - pz) ** 2
      )

      if (distToPlayer < 10 && animal.state !== 'running') {
        animal.state = 'running'
        animal.target.set(
          animal.position.x + (Math.random() - 0.5) * 40,
          0,
          animal.position.z + (Math.random() - 0.5) * 40,
        )
        animal.stateTimer = 0
      } else if (animal.stateTimer > 3 && distToPlayer >= 10) {
        animal.state = Math.random() > 0.5 ? 'walking' : 'idle'
        animal.stateTimer = 0
        if (animal.state === 'walking') {
          animal.target.set(
            animal.position.x + (Math.random() - 0.5) * 15,
            0,
            animal.position.z + (Math.random() - 0.5) * 15,
          )
        }
      }

      if (animal.state === 'walking' || animal.state === 'running') {
        const speed = animal.state === 'running' ? 8 : 2
        const dx = animal.target.x - animal.position.x
        const dz = animal.target.z - animal.position.z
        const dist = Math.sqrt(dx * dx + dz * dz)

        if (dist > 0.3) {
          animal.position.x += (dx / dist) * speed * delta
          animal.position.z += (dz / dist) * speed * delta
          animal.mesh.lookAt(animal.target.x, 0, animal.target.z)
        } else {
          animal.state = 'idle'
        }
      }

      animal.mesh.position.copy(animal.position)
    }
  })

  return <group ref={groupRef} />
}
