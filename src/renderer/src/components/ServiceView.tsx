import { useState, useEffect, useCallback } from 'react'
import { useAppStore } from '../stores/appStore'
import type { Service, ServiceItem, SongServiceItem, CustomServiceItem } from '../../../shared/types'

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

  const addCustomSlide = (): void => {
    const item: CustomServiceItem = {
      id: crypto.randomUUID(),
      type: 'custom',
      title: 'Custom Slide',
      slides: [{ text: '', background: '#1a1a2e', color: '#ffffff', fontSize: 64, transition: 'fade', transitionDuration: 500 }]
    }
    setItems([...items, item])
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
          <button className="btn btn-secondary" onClick={addCustomSlide}>+ Custom Slide</button>
        </div>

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
            <span className="service-item-type">{item.type}</span>
            <span className="service-item-title">{item.title}</span>
            <div className="service-item-controls">
              <button className="btn-icon" onClick={() => moveItem(i, i - 1)} disabled={i === 0}>^</button>
              <button className="btn-icon" onClick={() => moveItem(i, i + 1)} disabled={i === items.length - 1}>v</button>
              <button className="btn-icon danger" onClick={() => removeItem(i)}>x</button>
            </div>
          </div>
        ))}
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
      const { songs, goToServiceItem } = useAppStore.getState()
      if (service.items.length > 0) {
        goToServiceItem(0)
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
              <button className="btn btn-primary" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => handleGoLive(svc)}>Go Live</button>
              <button className="btn-icon" onClick={() => setEditingService(svc)} title="Edit">E</button>
              <button className="btn-icon danger" onClick={() => handleDelete(svc.id)} title="Delete">D</button>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
