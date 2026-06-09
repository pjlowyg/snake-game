import { describe, it, expect, beforeEach } from 'vitest'

// Block data structures for testing
class Block {
  constructor(x, y, z, type = 'dirt') {
    this.position = { x, y, z }
    this.type = type
    this.id = `${x},${y},${z}`
  }
}

class WorldEditor {
  constructor() {
    this.blocks = new Map()
    this.selectedBlock = 'dirt'
    this.history = []
  }

  placeBlock(x, y, z, type = this.selectedBlock) {
    const id = `${x},${y},${z}`
    if (this.blocks.has(id)) return false
    const block = new Block(x, y, z, type)
    this.blocks.set(id, block)
    this.history.push({ action: 'place', block })
    return true
  }

  removeBlock(x, y, z) {
    const id = `${x},${y},${z}`
    const block = this.blocks.get(id)
    if (!block) return false
    this.blocks.delete(id)
    this.history.push({ action: 'remove', block })
    return true
  }

  getBlock(x, y, z) {
    return this.blocks.get(`${x},${y},${z}`)
  }

  setSelectedBlock(type) {
    const types = ['dirt', 'grass', 'stone', 'wood', 'leaves']
    if (types.includes(type)) {
      this.selectedBlock = type
      return true
    }
    return false
  }

  getBlockCount() {
    return this.blocks.size
  }

  undo() {
    const last = this.history.pop()
    if (!last) return false
    if (last.action === 'place') {
      this.blocks.delete(last.block.id)
    } else {
      this.blocks.set(last.block.id, last.block)
    }
    return true
  }

  getBlocksInRadius(cx, cy, cz, radius) {
    return Array.from(this.blocks.values()).filter(b => {
      const dx = b.position.x - cx
      const dy = b.position.y - cy
      const dz = b.position.z - cz
      return Math.sqrt(dx * dx + dy * dy + dz * dz) <= radius
    })
  }
}

describe('World Editor - Block System', () => {
  let editor

  beforeEach(() => {
    editor = new WorldEditor()
  })

  it('starts with no blocks', () => {
    expect(editor.getBlockCount()).toBe(0)
  })

  it('places a block at a position', () => {
    const result = editor.placeBlock(0, 1, 0, 'stone')
    expect(result).toBe(true)
    expect(editor.getBlockCount()).toBe(1)
  })

  it('prevents placing block at occupied position', () => {
    editor.placeBlock(0, 1, 0)
    const result = editor.placeBlock(0, 1, 0)
    expect(result).toBe(false)
    expect(editor.getBlockCount()).toBe(1)
  })

  it('removes an existing block', () => {
    editor.placeBlock(1, 0, 1)
    const result = editor.removeBlock(1, 0, 1)
    expect(result).toBe(true)
    expect(editor.getBlockCount()).toBe(0)
  })

  it('fails to remove non-existent block', () => {
    const result = editor.removeBlock(99, 99, 99)
    expect(result).toBe(false)
  })

  it('retrieves block by position', () => {
    editor.placeBlock(3, 2, 1, 'wood')
    const block = editor.getBlock(3, 2, 1)
    expect(block).toBeDefined()
    expect(block.type).toBe('wood')
  })

  it('sets selected block type', () => {
    expect(editor.setSelectedBlock('stone')).toBe(true)
    expect(editor.selectedBlock).toBe('stone')
  })

  it('rejects invalid block type', () => {
    expect(editor.setSelectedBlock('diamond')).toBe(false)
    expect(editor.selectedBlock).toBe('dirt')
  })

  it('undoes last place action', () => {
    editor.placeBlock(0, 0, 0)
    expect(editor.getBlockCount()).toBe(1)
    editor.undo()
    expect(editor.getBlockCount()).toBe(0)
  })

  it('undoes last remove action', () => {
    editor.placeBlock(0, 0, 0)
    editor.removeBlock(0, 0, 0)
    expect(editor.getBlockCount()).toBe(0)
    editor.undo()
    expect(editor.getBlockCount()).toBe(1)
  })

  it('returns blocks within radius', () => {
    editor.placeBlock(0, 0, 0)
    editor.placeBlock(1, 0, 0)
    editor.placeBlock(0, 0, 10)
    const nearby = editor.getBlocksInRadius(0, 0, 0, 2)
    expect(nearby.length).toBe(2)
  })

  it('maintains block history order', () => {
    editor.placeBlock(0, 0, 0)
    editor.placeBlock(1, 0, 0)
    editor.placeBlock(2, 0, 0)
    editor.placeBlock(3, 0, 0)
    editor.undo()
    expect(editor.getBlockCount()).toBe(3)
    editor.undo()
    expect(editor.getBlockCount()).toBe(2)
  })
})

describe('Block Interaction Raycasting', () => {
  it('calculates block position from ray intersection', () => {
    // Simulate raycast hit on a block face
    const hitPoint = { x: 1.5, y: 2.0, z: 3.5 }
    const normal = { x: 1, y: 0, z: 0 }

    // New block placement position = face-adjacent position
    const placePos = {
      x: Math.floor(hitPoint.x) + (normal.x > 0 ? 1 : normal.x < 0 ? -1 : 0),
      y: Math.floor(hitPoint.y) + (normal.y > 0 ? 1 : normal.y < 0 ? -1 : 0),
      z: Math.floor(hitPoint.z) + (normal.z > 0 ? 1 : normal.z < 0 ? -1 : 0),
    }

    expect(placePos).toEqual({ x: 2, y: 2, z: 3 })
  })

  it('calculates remove position from ray hit', () => {
    const hitPoint = { x: 1.5, y: 2.0, z: 3.5 }
    const removePos = {
      x: Math.floor(hitPoint.x),
      y: Math.floor(hitPoint.y),
      z: Math.floor(hitPoint.z),
    }
    expect(removePos).toEqual({ x: 1, y: 2, z: 3 })
  })
})
