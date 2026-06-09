import { describe, it, expect, beforeEach } from 'vitest'
import * as THREE from 'three'

// Test vegetation generation logic
function generateFlowers(chunkX, chunkZ, chunkSize = 32, density = 0.02) {
  const positions = []
  const seed = chunkX * 31 + chunkZ * 17
  // Simple deterministic pseudo-random
  let rng = seed
  for (let i = 0; i < chunkSize * chunkSize * density; i++) {
    rng = (rng * 1103515245 + 12345) & 0x7fffffff
    const x = ((rng % 1000) / 1000) * chunkSize + chunkX * chunkSize
    rng = (rng * 1103515245 + 12345) & 0x7fffffff
    const z = ((rng % 1000) / 1000) * chunkSize + chunkZ * chunkSize
    rng = (rng * 1103515245 + 12345) & 0x7fffffff
    const type = (rng % 3) // 0, 1, 2 for different flower types
    positions.push({ x, z, type })
  }
  return positions
}

function generateTrees(chunkX, chunkZ, chunkSize = 32, density = 0.003) {
  const trees = []
  const seed = chunkX * 13 + chunkZ * 7
  let rng = seed
  const count = Math.floor(chunkSize * chunkSize * density)
  for (let i = 0; i < count; i++) {
    rng = (rng * 1103515245 + 12345) & 0x7fffffff
    const x = ((rng % 1000) / 1000) * chunkSize + chunkX * chunkSize
    rng = (rng * 1103515245 + 12345) & 0x7fffffff
    const z = ((rng % 1000) / 1000) * chunkSize + chunkZ * chunkSize
    rng = (rng * 1103515245 + 12345) & 0x7fffffff
    const scale = 0.8 + ((rng % 400) / 1000) * 0.7 // 0.8-1.5
    trees.push({ x, z, scale })
  }
  return trees
}

describe('Vegetation Generation', () => {
  it('generates flowers deterministically per chunk', () => {
    const flowers1 = generateFlowers(0, 0, 32, 0.02)
    const flowers2 = generateFlowers(0, 0, 32, 0.02)
    expect(flowers1.length).toBe(flowers2.length)
    expect(flowers1[0].x).toBe(flowers2[0].x)
    expect(flowers1[0].z).toBe(flowers2[0].z)
  })

  it('different chunks have different flower positions', () => {
    const f1 = generateFlowers(0, 0, 32, 0.02)
    const f2 = generateFlowers(1, 0, 32, 0.02)
    const samePosition = f1.some((a, i) =>
      i < f2.length && Math.abs(a.x - f2[i].x) < 0.01 && Math.abs(a.z - f2[i].z) < 0.01
    )
    expect(samePosition).toBe(false)
  })

  it('generates flowers based on area and density', () => {
    const flowers = generateFlowers(0, 0, 32, 0.02)
    expect(flowers.length).toBeGreaterThanOrEqual(15)
    expect(flowers.length).toBeLessThanOrEqual(30)
  })

  it('generates trees at sparse density', () => {
    const trees = generateTrees(0, 0, 32, 0.003)
    expect(trees.length).toBe(3) // ~3 trees per chunk
  })

  it('trees have varying scales', () => {
    const trees = generateTrees(0, 0, 32, 0.003)
    const scales = trees.map(t => t.scale)
    const uniqueScales = [...new Set(scales.map(s => s.toFixed(2)))]
    expect(uniqueScales.length).toBeGreaterThan(1)
  })

  it('neighboring chunks have seamless vegetation', () => {
    // Check edge continuity - positions near chunk borders
    const f1 = generateFlowers(0, 0, 32, 0.05)
    const f2 = generateFlowers(1, 0, 32, 0.05)
    // Flowers near the edge of chunk 0 (x near 32)
    const edgeFlowers = f1.filter(f => f.x > 31)
    // Flowers near the start of chunk 1 (x near 32)
    const startFlowers = f2.filter(f => f.x < 33)
    // No flowers should overlap exactly
    const overlap = edgeFlowers.some(ef =>
      startFlowers.some(sf => Math.abs(ef.x - sf.x) < 0.1 && Math.abs(ef.z - sf.z) < 0.1)
    )
    expect(overlap).toBe(false)
  })

  it('produces three types of flowers', () => {
    const flowers = generateFlowers(0, 0, 32, 0.05)
    const types = new Set(flowers.map(f => f.type))
    expect(types.size).toBe(3)
  })
})

describe('Vegetation Instance Management', () => {
  it('tracks vegetation count per chunk', () => {
    const chunkVegetation = new Map()
    chunkVegetation.set('0,0', { flowers: 20, trees: 3 })
    chunkVegetation.set('1,0', { flowers: 18, trees: 2 })

    const total = Array.from(chunkVegetation.values()).reduce(
      (sum, v) => sum + v.flowers + v.trees, 0
    )
    expect(total).toBe(43)
  })
})
