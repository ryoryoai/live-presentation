import { useState, useEffect, useRef, useCallback } from 'react'
import type { SlideData, VideoCommand, VideoPlaybackState, AudioCommand, AudioPlaybackState } from '../../shared/types'

function getThemeBackgroundCSS(slide: SlideData): string {
  const bg = slide.themeBackground
  if (!bg) return slide.videoPath ? 'transparent' : (slide.background || '#000')
  if (slide.videoPath) return 'transparent'
  switch (bg.type) {
    case 'solid': return bg.color
    case 'gradient': {
      const dir: Record<string, string> = {
        horizontal: 'to right', vertical: 'to bottom', circular: 'circle',
        'diagonal-left': 'to bottom left', 'diagonal-right': 'to bottom right'
      }
      if (bg.gradientDirection === 'circular') return `radial-gradient(${dir[bg.gradientDirection]}, ${bg.gradientStart}, ${bg.gradientEnd})`
      return `linear-gradient(${dir[bg.gradientDirection] || 'to bottom'}, ${bg.gradientStart}, ${bg.gradientEnd})`
    }
    case 'image': return bg.imagePath ? `url(file://${bg.imagePath.replace(/\\/g, '/')}) center/cover no-repeat` : '#000'
    case 'transparent': return 'transparent'
    default: return slide.background || '#000'
  }
}

function getThemeFontStyle(slide: SlideData, isFooter: boolean = false): React.CSSProperties {
  const font = isFooter ? slide.themeFontFooter : slide.themeFontMain
  if (!font) {
    if (isFooter) return { fontSize: 24, color: '#ccc', fontFamily: 'sans-serif' }
    return {
      fontSize: slide.fontSize ?? 64,
      fontFamily: slide.fontFamily ?? 'sans-serif',
      color: slide.color ?? '#fff',
      fontWeight: 600
    }
  }
  const style: React.CSSProperties = {
    fontFamily: font.name,
    fontSize: font.size,
    color: font.color,
    fontWeight: font.bold ? 700 : 400,
    fontStyle: font.italic ? 'italic' : 'normal',
    lineHeight: 1.4 + font.lineSpacing * 0.05,
    letterSpacing: font.letterSpacing
  }
  if (font.outline) {
    style.WebkitTextStroke = `${font.outlineSize}px ${font.outlineColor}`
  }
  if (font.shadow) {
    style.textShadow = `${font.shadowSize}px ${font.shadowSize}px ${font.shadowSize * 2}px ${font.shadowColor}`
  }
  return style
}

function getAlignStyle(slide: SlideData, isFooter: boolean = false): React.CSSProperties {
  const align = isFooter ? slide.themeAlignFooter : slide.themeAlignMain
  if (!align) return { alignItems: 'center', justifyContent: 'center', textAlign: 'center' as const }
  const hMap: Record<string, string> = { left: 'flex-start', center: 'center', right: 'flex-end', justify: 'center' }
  const vMap: Record<string, string> = { top: 'flex-start', middle: 'center', bottom: 'flex-end' }
  return {
    alignItems: hMap[align.horizontal] || 'center',
    justifyContent: vMap[align.vertical] || 'center',
    textAlign: (align.horizontal === 'justify' ? 'justify' : align.horizontal) as React.CSSProperties['textAlign']
  }
}

