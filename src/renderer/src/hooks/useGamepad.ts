import { useState, useEffect, useRef, useCallback } from 'react'
import { useAppStore } from '../stores/appStore'

export interface GamepadState {
  connected: boolean
  controllerName: string | null
}

type GamepadAction = 'nextSlide' | 'prevSlide' | 'nextServiceItem' | 'prevServiceItem' | 'toggleBlank' | 'playPause'

// L単独・R単独どちらでも同じ動作になる共通マッピング
const BUTTON_MAP: Record<number, GamepadAction> = {
  0: 'nextSlide',        // R:A  / L:Left
  1: 'prevSlide',        // R:B  / L:Down
  2: 'toggleBlank',      // R:X  / L:Up
  3: 'playPause',        // R:Y  / L:Right
  4: 'prevServiceItem',  // R:-  / L:L
  5: 'nextServiceItem',  // R:R  / L:-(mapped)
  6: 'prevServiceItem',  // R:ZR / L:ZL
  7: 'nextServiceItem',  // R:ZR(alt) / L:ZL(alt)
  8: 'toggleBlank',      // R:+  / L:-
  9: 'playPause',        // R:Home / L:Capture
}

function fireAction(action: GamepadAction): void {
  const store = useAppStore.getState()
  switch (action) {
    case 'nextSlide': store.liveNextSlide(); break
    case 'prevSlide': store.livePrevSlide(); break
    case 'nextServiceItem': store.liveNextServiceItem(); break
    case 'prevServiceItem': store.livePrevServiceItem(); break
    case 'toggleBlank': store.toggleDisplayState('blank'); break
    case 'playPause': {
      const { isPlaying } = store.videoPlaybackState
      if (isPlaying) store.pauseVideo()
      else store.playVideo()
      break
    }
  }
}

const AXIS_THRESHOLD = 0.5

export function useGamepad(): GamepadState {
  const [gamepadIndex, setGamepadIndex] = useState<number | null>(null)
  const [controllerName, setControllerName] = useState<string | null>(null)
  const gamepadIndexRef = useRef<number | null>(null)
  const prevButtonsRef = useRef<boolean[]>([])
  const axisActiveRef = useRef<Record<string, boolean>>({})
  const rafIdRef = useRef<number>(0)

  // Keep ref in sync with state
  useEffect(() => {
    gamepadIndexRef.current = gamepadIndex
  }, [gamepadIndex])

  // Connection lifecycle
  useEffect(() => {
    const onConnect = (e: GamepadEvent): void => {
      setGamepadIndex(e.gamepad.index)
      setControllerName(e.gamepad.id)
    }
    const onDisconnect = (e: GamepadEvent): void => {
      if (e.gamepad.index === gamepadIndexRef.current) {
        setGamepadIndex(null)
        setControllerName(null)
        prevButtonsRef.current = []
        axisActiveRef.current = {}
      }
    }
    window.addEventListener('gamepadconnected', onConnect)
    window.addEventListener('gamepaddisconnected', onDisconnect)
    return () => {
      window.removeEventListener('gamepadconnected', onConnect)
      window.removeEventListener('gamepaddisconnected', onDisconnect)
    }
  }, [])

  // Polling loop
  const poll = useCallback((): void => {
    if (gamepadIndexRef.current === null) return

    const gp = navigator.getGamepads()[gamepadIndexRef.current]
    if (!gp) {
      rafIdRef.current = requestAnimationFrame(poll)
      return
    }

    // Button rising-edge detection
    const prevButtons = prevButtonsRef.current
    const currButtons = gp.buttons.map(b => b.pressed)

    for (let i = 0; i < currButtons.length; i++) {
      if (currButtons[i] && !prevButtons[i]) {
        const action = BUTTON_MAP[i]
        if (action) fireAction(action)
      }
    }
    prevButtonsRef.current = currButtons

    // Axis return-to-center navigation
    const axes = gp.axes
    if (axes.length >= 2) {
      // X axis: left/right → prev/next slide
      if (axes[0] < -AXIS_THRESHOLD) {
        if (!axisActiveRef.current['left']) {
          axisActiveRef.current['left'] = true
          fireAction('prevSlide')
        }
      } else {
        axisActiveRef.current['left'] = false
      }

      if (axes[0] > AXIS_THRESHOLD) {
        if (!axisActiveRef.current['right']) {
          axisActiveRef.current['right'] = true
          fireAction('nextSlide')
        }
      } else {
        axisActiveRef.current['right'] = false
      }

      // Y axis: up/down → prev/next service item
      if (axes[1] < -AXIS_THRESHOLD) {
        if (!axisActiveRef.current['up']) {
          axisActiveRef.current['up'] = true
          fireAction('prevServiceItem')
        }
      } else {
        axisActiveRef.current['up'] = false
      }

      if (axes[1] > AXIS_THRESHOLD) {
        if (!axisActiveRef.current['down']) {
          axisActiveRef.current['down'] = true
          fireAction('nextServiceItem')
        }
      } else {
        axisActiveRef.current['down'] = false
      }
    }

    rafIdRef.current = requestAnimationFrame(poll)
  }, [])

  // Start/stop polling based on connection
  useEffect(() => {
    if (gamepadIndex !== null) {
      rafIdRef.current = requestAnimationFrame(poll)
    }
    return () => cancelAnimationFrame(rafIdRef.current)
  }, [gamepadIndex, poll])

  return {
    connected: gamepadIndex !== null,
    controllerName
  }
}
