import React, { createContext, useContext, useRef, useEffect, useState, useCallback } from 'react'

// Module-level shared state that survives across React trees
const shared = {
  characterPos: { x: 0, y: 0, z: 0 },
  viewMode: 'third',
  listeners: new Set(),
  setViewMode(mode) {
    this.viewMode = typeof mode === 'function' ? mode(this.viewMode) : mode
    this.listeners.forEach(fn => fn())
  },
}

const GameContext = createContext(null)

export function GameProvider({ children }) {
  const characterPos = useRef(shared.characterPos)
  const [viewMode, setViewMode] = useState('third')

  // Sync React state with shared state
  const syncViewMode = useCallback((mode) => {
    const newMode = typeof mode === 'function' ? mode(viewMode) : mode
    setViewMode(newMode)
    shared.viewMode = newMode
    shared.listeners.forEach(fn => fn())
  }, [viewMode])

  // Keep shared in sync
  useEffect(() => {
    shared.characterPos = characterPos.current
    shared.viewMode = viewMode
    shared.setViewMode = syncViewMode
  }, [viewMode, syncViewMode])

  return (
    <GameContext.Provider value={{ characterPos, viewMode, setViewMode: syncViewMode }}>
      {children}
    </GameContext.Provider>
  )
}

// For components inside GameProvider (HUD)
export function useGame() {
  const ctx = useContext(GameContext)
  if (!ctx) throw new Error('useGame must be used within GameProvider')
  return ctx
}

// For components inside R3F Canvas (which can't access React context from outside)
export function useSharedGame() {
  const [_, forceUpdate] = useState(0)

  useEffect(() => {
    const listener = () => forceUpdate(n => n + 1)
    shared.listeners.add(listener)
    return () => shared.listeners.delete(listener)
  }, [])

  return {
    characterPos: { current: shared.characterPos },
    viewMode: shared.viewMode,
    setViewMode: (mode) => shared.setViewMode(mode),
  }
}
