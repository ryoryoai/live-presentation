import { useAppStore } from '../stores/appStore'

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function AudioControls(): JSX.Element {
  const {
    audioPlaybackState,
    playAudio, pauseAudio, stopAudio,
    seekAudio, setAudioVolume,
    autoAdvanceEnabled, setAutoAdvanceEnabled,
    currentTimingData
  } = useAppStore()

  const { currentTime, duration, isPlaying, isLoaded, volume } = audioPlaybackState
  const hasTimingData = currentTimingData.length > 0

  return (
    <div className="video-controls">
      {/* Play/Pause */}
      <button
        className="btn-icon"
        onClick={() => isPlaying ? pauseAudio() : playAudio()}
        disabled={!isLoaded}
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? '||' : '\u25B6'}
      </button>

      {/* Stop */}
      <button
        className="btn-icon"
        onClick={stopAudio}
        disabled={!isLoaded}
        title="Stop"
      >
        {'\u25A0'}
      </button>

      {/* Time display */}
      <span className="video-time">
        {formatTime(currentTime)} / {formatTime(duration)}
      </span>

      {/* Seek bar */}
      <input
        type="range"
        className="video-seek-bar"
        min={0}
        max={duration || 0}
        step={0.1}
        value={currentTime}
        onChange={(e) => seekAudio(parseFloat(e.target.value))}
        disabled={!isLoaded}
      />

      {/* Volume */}
      <input
        type="range"
        className="video-volume"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        onChange={(e) => setAudioVolume(parseFloat(e.target.value))}
        title={`Volume: ${Math.round(volume * 100)}%`}
      />

      {/* Auto-advance toggle */}
      {hasTimingData && (
        <button
          className={`video-loop-toggle ${autoAdvanceEnabled ? 'active' : ''}`}
          onClick={() => setAutoAdvanceEnabled(!autoAdvanceEnabled)}
          title={autoAdvanceEnabled ? 'Auto-advance: ON' : 'Auto-advance: OFF'}
        >
          Auto
        </button>
      )}
    </div>
  )
}
