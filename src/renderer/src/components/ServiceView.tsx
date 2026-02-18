import { useState, useEffect, useCallback } from 'react'
import { useAppStore } from '../stores/appStore'
import type { Service, ServiceItem, SongServiceItem, ScriptureServiceItem, CustomServiceItem, MediaServiceItem, PresentationServiceItem, TimingEntry } from '../../../shared/types'
import DropZone from './DropZone'
import TimingRecorder from './TimingRecorder'

function ServiceEditor({
  service,
  onSave,
  onCancel
}: {
  service: Service | null
  onSave: (data: Omit<Service, 'id' | 'createdAt' | 'updatedAt'>) => void
  onCancel: () => void
}): JSX.Element {
  const { songs } = useAppStore()
  const [name, setName] = useState(service?.name || '')
  const [date, setDate] = useState(service?.date || new Date().toISOString().split('T')[0])
  const [items, setItems] = useState<ServiceItem[]>(service?.items || [])
  const [showSongPicker, setShowSongPicker] = useState(false)
  const [driveUrl, setDriveUrl] = useState('')
  const [driveProgress, setDriveProgress] = useState<{ downloaded: number; total: number } | null>(null)
  const [pdfProgress, setPdfProgress] = useState<string | null>(null)
  const [recordingIndex, setRecordingIndex] = useState<number | null>(null)

  const addPresentationImages = async (): Promise<void> => {
    const filePaths = await window.api.showPresentationImageDialog()
    if (!filePaths || filePaths.length === 0) return
    const name = prompt('Presentation name:') || 'Untitled Presentation'
    const meta = await window.api.importPresentationImages(filePaths, name)
    const item: PresentationServiceItem = {
      id: crypto.randomUUID(),
      type: 'presentation',
      title: meta.name,
      presentationId: meta.id,
      pageCount: meta.pageCount,
      pages: meta.pagePaths
    }
    setItems([...items, item])
  }

  const addPresentationPdf = async (): Promise<void> => {
    const filePath = await window.api.showPresentationPdfDialog()
    if (!filePath) return
    const name = prompt('Presentation name:') || filePath.split(/[\\/]/).pop()?.replace('.pdf', '') || 'PDF'
    try {
      setPdfProgress('Loading PDF...')
      const pdfData = await window.api.readPdfFile(filePath)
      const pdfjsLib = await import('pdfjs-dist')
      pdfjsLib.GlobalWorkerOptions.workerSrc = ''
      const pdf = await pdfjsLib.getDocument({ data: pdfData }).promise
      const totalPages = pdf.numPages
      const pageBuffers: ArrayBuffer[] = []
      for (let i = 1; i <= totalPages; i++) {
        setPdfProgress(`Rendering page ${i}/${totalPages}...`)
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: 1920 / page.getViewport({ scale: 1 }).width })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext('2d')!
        await page.render({ canvas, canvasContext: ctx, viewport }).promise
        const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'))
        const arrayBuffer = await blob.arrayBuffer()
        pageBuffers.push(arrayBuffer)
      }
      setPdfProgress('Saving pages...')
      const meta = await window.api.savePresentationPdfPages(pageBuffers, name, filePath)
      const item: PresentationServiceItem = {
        id: crypto.randomUUID(),
        type: 'presentation',
        title: meta.name,
        presentationId: meta.id,
        pageCount: meta.pageCount,
        pages: meta.pagePaths
      }
      setItems([...items, item])
    } catch (err) {
      console.error('PDF import failed:', err)
    } finally {
      setPdfProgress(null)
    }
  }

  const addVideo = async (filePath: string): Promise<void> => {
    const meta = await window.api.importVideoFile(filePath)
    const item: MediaServiceItem = {
      id: crypto.randomUUID(),
      type: 'media',
      title: meta.originalName,
      filePath: meta.filePath,
      mediaType: 'video',
      thumbnailPath: meta.thumbnailPath,
      duration: meta.duration,
      loop: false
    }
    setItems([...items, item])
  }

  const addVideoFromDialog = async (): Promise<void> => {
    const filePath = await window.api.showOpenVideoDialog()
    if (filePath) await addVideo(filePath)
  }

  const handleDriveDownload = async (): Promise<void> => {
    if (!driveUrl.trim()) return
    try {
      setDriveProgress({ downloaded: 0, total: 0 })
      const unsub = window.api.onDriveDownloadProgress((p) => setDriveProgress(p))
      const meta = await window.api.downloadDriveVideo(driveUrl)
      unsub()
      setDriveProgress(null)
      setDriveUrl('')
      const item: MediaServiceItem = {
        id: crypto.randomUUID(),
        type: 'media',
        title: meta.originalName,
        filePath: meta.filePath,
        mediaType: 'video',
        thumbnailPath: meta.thumbnailPath,
        duration: meta.duration,
        loop: false
      }
      setItems([...items, item])
    } catch (err) {
      setDriveProgress(null)
      console.error('Drive download failed:', err)
    }
  }

  const addSong = (songId: string): void => {
    const song = songs.find((s) => s.id === songId)
    if (!song) return
    const item: SongServiceItem = {
      id: crypto.randomUUID(),
      type: 'song',
      title: song.title,
      songId: song.id,
      selectedVerses: song.verses.map((v) => v.label)
    }
    setItems([...items, item])
    setShowSongPicker(false)
  }

  const addScripture = (): void => {
    const reference = prompt('Enter scripture reference (e.g. John 3:16):')
    if (!reference) return
    const text = prompt('Enter scripture text:') || ''
    const item: ScriptureServiceItem = {
      id: crypto.randomUUID(),
      type: 'scripture',
      title: reference,
      reference,
      text
    }
    setItems([...items, item])
  }

  const addCustomSlide = (): void => {
    const item: CustomServiceItem = {
      id: crypto.randomUUID(),
      type: 'custom',
      title: 'Custom Slide',
      slides: [{ text: '', background: '#1a1a2e', color: '#ffffff', fontSize: 64, transition: 'fade', transitionDuration: 500 }]
    }
    setItems([...items, item])
  }

  const addAudioToSong = async (index: number): Promise<void> => {
    const filePath = await window.api.showOpenAudioDialog()
    if (!filePath) return
    const destPath = await window.api.importAudioFile(filePath)
    const updated = [...items]
    const songItem = updated[index] as SongServiceItem
    updated[index] = { ...songItem, audioPath: destPath }
    setItems(updated)
  }

  const addTimingToSong = async (index: number): Promise<void> => {
    const filePath = await window.api.showOpenTimingDialog()
    if (!filePath) return
    const timingData: TimingEntry[] = await window.api.importTimingFile(filePath)
    const updated = [...items]
    const songItem = updated[index] as SongServiceItem
    updated[index] = { ...songItem, timingData }
    setItems(updated)
  }

  const removeItem = (index: number): void => {
    setItems(items.filter((_, i) => i !== index))
  }

  const moveItem = (from: number, to: number): void => {
    if (to < 0 || to >= items.length) return
    const updated = [...items]
    const [moved] = updated.splice(from, 1)
    updated.splice(to, 0, moved)
    setItems(updated)
  }

  return (
    <div className="service-editor">
      <div className="editor-header">
        <h2>{service ? 'Edit Service' : 'New Service'}</h2>
        <div className="editor-actions">
          <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onSave({ name, date, items })}>Save</button>
        </div>
      </div>

      <div className="editor-fields">
        <div className="field-row">
          <label>Service Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sunday Worship" />
        </div>
        <div className="field-row">
          <label>Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      <div className="service-items-editor">
        <div className="verse-actions">
          <button className="btn btn-secondary" onClick={() => setShowSongPicker(true)}>+ Song</button>
          <button className="btn btn-secondary" onClick={addScripture}>+ Scripture</button>
          <button className="btn btn-secondary" onClick={addCustomSlide}>+ Custom Slide</button>
          <button className="btn btn-secondary" onClick={addVideoFromDialog}>+ Video</button>
          <button className="btn btn-secondary" onClick={addPresentationImages}>+ Images</button>
          <button className="btn btn-secondary" onClick={addPresentationPdf} disabled={!!pdfProgress}>+ PDF</button>
        </div>

        {pdfProgress && (
          <div className="pdf-progress-bar">
            <span className="pdf-progress-text">{pdfProgress}</span>
          </div>
        )}

        {showSongPicker && (
          <div className="song-picker">
            <h3>Select a Song</h3>
            {songs.map((song) => (
              <button key={song.id} className="song-picker-item" onClick={() => addSong(song.id)}>
                {song.title}
              </button>
            ))}
            <button className="btn btn-secondary" onClick={() => setShowSongPicker(false)}>Cancel</button>
          </div>
        )}

        {items.map((item, i) => (
          <div key={item.id} className="service-item-row">
            <span className="service-item-number">{i + 1}</span>
            {item.type === 'media' && (item as MediaServiceItem).mediaType === 'video' && (item as MediaServiceItem).thumbnailPath ? (
              <img className="service-item-thumb" src={`file://${(item as MediaServiceItem).thumbnailPath}`} alt="" />
            ) : (
              <span className="service-item-type">{item.type === 'media' ? (item as MediaServiceItem).mediaType : item.type}</span>
            )}
            <span className="service-item-title">
              {item.title}
              {item.type === 'presentation' && <span className="service-item-pages"> ({(item as PresentationServiceItem).pageCount} pages)</span>}
              {item.type === 'song' && (item as SongServiceItem).audioPath && <span className="service-item-pages"> [Audio]</span>}
              {item.type === 'song' && (item as SongServiceItem).timingData && (item as SongServiceItem).timingData!.length > 0 && <span className="service-item-pages"> [Timing]</span>}
            </span>
            <div className="service-item-controls">
              {item.type === 'song' && (
                <>
                  <button className="btn-icon" onClick={() => addAudioToSong(i)} title="Add Audio">{'\u266A'}</button>
                  <button className="btn-icon" onClick={() => addTimingToSong(i)} title="Add Timing">{'\u23F1'}</button>
                  {(item as SongServiceItem).audioPath && (
                    <button className="btn-icon" onClick={() => setRecordingIndex(i)} title="Record Timing">REC</button>
                  )}
                </>
              )}
              <button className="btn-icon" onClick={() => moveItem(i, i - 1)} disabled={i === 0}>^</button>
              <button className="btn-icon" onClick={() => moveItem(i, i + 1)} disabled={i === items.length - 1}>v</button>
              <button className="btn-icon danger" onClick={() => removeItem(i)}>x</button>
            </div>
          </div>
        ))}

        <DropZone onFileDrop={addVideo} label="Drop video file here to add to service" />

        <div className="drive-url-row">
          <input
            value={driveUrl}
            onChange={(e) => setDriveUrl(e.target.value)}
            placeholder="Google Drive URL..."
            onKeyDown={(e) => e.key === 'Enter' && handleDriveDownload()}
          />
          <button className="btn btn-secondary" onClick={handleDriveDownload} disabled={!driveUrl.trim()}>
            Download
          </button>
        </div>
        {driveProgress && (
          <div className="download-progress">
            <div className="progress-bar">
              <div
                className="progress-bar-fill"
                style={{ width: driveProgress.total > 0 ? `${(driveProgress.downloaded / driveProgress.total * 100)}%` : '0%' }}
              />
            </div>
            <span className="download-status">
              {driveProgress.total > 0
                ? `${Math.round(driveProgress.downloaded / 1024 / 1024)}MB / ${Math.round(driveProgress.total / 1024 / 1024)}MB`
                : 'Downloading...'}
            </span>
          </div>
        )}

        {recordingIndex !== null && items[recordingIndex]?.type === 'song' && (() => {
          const songItem = items[recordingIndex] as SongServiceItem
          const song = songs.find((s) => s.id === songItem.songId)
          if (!song || !songItem.audioPath) return null
          const selectedVerses = songItem.selectedVerses
            ? songItem.selectedVerses.map((label) => song.verses.find((v) => v.label === label)).filter(Boolean)
            : song.verses
          const lines = selectedVerses.map((v) => `${v!.label}: ${v!.lines.join(' ')}`)
          return (
            <TimingRecorder
              audioPath={songItem.audioPath}
              lines={lines}
              songTitle={songItem.title}
              existingTimingData={songItem.timingData}
              onSave={(timingData) => {
                const updated = [...items]
                updated[recordingIndex] = { ...songItem, timingData }
                setItems(updated)
                setRecordingIndex(null)
              }}
              onCancel={() => setRecordingIndex(null)}
            />
          )
        })()}
      </div>
    </div>
  )
}

