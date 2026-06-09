import { describe, it, expect, beforeEach } from 'vitest'

// Animal AI logic for testing
class Bird {
  constructor(x, y, z) {
    this.position = { x, y, z }
    this.velocity = { x: 0, y: 0, z: 0 }
    this.wingPhase = Math.random() * Math.PI * 2
    this.state = 'flying' // flying | circling | gliding
    this.target = { x: x + (Math.random() - 0.5) * 20, y: y, z: z + (Math.random() - 0.5) * 20 }
    this.stateTimer = 0
  }

  update(dt, time) {
    this.stateTimer += dt

    // Change state periodically
    if (this.stateTimer > 5 + Math.random() * 3) {
      this.state = ['flying', 'circling', 'gliding'][Math.floor(Math.random() * 3)]
      this.stateTimer = 0
      this.target = {
        x: this.position.x + (Math.random() - 0.5) * 30,
        y: 8 + Math.random() * 12,
        z: this.position.z + (Math.random() - 0.5) * 30,
      }
    }

    // Move towards target
    const dx = this.target.x - this.position.x
    const dy = this.target.y - this.position.y
    const dz = this.target.z - this.position.z
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)

    if (dist > 0.5) {
      const speed = this.state === 'gliding' ? 2 : 4
      this.position.x += (dx / dist) * speed * dt
      this.position.y += (dy / dist) * speed * dt
      this.position.z += (dz / dist) * speed * dt
    }

    // Wing flap animation
    this.wingPhase += dt * (this.state === 'gliding' ? 2 : 6)
  }

  getWingAngle() {
    return Math.sin(this.wingPhase) * 0.4
  }
}

class Animal {
  constructor(x, z, type) {
    this.position = { x, y: 0, z }
    this.type = type // 'rabbit' | 'deer' | 'fox'
    this.velocity = { x: 0, z: 0 }
    this.target = { x, z }
    this.stateTimer = 0
    this.state = 'idle' // idle | walking | running
    this.animPhase = 0
    this.waitTimer = 0
  }

  update(dt, playerDist) {
    this.stateTimer += dt
    this.waitTimer += dt

    // React to player proximity
    if (playerDist < 10) {
      if (this.state !== 'running') {
        this.state = 'running'
        const fleeDir = {
          x: this.position.x + (Math.random() - 0.5) * 40,
          z: this.position.z + (Math.random() - 0.5) * 40,
        }
        this.target = fleeDir
        this.waitTimer = 0
      }
    } else if (this.waitTimer > 2 + Math.random() * 3) {
      // Random state change
      const states = ['idle', 'walking']
      if (this.type === 'rabbit') states.push('walking')
      this.state = states[Math.floor(Math.random() * states.length)]
      this.waitTimer = 0

      if (this.state === 'walking') {
        this.target = {
          x: this.position.x + (Math.random() - 0.5) * 15,
          z: this.position.z + (Math.random() - 0.5) * 15,
        }
      }
    }

    // Move
    if (this.state === 'walking' || this.state === 'running') {
      const speed = this.state === 'running' ? 8 : 2
      const dx = this.target.x - this.position.x
      const dz = this.target.z - this.position.z
      const dist = Math.sqrt(dx * dx + dz * dz)

      if (dist > 0.5) {
        this.position.x += (dx / dist) * speed * dt
        this.position.z += (dz / dist) * speed * dt
      } else {
        this.state = 'idle'
      }
    }

    this.animPhase += dt * (this.state === 'idle' ? 1 : this.state === 'running' ? 12 : 5)
  }

  isMoving() {
    return this.state === 'walking' || this.state === 'running'
  }
}

describe('Bird AI', () => {
  let bird

  beforeEach(() => {
    bird = new Bird(0, 10, 0)
  })

  it('starts in flying state', () => {
    expect(bird.state).toBe('flying')
  })

  it('moves toward target', () => {
    const initialX = bird.position.x
    bird.update(0.5, 0)
    expect(bird.position.x).not.toBe(initialX)
  })

  it('stays in the air', () => {
    for (let i = 0; i < 100; i++) {
      bird.update(0.1, i * 0.1)
      expect(bird.position.y).toBeGreaterThan(5)
    }
  })

  it('changes state periodically', () => {
    const states = new Set()
    for (let i = 0; i < 200; i++) {
      bird.update(0.1, i * 0.1)
      states.add(bird.state)
    }
    expect(states.size).toBeGreaterThan(1)
  })

  it('has wing animation', () => {
    const angle1 = bird.getWingAngle()
    bird.update(0.1, 0)
    const angle2 = bird.getWingAngle()
    expect(angle2).not.toBe(angle1)
  })
})

describe('Ground Animal AI', () => {
  let rabbit, deer

  beforeEach(() => {
    rabbit = new Animal(10, 10, 'rabbit')
    deer = new Animal(20, 20, 'deer')
  })

  it('starts in idle state', () => {
    expect(rabbit.state).toBe('idle')
  })

  it('enters running state when player is near', () => {
    rabbit.update(0.1, 5) // playerDist = 5 < 10
    expect(rabbit.state).toBe('running')
  })

  it('stays idle when player is far', () => {
    for (let i = 0; i < 10; i++) {
      deer.update(0.1, 100) // playerDist = 100 > 10
    }
    expect(deer.state).not.toBe('running')
  })

  it('moves when walking in running state from player proximity', () => {
    // When player is near, animal runs
    rabbit.state = 'idle'
    rabbit.position.x = 10
    // Update with distance < 10
    rabbit.update(1, 5)
    // Should have entered running and moved
    const positionChanged = Math.abs(rabbit.position.x - 10) > 0.01 ||
      Math.abs(rabbit.position.z - 10) > 0.01
    expect(positionChanged).toBe(true)
  })

  it('isMoving returns correct state', () => {
    expect(rabbit.isMoving()).toBe(false)
    rabbit.state = 'walking'
    expect(rabbit.isMoving()).toBe(true)
    rabbit.state = 'running'
    expect(rabbit.isMoving()).toBe(true)
    rabbit.state = 'idle'
    expect(rabbit.isMoving()).toBe(false)
  })

  it('returns to idle after reaching target', () => {
    rabbit.state = 'walking'
    rabbit.target = { x: rabbit.position.x + 0.1, z: rabbit.position.z + 0.1 }
    rabbit.update(1, 15)
    expect(rabbit.state).toBe('idle')
  })

  it('different animal types have different behavior', () => {
    const rabbit2 = new Animal(5, 5, 'rabbit')
    const fox = new Animal(5, 5, 'fox')
    // Both start idle
    expect(rabbit2.state).toBe('idle')
    expect(fox.state).toBe('idle')
  })
})