function DisplayScreen(): JSX.Element {
  const [currentSlide, setCurrentSlide] = useState<SlideData | null>(null)
  const [previousSlide, setPreviousSlide] = useState<SlideData | null>(null)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [, setIsBlank] = useState(false)
  const [displayState, setDisplayStateLocal] = useState<string>('show')
  const transitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Video ping-pong: two video elements, activeVideo tracks which is "current"
  const videoARef = useRef<HTMLVideoElement | null>(null)
  const videoBRef = useRef<HTMLVideoElement | null>(null)
  const [activeVideo, setActiveVideo] = useState<'A' | 'B'>('A')
  const [videoAVisible, setVideoAVisible] = useState(false)
  const [videoBVisible, setVideoBVisible] = useState(false)
  const [videoASrc, setVideoASrc] = useState<string | null>(null)
  const [videoBSrc, setVideoBSrc] = useState<string | null>(null)

  // Audio element
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const currentAudioPathRef = useRef<string | null>(null)
  const lastAudioTimeUpdateRef = useRef<number>(0)

  // Throttle ref for timeupdate reporting
  const lastTimeUpdateRef = useRef<number>(0)

  // Track the current video path to detect changes
  const currentVideoPathRef = useRef<string | null>(null)

  // Get the active video element
  const getActiveVideoEl = useCallback((): HTMLVideoElement | null => {
    return activeVideo === 'A' ? videoARef.current : videoBRef.current
  }, [activeVideo])

  // Report video state back to main process
  const reportVideoState = useCallback(
    (videoEl: HTMLVideoElement, errorMsg: string | null = null) => {
      const state: VideoPlaybackState = {
        currentTime: videoEl.currentTime,
        duration: isNaN(videoEl.duration) ? 0 : videoEl.duration,
        isPlaying: !videoEl.paused && !videoEl.ended,
        isLoaded: videoEl.readyState >= 2,
        volume: videoEl.volume,
        isLooping: videoEl.loop,
        error: errorMsg
      }
      window.api.sendVideoState(state)
    },
    []
  )

  // Report audio state back to main process
  const reportAudioState = useCallback(
    (audioEl: HTMLAudioElement, errorMsg: string | null = null) => {
      const state: AudioPlaybackState = {
        currentTime: audioEl.currentTime,
        duration: isNaN(audioEl.duration) ? 0 : audioEl.duration,
        isPlaying: !audioEl.paused && !audioEl.ended,
        isLoaded: audioEl.readyState >= 2,
        volume: audioEl.volume,
        error: errorMsg
      }
      window.api.sendAudioState(state)
    },
    []
  )

  // Setup audio event listeners
  useEffect(() => {
    const audioEl = audioRef.current
    if (!audioEl) return

    const onTimeUpdate = (): void => {
      const now = Date.now()
      if (now - lastAudioTimeUpdateRef.current >= 100) {
        lastAudioTimeUpdateRef.current = now
        reportAudioState(audioEl)
      }
    }
    const onPlay = (): void => reportAudioState(audioEl)
    const onPause = (): void => reportAudioState(audioEl)
    const onEnded = (): void => reportAudioState(audioEl)
    const onLoadedMetadata = (): void => reportAudioState(audioEl)
    const onError = (): void => {
      const errorMsg = audioEl.error?.message ?? 'Unknown audio error'
      reportAudioState(audioEl, errorMsg)
    }

    audioEl.addEventListener('timeupdate', onTimeUpdate)
    audioEl.addEventListener('play', onPlay)
    audioEl.addEventListener('pause', onPause)
    audioEl.addEventListener('ended', onEnded)
    audioEl.addEventListener('loadedmetadata', onLoadedMetadata)
    audioEl.addEventListener('error', onError)

    return () => {
      audioEl.removeEventListener('timeupdate', onTimeUpdate)
      audioEl.removeEventListener('play', onPlay)
      audioEl.removeEventListener('pause', onPause)
      audioEl.removeEventListener('ended', onEnded)
      audioEl.removeEventListener('loadedmetadata', onLoadedMetadata)
      audioEl.removeEventListener('error', onError)
    }
  }, [reportAudioState])

  // Listen for audio commands from main process
  useEffect(() => {
    const unsub = window.api.onAudioCommand((cmd: AudioCommand) => {
      const audioEl = audioRef.current
      if (!audioEl) return

      switch (cmd.action) {
        case 'play':
          audioEl.play().catch(() => {})
          break
        case 'pause':
          audioEl.pause()
          break
        case 'seek':
          if (cmd.value !== undefined) {
            audioEl.currentTime = cmd.value
          }
          break
        case 'setVolume':
          if (cmd.value !== undefined) {
            audioEl.volume = Math.max(0, Math.min(1, cmd.value))
          }
          break
        case 'stop':
          audioEl.pause()
          audioEl.currentTime = 0
          break
      }
    })

    return () => { unsub() }
  }, [])

  // Handle audio transition when slide changes
  const handleAudioTransition = useCallback(
    (slideData: SlideData) => {
      const newAudioPath = slideData.audioPath ?? null
      const prevAudioPath = currentAudioPathRef.current
      const audioEl = audioRef.current

      currentAudioPathRef.current = newAudioPath

      if (!audioEl) return

      if (newAudioPath === null) {
        // No audio on new slide: stop
        audioEl.pause()
        audioEl.src = ''
        return
      }

      if (newAudioPath === prevAudioPath) {
        // Same audio continues, nothing to do
        return
      }

      // Different audio: switch source
      const fileUrl = `file://${newAudioPath.replace(/\\/g, '/')}`
      const volume = slideData.audioVolume ?? 1
      const autoPlay = slideData.audioAutoPlay ?? true

      audioEl.src = fileUrl
      audioEl.volume = volume
      if (autoPlay) {
        audioEl.play().catch(() => {})
      }
    },
    []
  )

  // Setup event listeners on a video element
  const setupVideoListeners = useCallback(
    (videoEl: HTMLVideoElement) => {
      const onTimeUpdate = (): void => {
        const now = Date.now()
        if (now - lastTimeUpdateRef.current >= 250) {
          lastTimeUpdateRef.current = now
          reportVideoState(videoEl)
        }
      }

      const onPlay = (): void => reportVideoState(videoEl)
      const onPause = (): void => reportVideoState(videoEl)
      const onEnded = (): void => reportVideoState(videoEl)
      const onLoadedMetadata = (): void => reportVideoState(videoEl)
      const onError = (): void => {
        const errorMsg = videoEl.error?.message ?? 'Unknown video error'
        reportVideoState(videoEl, errorMsg)
      }

      videoEl.addEventListener('timeupdate', onTimeUpdate)
      videoEl.addEventListener('play', onPlay)
      videoEl.addEventListener('pause', onPause)
      videoEl.addEventListener('ended', onEnded)
      videoEl.addEventListener('loadedmetadata', onLoadedMetadata)
      videoEl.addEventListener('error', onError)

      return () => {
        videoEl.removeEventListener('timeupdate', onTimeUpdate)
        videoEl.removeEventListener('play', onPlay)
        videoEl.removeEventListener('pause', onPause)
        videoEl.removeEventListener('ended', onEnded)
        videoEl.removeEventListener('loadedmetadata', onLoadedMetadata)
        videoEl.removeEventListener('error', onError)
      }
    },
    [reportVideoState]
  )

  // Setup video listeners for both video elements
  useEffect(() => {
    const cleanups: Array<() => void> = []
    if (videoARef.current) {
      cleanups.push(setupVideoListeners(videoARef.current))
    }
    if (videoBRef.current) {
      cleanups.push(setupVideoListeners(videoBRef.current))
    }
    return () => {
      cleanups.forEach((fn) => fn())
    }
  }, [setupVideoListeners])

  // Handle video transitions when slide changes
  const handleVideoTransition = useCallback(
    (slideData: SlideData) => {
      const newVideoPath = slideData.videoPath ?? null
      const prevVideoPath = currentVideoPathRef.current
      const duration = slideData.transitionDuration ?? 500

      currentVideoPathRef.current = newVideoPath

      if (newVideoPath === null) {
        // No video on new slide: fade out the active video
        if (activeVideo === 'A') {
          setVideoAVisible(false)
        } else {
          setVideoBVisible(false)
        }
        return
      }

      if (newVideoPath === prevVideoPath) {
        // Same video continues, nothing to do for video layer
        return
      }

      // Different video: crossfade using ping-pong
      const fileUrl = `file://${newVideoPath}`
      const volume = slideData.videoVolume ?? 1
      const loop = slideData.videoLoop ?? false
      const autoPlay = slideData.videoAutoPlay ?? true

      if (activeVideo === 'A') {
        // B becomes the new active
        setVideoBSrc(fileUrl)
        setActiveVideo('B')

        // Wait for next frame so src is applied, then configure and show
        requestAnimationFrame(() => {
          const videoB = videoBRef.current
          if (videoB) {
            videoB.volume = volume
            videoB.loop = loop
            videoB.currentTime = 0
            if (autoPlay) {
              videoB.play().catch(() => {})
            }
          }
          setVideoBVisible(true)
          // Fade out A after transition
          setTimeout(() => {
            setVideoAVisible(false)
            const videoA = videoARef.current
            if (videoA) {
              videoA.pause()
            }
          }, duration)
        })
      } else {
        // A becomes the new active
        setVideoASrc(fileUrl)
        setActiveVideo('A')

        requestAnimationFrame(() => {
          const videoA = videoARef.current
          if (videoA) {
            videoA.volume = volume
            videoA.loop = loop
            videoA.currentTime = 0
            if (autoPlay) {
              videoA.play().catch(() => {})
            }
          }
          setVideoAVisible(true)
          // Fade out B after transition
          setTimeout(() => {
            setVideoBVisible(false)
            const videoB = videoBRef.current
            if (videoB) {
              videoB.pause()
            }
          }, duration)
        })
      }
    },
    [activeVideo]
  )

  // Listen for video commands from main process
  useEffect(() => {
    const unsub = window.api.onVideoCommand((cmd: VideoCommand) => {
      const videoEl = getActiveVideoEl()
      if (!videoEl) return

      switch (cmd.action) {
        case 'play':
          videoEl.play().catch(() => {})
          break
        case 'pause':
          videoEl.pause()
          break
        case 'seek':
          if (cmd.value !== undefined) {
            videoEl.currentTime = cmd.value
          }
          break
        case 'setVolume':
          if (cmd.value !== undefined) {
            videoEl.volume = Math.max(0, Math.min(1, cmd.value))
          }
          break
        case 'setLoop':
          if (cmd.flag !== undefined) {
            videoEl.loop = cmd.flag
          }
          break
        case 'stop':
          videoEl.pause()
          videoEl.currentTime = 0
          break
      }
    })

    return () => {
      unsub()
    }
  }, [getActiveVideoEl])

  // Main slide + blank listeners
  useEffect(() => {
    const unsubSlide = window.api.onSlideUpdated((slideData: SlideData) => {
      const duration = slideData.transitionDuration ?? 500

      // Move current to previous for text transition
      setPreviousSlide(currentSlide)
      setCurrentSlide(slideData)
      setIsTransitioning(true)

      // Handle video layer transition
      handleVideoTransition(slideData)

      // Handle audio transition
      handleAudioTransition(slideData)

      // Clear previous timeout
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current)
      }

      // End text transition after duration
      transitionTimeoutRef.current = setTimeout(() => {
        setIsTransitioning(false)
        setPreviousSlide(null)
      }, duration)
    })

    const unsubBlank = window.api.onBlank(() => {
      setIsBlank(true)
      setDisplayStateLocal('blank')
    })

    const unsubUnblank = window.api.onUnblank(() => {
      setIsBlank(false)
      setDisplayStateLocal('show')
    })

    const unsubDisplayState = window.api.onDisplayState((state: string) => {
      setDisplayStateLocal(state)
      setIsBlank(state === 'blank')
    })

    return () => {
      unsubSlide()
      unsubBlank()
      unsubUnblank()
      unsubDisplayState()
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current)
      }
    }
  }, [currentSlide, handleVideoTransition, handleAudioTransition])

  const transitionDuration = currentSlide?.transitionDuration ?? 500

  const videoStyle = (visible: boolean, zOffset: number): React.CSSProperties => ({
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover' as const,
    opacity: visible ? 1 : 0,
    transition: `opacity ${transitionDuration}ms ease`,
    zIndex: zOffset,
    pointerEvents: 'none'
  })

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
      {/* Audio element (hidden) */}
      <audio ref={audioRef} preload="auto" style={{ display: 'none' }} />

      {/* Video layer A (z-index 0) */}
      <video
        ref={videoARef}
        src={videoASrc ?? undefined}
        style={videoStyle(videoAVisible, activeVideo === 'A' ? 0 : -1)}
        muted={false}
        playsInline
        preload="auto"
      />

      {/* Video layer B (z-index 0) */}
      <video
        ref={videoBRef}
        src={videoBSrc ?? undefined}
        style={videoStyle(videoBVisible, activeVideo === 'B' ? 0 : -1)}
        muted={false}
        playsInline
        preload="auto"
      />

      {/* Previous slide text (fading out) */}
      {previousSlide && isTransitioning && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            background: getThemeBackgroundCSS(previousSlide),
            opacity: 0,
            transition: `opacity ${transitionDuration}ms ease`,
            zIndex: 1
          }}
        >
          <div
            style={{
              flex: 1,
              display: 'flex',
              ...getAlignStyle(previousSlide),
              padding: '40px'
            }}
          >
            <p
              style={{
                ...getThemeFontStyle(previousSlide),
                whiteSpace: 'pre-line',
                textAlign: getAlignStyle(previousSlide).textAlign || 'center'
              }}
            >
              {previousSlide.text}
            </p>
          </div>
          {previousSlide.footer && (
            <div
              style={{
                display: 'flex',
                padding: '10px 40px 20px',
                ...getAlignStyle(previousSlide, true)
              }}
            >
              <p
                style={{
                  ...getThemeFontStyle(previousSlide, true),
                  whiteSpace: 'pre-line'
                }}
              >
                {previousSlide.footer}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Current slide text (fading in) - z-index 2, above video */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          background: currentSlide ? getThemeBackgroundCSS(currentSlide) : '#000',
          opacity: isTransitioning ? 0 : 1,
          transition: `opacity ${transitionDuration}ms ease`,
          zIndex: 2
        }}
        ref={(el) => {
          if (el && isTransitioning) {
            requestAnimationFrame(() => {
              el.style.opacity = '1'
            })
          }
        }}
      >
        {currentSlide ? (
          <>
            <div
              style={{
                flex: 1,
                display: 'flex',
                ...getAlignStyle(currentSlide),
                padding: '40px'
              }}
            >
              <p
                style={{
                  ...getThemeFontStyle(currentSlide),
                  whiteSpace: 'pre-line',
                  textAlign: getAlignStyle(currentSlide).textAlign || 'center'
                }}
              >
                {currentSlide.text}
              </p>
            </div>
            {currentSlide.footer && (
              <div
                style={{
                  display: 'flex',
                  padding: '10px 40px 20px',
                  ...getAlignStyle(currentSlide, true)
                }}
              >
                <p
                  style={{
                    ...getThemeFontStyle(currentSlide, true),
                    whiteSpace: 'pre-line'
                  }}
                >
                  {currentSlide.footer}
                </p>
              </div>
            )}
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <p style={{ color: '#333', fontSize: 24 }}>Waiting for slides...</p>
          </div>
        )}
      </div>

      {/* Black overlay for blank mode - z-index 100 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: '#000',
          zIndex: 100,
          opacity: displayState === 'blank' ? 1 : 0,
          transition: `opacity ${transitionDuration}ms ease`,
          pointerEvents: displayState === 'blank' ? 'auto' : 'none'
        }}
      />

      {/* Theme overlay: show theme background only, hide text - z-index 101 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: currentSlide ? getThemeBackgroundCSS(currentSlide) : '#000',
          zIndex: displayState === 'theme' ? 101 : -1,
          opacity: displayState === 'theme' ? 1 : 0,
          transition: `opacity ${transitionDuration}ms ease`,
          pointerEvents: displayState === 'theme' ? 'auto' : 'none'
        }}
      />

      {/* Desktop overlay: transparent - z-index 102 */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'transparent',
          zIndex: displayState === 'desktop' ? 102 : -1,
          opacity: displayState === 'desktop' ? 1 : 0,
          transition: `opacity ${transitionDuration}ms ease`,
          pointerEvents: displayState === 'desktop' ? 'auto' : 'none'
        }}
      />
    </div>
  )
}

export default DisplayScreen