export default function ServiceView(): JSX.Element {
  const { services, loadServices, loadSongs, setCurrentService, setViewMode } = useAppStore()
  const [editingService, setEditingService] = useState<Service | null | 'new'>(null)

  useEffect(() => {
    loadServices()
    loadSongs()
  }, [loadServices, loadSongs])

  const handleSave = useCallback(
    async (data: Omit<Service, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (editingService && editingService !== 'new') {
        await window.api.updateService(editingService.id, data)
      } else {
        await window.api.createService(data)
      }
      setEditingService(null)
      loadServices()
    },
    [editingService, loadServices]
  )

  const handleDelete = useCallback(
    async (id: string) => {
      await window.api.deleteService(id)
      loadServices()
    },
    [loadServices]
  )

  const handleGoLive = useCallback(
    (service: Service) => {
      setCurrentService(service)
      setViewMode('live')
      const { previewServiceItem } = useAppStore.getState()
      if (service.items.length > 0) {
        previewServiceItem(0)
      }
    },
    [setCurrentService, setViewMode]
  )

  if (editingService) {
    return (
      <ServiceEditor
        service={editingService === 'new' ? null : editingService}
        onSave={handleSave}
        onCancel={() => setEditingService(null)}
      />
    )
  }

  return (
    <div className="song-list-view">
      <div className="list-header">
        <h2>Services ({services.length})</h2>
        <button className="btn btn-primary" onClick={() => setEditingService('new')}>
          + New Service
        </button>
      </div>
      <div className="song-table">
        <div className="song-table-header">
          <span className="col-title">Name</span>
          <span className="col-author">Date</span>
          <span className="col-verses">Items</span>
          <span className="col-actions">Actions</span>
        </div>
        {services.map((svc) => (
          <div key={svc.id} className="song-table-row">
            <span className="col-title">{svc.name}</span>
            <span className="col-author">{svc.date}</span>
            <span className="col-verses">{svc.items.length} items</span>
            <span className="col-actions">
              <button className="btn btn-primary" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => handleGoLive(svc)}>Open</button>
              <button className="btn-icon" onClick={() => setEditingService(svc)} title="Edit">E</button>
              <button className="btn-icon danger" onClick={() => handleDelete(svc.id)} title="Delete">D</button>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
