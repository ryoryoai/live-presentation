import { useState, useCallback, DragEvent } from 'react'

const DEFAULT_ACCEPT = ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.m4v', '.ogv']

interface DropZoneProps {
  onFileDrop: (filePath: string) => void
  accept?: string[]
  label?: string
}

type ElectronFileWithPath = File & { path?: string }

export default function DropZone({
  onFileDrop,
  accept = DEFAULT_ACCEPT,
  label = 'Drop video file here or click to browse'
}: DropZoneProps): JSX.Element {
  const [isDragOver, setIsDragOver] = useState(false)

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    const files = e.dataTransfer.files
    if (files.length === 0) return

    const file = files[0]
    const ext = '.' + file.name.split('.').pop()?.toLowerCase()
    if (!accept.includes(ext)) return

    // Electron exposes file.path on the File object
    const filePath = (file as ElectronFileWithPath).path
    if (filePath) {
      onFileDrop(filePath)
    }
  }, [accept, onFileDrop])

  const handleClick = useCallback(async () => {
    const filePath = await window.api.showOpenVideoDialog()
    if (filePath) {
      onFileDrop(filePath)
    }
  }, [onFileDrop])

  return (
    <div
      className={`drop-zone ${isDragOver ? 'drag-over' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      <span className="drop-zone-icon">+</span>
      {label}
    </div>
  )
}
