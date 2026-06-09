import React from 'react'
import { GameProvider } from './components/GameContext'
import { SceneSetup } from './components/SceneSetup'
import { HUD } from './components/HUD'
import './App.css'

function App() {
  return (
    <GameProvider>
      <div className="game-container">
        <SceneSetup />
        <HUD />
      </div>
    </GameProvider>
  )
}

export default App
