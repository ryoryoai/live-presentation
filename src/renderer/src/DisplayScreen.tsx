import { useState, useEffect, useRef } from 'react'

interface SlideData {
  text: string
  fontSize?: number
  fontFamily?: string
  color?: string
  background?: string
  transition?: 'fade' | 'slide-left' | 'slide-right' | 'none'
  transitionDuration?: number
}

function DisplayScreen(): JSX.Element {
  const [currentSlide, setCurrentSlide] = useState<SlideData | null>(null)
  const [previousSlide, setPreviousSlide] = useState<SlideData | null>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [isBlank, setIsBlank] = useState(false)
  const transitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const unsubSlide = window.api.onSlideUpdated((slideData) => {
      const duration = slideData.transitionDuration ?? 500

      // Move current to previous for transition
      setPreviousSlide(currentSlide)
      setCurrentSlide(slideData)
      setIsTransitioning(true)

      // Clear previous timeout
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current)
      }

      // End transition after duration
      transitionTimeoutRef.current = setTimeout(() => {
        setIsTransitioning(false)
        setPreviousSlide(null)
      }, duration)
    })

    const unsubBlank = window.api.onBlank(() => {
      setIsBlank(true)
    })

    const unsubUnblank = window.api.onUnblank(() => {
      setIsBlank(false)
    })

    return () => {
      unsubSlide()
      unsubBlank()
      unsubUnblank()
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current)
      }
    }
  }, [currentSlide])

  const transitionDuration = currentSlide?.transitionDuration ?? 500

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        position: 'relative',
        overflow: 'hidden',
        background: '#000'
      }}
    >
      {/* Black overlay for blank mode */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: '#000',
          zIndex: 100,
          opacity: isBlank ? 1 : 0,
          transition: `opacity ${transitionDuration}ms ease`,
          pointerEvents: isBlank ? 'auto' : 'none'
        }}
      />

      {/* Previous slide (fading out) */}
      {previousSlide && isTransitioning && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: previousSlide.background || '#000',
            opacity: 0,
            transition: `opacity ${transitionDuration}ms ease`,
            zIndex: 1
          }}
        >
          <p
            style={{
              fontSize: previousSlide.fontSize ?? 64,
              fontFamily: previousSlide.fontFamily ?? 'sans-serif',
              color: previousSlide.color ?? '#fff',
              textAlign: 'center',
              whiteSpace: 'pre-line',
              lineHeight: 1.4,
              padding: '40px',
              fontWeight: 600
            }}
          >
            {previousSlide.text}
          </p>
        </div>
      )}

      {/* Current slide (fading in) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: currentSlide?.background || '#000',
          opacity: isTransitioning ? 0 : 1,
          transition: `opacity ${transitionDuration}ms ease`,
          zIndex: 2
        }}
        // Force opacity to 1 after mount
        ref={(el) => {
          if (el && isTransitioning) {
            requestAnimationFrame(() => {
              el.style.opacity = '1'
            })
          }
        }}
      >
        {currentSlide ? (
          <p
            style={{
              fontSize: currentSlide.fontSize ?? 64,
              fontFamily: currentSlide.fontFamily ?? 'sans-serif',
              color: currentSlide.color ?? '#fff',
              textAlign: 'center',
              whiteSpace: 'pre-line',
              lineHeight: 1.4,
              padding: '40px',
              fontWeight: 600
            }}
          >
            {currentSlide.text}
          </p>
        ) : (
          <p style={{ color: '#333', fontSize: 24 }}>Waiting for slides...</p>
        )}
      </div>
    </div>
  )
}

export default DisplayScreen
