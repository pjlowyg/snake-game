import React from 'react'
import { useGame } from './GameContext'

export function HUD() {
  const { viewMode } = useGame()

  return (
    <div className="hud-overlay">
      {/* Crosshair */}
      <div className="crosshair">
        <div className="crosshair-line horizontal" />
        <div className="crosshair-line vertical" />
        <div className="crosshair-dot" />
      </div>

      {/* Controls hint */}
      <div className="controls-hint">
        <span><kbd>WASD</kbd> Move</span>
        <span><kbd>Space</kbd> Jump</span>
        <span><kbd>V</kbd> View</span>
        <span><kbd>Scroll</kbd> Zoom</span>
        <span className="view-indicator">{viewMode === 'first' ? 'First Person' : 'Third Person'}</span>
      </div>

      <style>{`
.hud-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 100;
}

.crosshair {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.crosshair-line {
  background: rgba(255, 255, 255, 0.7);
  position: absolute;
}

.crosshair-line.horizontal {
  width: 20px;
  height: 2px;
}

.crosshair-line.vertical {
  width: 2px;
  height: 20px;
}

.crosshair-dot {
  width: 4px;
  height: 4px;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 50%;
}

.controls-hint {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 16px;
  background: rgba(0, 0, 0, 0.4);
  padding: 6px 16px;
  border-radius: 8px;
  backdrop-filter: blur(4px);
  font-family: 'Segoe UI', sans-serif;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.controls-hint kbd {
  background: rgba(255, 255, 255, 0.15);
  padding: 1px 6px;
  border-radius: 3px;
  font-size: 12px;
  font-weight: 600;
  color: #fff;
}

.view-indicator {
  color: #4ade80;
  font-weight: 600;
}
`}</style>
    </div>
  )
}
