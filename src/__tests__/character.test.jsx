import { describe, it, expect, beforeEach } from 'vitest'

// Character state machine for testing
class CharacterState {
  constructor() {
    this.state = 'idle' // idle | walking | jumping | falling
    this.animTime = 0
    this.isGrounded = true
    this.lastState = 'idle'
    this.transitionTime = 0
  }

  update(dt, velocityY, isMoving) {
    this.animTime += dt
    this.isGrounded = Math.abs(velocityY) < 0.01

    const newState = this.determineState(isMoving, velocityY)
    if (newState !== this.state) {
      this.lastState = this.state
      this.state = newState
      this.transitionTime = 0
    }
    this.transitionTime += dt
  }

  determineState(isMoving, velocityY) {
    if (!this.isGrounded && velocityY > 0.5) return 'jumping'
    if (!this.isGrounded) return 'falling'
    if (isMoving) return 'walking'
    return 'idle'
  }

  getBlendFactor() {
    return Math.min(1, this.transitionTime / 0.2)
  }

  getBobAmount() {
    if (this.state === 'walking') return Math.sin(this.animTime * 8) * 0.05
    if (this.state === 'jumping') return Math.sin(this.animTime * 4) * 0.02
    return 0
  }

  getSwingAmount() {
    if (this.state === 'walking') return Math.sin(this.animTime * 8) * 0.3
    return 0
  }
}

describe('Character State Machine', () => {
  let char

  beforeEach(() => {
    char = new CharacterState()
  })

  it('starts in idle state', () => {
    expect(char.state).toBe('idle')
    expect(char.isGrounded).toBe(true)
  })

  it('transitions to walking when moving', () => {
    char.update(0.1, 0, true)
    expect(char.state).toBe('walking')
  })

  it('transitions to jumping when velocity is upward', () => {
    char.update(0.1, 5, false)
    expect(char.state).toBe('jumping')
  })

  it('transitions to falling when going down while airborne', () => {
    char.update(0.1, -2, false)
    expect(char.state).toBe('falling')
  })

  it('returns to idle after landing', () => {
    char.update(0.1, 5, false)
    expect(char.state).toBe('jumping')
    char.update(0.1, -2, false)
    expect(char.state).toBe('falling')
    char.update(0.1, 0, false)
    expect(char.state).toBe('idle')
  })

  it('has smooth blend transition', () => {
    char.update(0.1, 0, true)
    expect(char.state).toBe('walking')
    expect(char.getBlendFactor()).toBe(0.5)
    char.update(0.15, 0, true)
    expect(char.getBlendFactor()).toBe(1)
  })

  it('produces bob animation while walking', () => {
    char.update(0.1, 0, true)
    const bob1 = char.getBobAmount()
    char.update(0.1, 0, true)
    const bob2 = char.getBobAmount()
    expect(bob2).not.toBe(bob1)
  })

  it('produces swing animation while walking', () => {
    char.update(0.1, 0, true)
    const swing1 = char.getSwingAmount()
    char.update(0.1, 0, true)
    const swing2 = char.getSwingAmount()
    expect(swing2).not.toBe(swing1)
  })

  it('no swing when idle', () => {
    expect(char.getSwingAmount()).toBe(0)
  })

  it('no bob when idle', () => {
    expect(char.getBobAmount()).toBe(0)
  })
})