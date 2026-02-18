import { useEffect, useRef } from 'react'
import { useAppStore } from '../stores/appStore'

export function useAutoAdvance(): void {
  const autoAdvanceEnabled = useAppStore((s) => s.autoAdvanceEnabled)
  const timingData = useAppStore((s) => s.live.timingData)
  const audioPlaybackState = useAppStore((s) => s.audioPlaybackState)
  const liveSlideIndex = useAppStore((s) => s.live.slideIndex)
  const liveSlideCount = useAppStore((s) => s.live.slides.length)

  // Track if user has manually navigated (pause auto-advance until audio catches up)
  const autoAdvancePausedRef = useRef(false)
  const lastAutoSlideRef = useRef(-1)

  // Detect manual navigation
  const prevSlideIndexRef = useRef(liveSlideIndex)
  useEffect(() => {
    if (prevSlideIndexRef.current !== liveSlideIndex) {
      if (lastAutoSlideRef.current !== liveSlideIndex) {
        autoAdvancePausedRef.current = true
      }
      prevSlideIndexRef.current = liveSlideIndex
    }
  }, [liveSlideIndex])

  useEffect(() => {
    if (!autoAdvanceEnabled || timingData.length === 0 || !audioPlaybackState.isPlaying) {
      return
    }

    const currentTime = audioPlaybackState.currentTime

    // Find which timing entry matches the current audio time
    const targetIndex = timingData.findIndex(
      (entry) => currentTime >= entry.start && currentTime < entry.end
    )

    if (targetIndex < 0 || targetIndex >= liveSlideCount) return
    if (targetIndex === liveSlideIndex) {
      // Audio caught up to current slide - resume auto-advance
      autoAdvancePausedRef.current = false
      return
    }

    // If user manually navigated, wait until audio time catches up
    if (autoAdvancePausedRef.current) {
      const currentEntry = timingData[liveSlideIndex]
      if (currentEntry && currentTime >= currentEntry.start && currentTime < currentEntry.end) {
        autoAdvancePausedRef.current = false
      }
      return
    }

    // Auto-advance to the target slide
    lastAutoSlideRef.current = targetIndex
    useAppStore.getState().liveGoToSlide(targetIndex)
  }, [autoAdvanceEnabled, timingData, audioPlaybackState.currentTime, audioPlaybackState.isPlaying, liveSlideIndex, liveSlideCount])
}
