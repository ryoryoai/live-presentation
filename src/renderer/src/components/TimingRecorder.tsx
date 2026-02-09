import { useState, useEffect, useRef, useCallback } from 'react'
import type { TimingEntry } from '../../../shared/types'

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

interface TimingRecorderProps {
  audioPath: string
  lines: string[]
  songTitle: string
  existingTimingData?: TimingEntry[]
  onSave: (timingData: TimingEntry[]) => void
  onCancel: () => void
}

export default function TimingRecorder({
  audioPath,
  lines,
  songTitle,
  existingTimingData,
  onSave,
  onCancel
}: TimingRecorderProps): JSX.Element {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isLoaded, setIsLoaded] = useState(false)
  const [marks, setMarks] = useState<number[]>(() => {
    if (existingTimingData && existingTimingData.length > 0) {
      return existingTimingData.map((t) => t.start)
    }
    return []
  })
  const [currentMarkIndex, setCurrentMarkIndex] = useState(() => {
    if (existingTimingData && existingTimingData.length > 0) {
      return existingTimingData.length
    }
    return 0
  })

  // Sync mark index with marks length
  useEffect(() => {
    setCurrentMarkIndex(marks.length)
  }, [marks])

  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current
    if (audio) {
      setCurrentTime(audio.currentTime)
    }
  }, [])

  const handleLoadedMetadata = useCallback(() => {
    const audio = audioRef.current
    if (audio) {
      setDuration(audio.duration)
      setIsLoaded(true)
    }
  }, [])

  const handleEnded = useCallback(() => {
    setIsPlaying(false)
  }, [])

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current
    if (!audio || !isLoaded) return
    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      audio.play()
      setIsPlaying(true)
    }
  }, [isPlaying, isLoaded])

  const handleStop = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    audio.currentTime = 0
    setIsPlaying(false)
    setCurrentTime(0)
  }, [])

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current
    if (!audio) return
    const time = parseFloat(e.target.value)
    audio.currentTime = time
    setCurrentTime(time)
  }, [])

  const markCurrentTime = useCallback(() => {
    const audio = audioRef.current
    if (!audio || currentMarkIndex >= lines.length) return
    const time = audio.currentTime
    setMarks((prev) => {
      const updated = [...prev]
      updated[currentMarkIndex] = time
      return updated
    })
  }, [currentMarkIndex, lines.length])

  const handleReset = useCallback(() => {
    setMarks([])
    setCurrentMarkIndex(0)
    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.currentTime = 0
      setIsPlaying(false)
      setCurrentTime(0)
    }
  }, [])

  const handleSave = useCallback(() => {
    if (marks.length === 0) return
    const timingData: TimingEntry[] = marks.map((start, i) => {
      const end = i < marks.length - 1 ? marks[i + 1] : duration
      return { start, end, text: lines[i] }
    })
    onSave(timingData)
  }, [marks, duration, lines, onSave])

  // Keyboard handler: Space/Enter to mark or toggle play
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        if (!isPlaying && currentMarkIndex === 0 && marks.length === 0) {
          // Not playing yet, start playback
          togglePlayPause()
        } else if (isPlaying && currentMarkIndex < lines.length) {
          // Playing: mark current line
          markCurrentTime()
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isPlaying, currentMarkIndex, marks.length, lines.length, togglePlayPause, markCurrentTime])

  const allMarked = marks.length >= lines.length

  return (
    <div className="timing-recorder">
      <div className="timing-recorder-header">
        <h3>Timing Recorder - {songTitle}</h3>
      </div>

      <audio
        ref={audioRef}
        src={`file://${audioPath.replace(/\\/g, '/')}`}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
      />

      {/* Transport controls */}
      <div className="timing-recorder-transport">
        <button
          className="btn-icon"
          onClick={togglePlayPause}
          disabled={!isLoaded}
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? '||' : '\u25B6'}
        </button>
        <button
          className="btn-icon"
          onClick={handleStop}
          disabled={!isLoaded}
          title="Stop"
        >
          {'\u25A0'}
        </button>
        <span className="video-time">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
        <input
          type="range"
          className="video-seek-bar"
          min={0}
          max={duration || 0}
          step={0.1}
          value={currentTime}
          onChange={handleSeek}
          disabled={!isLoaded}
        />
      </div>

      {/* Lines list */}
      <div className="timing-recorder-lines">
        {lines.map((line, i) => {
          const isMarked = i < marks.length
          const isCurrent = i === currentMarkIndex
          return (
            <div
              key={i}
              className={`timing-line ${isMarked ? 'marked' : ''} ${isCurrent ? 'current' : ''}`}
            >
              <span className="timing-line-status">
                {isMarked ? '\u2713' : isCurrent ? '\u2192' : ''}
              </span>
              <span className="timing-line-text">{line}</span>
              {isMarked && (
                <span className="timing-line-time">({formatTime(marks[i])})</span>
              )}
            </div>
          )
        })}
      </div>

      {/* Instructions */}
      <div className="timing-recorder-hint">
        {allMarked
          ? 'All lines marked. Save or Reset to redo.'
          : isPlaying
            ? 'Press Space/Enter to mark the next line'
            : 'Press Space/Enter or Play to start'}
      </div>

      {/* Actions */}
      <div className="timing-recorder-actions">
        <button className="btn btn-secondary" onClick={handleReset}>Reset</button>
        <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={marks.length === 0}>
          Save
        </button>
      </div>
    </div>
  )
}
