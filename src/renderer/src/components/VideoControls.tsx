import { useAppStore } from '../stores/appStore'

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function VideoControls(): JSX.Element {
  const {
    videoPlaybackState,
    playVideo, pauseVideo, stopVideo,
    seekVideo, setVideoVolume, setVideoLoop
  } = useAppStore()

  const { currentTime, duration, isPlaying, isLoaded, volume, isLooping } = videoPlaybackState

  return (
    <div className="video-controls">
      {/* Play/Pause */}
      <button
        className="btn-icon"
        onClick={() => isPlaying ? pauseVideo() : playVideo()}
        disabled={!isLoaded}
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? '||' : '\u25B6'}
      </button>

      {/* Stop */}
      <button
        className="btn-icon"
        onClick={stopVideo}
        disabled={!isLoaded}
        title="Stop"
      >
        \u25A0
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
        onChange={(e) => seekVideo(parseFloat(e.target.value))}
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
        onChange={(e) => setVideoVolume(parseFloat(e.target.value))}
        title={`Volume: ${Math.round(volume * 100)}%`}
      />

      {/* Loop toggle */}
      <button
        className={`video-loop-toggle ${isLooping ? 'active' : ''}`}
        onClick={() => setVideoLoop(!isLooping)}
        title={isLooping ? 'Loop: ON' : 'Loop: OFF'}
      >
        Loop
      </button>
    </div>
  )
}
