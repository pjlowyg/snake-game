import { describe, it, expect, beforeEach } from 'vitest'

class Chunk {
  constructor(cx, cz, size = 32) {
    this.cx = cx
    this.cz = cz
    this.size = size
    this.loaded = false
  }
  getCenterX() { return this.cx * this.size + this.size / 2 }
  getCenterZ() { return this.cz * this.size + this.size / 2 }
}

class InfiniteWorld {
  constructor(chunkSize = 32, viewDistance = 3) {
    this.chunkSize = chunkSize
    this.viewDistance = viewDistance
    this.chunks = new Map()
    this.loadedCount = 0
    this.unloadedCount = 0
  }
  chunkKey(cx, cz) { return `${cx},${cz}` }

  update(playerX, playerZ) {
    const pcx = Math.floor(playerX / this.chunkSize)
    const pcz = Math.floor(playerZ / this.chunkSize)

    for (let dx = -this.viewDistance; dx <= this.viewDistance; dx++) {
      for (let dz = -this.viewDistance; dz <= this.viewDistance; dz++) {
        const cx = pcx + dx
        const cz = pcz + dz
        const key = this.chunkKey(cx, cz)
        if (!this.chunks.has(key)) {
          const chunk = new Chunk(cx, cz, this.chunkSize)
          this.chunks.set(key, chunk)
          chunk.loaded = true
          this.loadedCount++
        }
      }
    }

    for (const [key, chunk] of this.chunks) {
      const dist = Math.max(Math.abs(chunk.cx - pcx), Math.abs(chunk.cz - pcz))
      if (dist > this.viewDistance + 1) {
        chunk.loaded = false
        this.chunks.delete(key)
        this.unloadedCount++
      }
    }
  }

  getVisibleChunks() {
    return Array.from(this.chunks.values()).filter(c => c.loaded)
  }
}

describe('Infinite World System', () => {
  let world

  beforeEach(() => {
    world = new InfiniteWorld(32, 3)
  })

  it('starts with no chunks loaded', () => {
    expect(world.getVisibleChunks().length).toBe(0)
  })

  it('loads 7x7=49 chunks around initial position', () => {
    world.update(0, 0)
    expect(world.loadedCount).toBe(49)
    expect(world.getVisibleChunks().length).toBe(49)
  })

  it('loads new chunks when player moves', () => {
    world.update(0, 0)
    const initialLoads = world.loadedCount
    world.update(100, 0)
    expect(world.loadedCount).toBeGreaterThan(initialLoads)
  })

  it('unloads distant chunks when player moves far', () => {
    world.update(0, 0)
    world.update(500, 500)
    expect(world.unloadedCount).toBeGreaterThan(0)
  })

  it('unloads chunks only when chunks are far enough', () => {
    // Stay within view range — no unloading
    world.update(0, 0)
    world.update(30, 30)
    expect(world.unloadedCount).toBe(0)

    // Move far enough to trigger unloading
    world.update(500, 0)
    expect(world.unloadedCount).toBeGreaterThan(0)
  })

  it('handles continuous fast movement without crashing', () => {
    for (let i = 0; i < 100; i++) {
      world.update(i * 10, i * 5)
    }
    expect(world.loadedCount).toBeGreaterThan(0)
    expect(world.chunks.size).toBeLessThanOrEqual(100)
  })

  it('chunks have correct center positions', () => {
    const chunk = new Chunk(1, -2, 32)
    expect(chunk.getCenterX()).toBe(48)
    expect(chunk.getCenterZ()).toBe(-48)
  })
})
