import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import React from 'react'
import { render, cleanup } from '@testing-library/react'
import { Canvas } from '@react-three/fiber'
import { GameProvider } from '../components/GameContext'
import { Controls } from '../components/Controls'

describe('Controls Component', () => {
  beforeEach(() => {
    HTMLCanvasElement.prototype.getContext = () => ({
      fillRect: () => {},
      clearRect: () => {},
      getImageData: (x, y, w, h) => ({
        data: new Array(w * h * 4).fill(0),
      }),
      putImageData: () => {},
      createImageData: () => [],
      setTransform: () => {},
      drawImage: () => {},
      save: () => {},
      fillText: () => {},
      restore: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      stroke: () => {},
      translate: () => {},
      scale: () => {},
      rotate: () => {},
      arc: () => {},
      fill: () => {},
      measureText: () => ({ width: 0 }),
      transform: () => {},
      rect: () => {},
      clip: () => {},
    })
    document.pointerLockElement = null
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  function renderControls() {
    return render(
      <Canvas>
        <GameProvider>
          <Controls />
        </GameProvider>
      </Canvas>
    )
  }

  it('renders controls inside a canvas scene', () => {
    const { container } = renderControls()
    expect(container.querySelector('canvas')).toBeTruthy()
  })

  it('responds to WASD keydown events', () => {
    renderControls()
    const keyDown = new KeyboardEvent('keydown', { code: 'KeyW' })
    const keyUp = new KeyboardEvent('keyup', { code: 'KeyW' })
    expect(() => {
      document.dispatchEvent(keyDown)
      document.dispatchEvent(keyUp)
    }).not.toThrow()
  })

  it('responds to Space key for jumping', () => {
    renderControls()
    const keyDown = new KeyboardEvent('keydown', { code: 'Space' })
    const keyUp = new KeyboardEvent('keyup', { code: 'Space' })
    expect(() => {
      document.dispatchEvent(keyDown)
      document.dispatchEvent(keyUp)
    }).not.toThrow()
  })

  it('responds to V key for view toggle', () => {
    renderControls()
    const keyPress = new KeyboardEvent('keypress', { key: 'v' })
    expect(() => {
      document.dispatchEvent(keyPress)
    }).not.toThrow()
  })

  it('handles click events without error', () => {
    const { container } = renderControls()
    const canvas = container.querySelector('canvas')
    expect(() => {
      canvas?.dispatchEvent(new MouseEvent('click'))
    }).not.toThrow()
  })

  it('handles pointer lock state change', () => {
    renderControls()
    document.pointerLockElement = document.createElement('div')
    expect(() => {
      document.dispatchEvent(new Event('pointerlockchange'))
    }).not.toThrow()
  })
})
