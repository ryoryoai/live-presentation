import { useEffect, useRef } from 'react'
import { useAppStore } from '../stores/appStore'

export function useAutoAdvance(): void {
  const autoAdvanceEnabled = useAppStore((s) => s.autoAdvanceEnabled)
  const currentTimingData = useAppStore((s) => s.currentTimingData)
  const audioPlaybackState = useAppStore((s) => s.audioPlaybackState)
  const currentSlideIndex = useAppStore((s) => s.currentSlideIndex)
  const slides = useAppStore((s) => s.slides)

  // Track if user has manually navigated (pause auto-advance until audio catches up)
  const autoAdvancePausedRef = useRef(false)
  const lastAutoSlideRef = useRef(-1)

  // Detect manual navigation
  const prevSlideIndexRef = useRef(currentSlideIndex)
  useEffect(() => {
    if (prevSlideIndexRef.current !== currentSlideIndex) {
      // Check if this was a manual change (not from auto-advance)
      if (lastAutoSlideRef.current !== currentSlideIndex) {
        autoAdvancePausedRef.current = true
      }
      prevSlideIndexRef.current = currentSlideIndex
    }
  }, [currentSlideIndex])

  useEffect(() => {
    if (!autoAdvanceEnabled || currentTimingData.length === 0 || !audioPlaybackState.isPlaying) {
      return
    }

    const currentTime = audioPlaybackState.currentTime

    // Find which timing entry matches the current audio time
    const targetIndex = currentTimingData.findIndex(
      (entry) => currentTime >= entry.start && currentTime < entry.end
    )

    if (targetIndex < 0 || targetIndex >= slides.length) return
    if (targetIndex === currentSlideIndex) {
      // Audio caught up to current slide - resume auto-advance
      autoAdvancePausedRef.current = false
      return
    }

    // If user manually navigated, wait until audio time catches up
    if (autoAdvancePausedRef.current) {
      // Check if audio has reached or passed the current slide's timing
      const currentEntry = currentTimingData[currentSlideIndex]
      if (currentEntry && currentTime >= currentEntry.start && currentTime < currentEntry.end) {
        autoAdvancePausedRef.current = false
      }
      return
    }

    // Auto-advance to the target slide
    lastAutoSlideRef.current = targetIndex
    useAppStore.getState().goToSlide(targetIndex)
  }, [autoAdvanceEnabled, currentTimingData, audioPlaybackState.currentTime, audioPlaybackState.isPlaying, currentSlideIndex, slides.length])
}
