import { vi } from 'vitest'

// Mock requestAnimationFrame
vi.stubGlobal('requestAnimationFrame', (cb) => setTimeout(cb, 16))
vi.stubGlobal('cancelAnimationFrame', (id) => clearTimeout(id))

// Mock PointerLock API
Element.prototype.requestPointerLock = vi.fn()
document.pointerLockElement = null

// Mock ResizeObserver for @react-three/fiber
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverMock)

// Mock console.error to avoid React warnings noise
vi.spyOn(console, 'error').mockImplementation(() => {})
