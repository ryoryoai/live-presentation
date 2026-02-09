import { useState, useEffect, useCallback } from 'react'
import { useAppStore } from '../stores/appStore'
import type { Song, SongVerse } from '../../../shared/types'

const EMPTY_VERSE: SongVerse = { type: 'verse', label: 'V1', lines: [''] }

function SongEditor({
  song,
  onSave,
  onCancel
}: {
  song: Song | null
  onSave: (data: Omit<Song, 'id' | 'createdAt' | 'updatedAt'>) => void
  onCancel: () => void
}): JSX.Element {
  const [title, setTitle] = useState(song?.title || '')
  const [author, setAuthor] = useState(song?.author || '')
  const [copyright, setCopyright] = useState(song?.copyright || '')
  const [ccliNumber, setCcliNumber] = useState(song?.ccliNumber || '')
  const [verses, setVerses] = useState<SongVerse[]>(song?.verses || [{ ...EMPTY_VERSE }])
  const [defaultBackground, setDefaultBackground] = useState(song?.defaultBackground || '#1a1a2e')
  const [videoPath, setVideoPath] = useState(song?.videoPath || '')
  const [videoThumbnailPath, setVideoThumbnailPath] = useState(song?.videoThumbnailPath || '')

  const addVerse = (): void => {
    const nextNum = verses.filter((v) => v.type === 'verse').length + 1
    setVerses([...verses, { type: 'verse', label: `V${nextNum}`, lines: [''] }])
  }

  const addChorus = (): void => {
    setVerses([...verses, { type: 'chorus', label: 'C', lines: [''] }])
  }

  const addBridge = (): void => {
    const nextNum = verses.filter((v) => v.type === 'bridge').length + 1
    setVerses([...verses, { type: 'bridge', label: `B${nextNum}`, lines: [''] }])
  }

  const removeVerse = (index: number): void => {
    setVerses(verses.filter((_, i) => i !== index))
  }

  const updateVerseLines = (index: number, text: string): void => {
    const updated = [...verses]
    updated[index] = { ...updated[index], lines: text.split('\n') }
    setVerses(updated)
  }

  const updateVerseLabel = (index: number, label: string): void => {
    const updated = [...verses]
    updated[index] = { ...updated[index], label }
    setVerses(updated)
  }

  const handleVideoSelect = async (): Promise<void> => {
    const filePath = await window.api.showOpenVideoDialog()
    if (filePath) {
      const meta = await window.api.importVideoFile(filePath)
      setVideoPath(meta.filePath)
      setVideoThumbnailPath(meta.thumbnailPath)
    }
  }

  const removeVideo = (): void => {
    setVideoPath('')
    setVideoThumbnailPath('')
  }

  const handleSave = (): void => {
    if (!title.trim()) return
    onSave({
      title, author, copyright, ccliNumber, verses, defaultBackground,
      videoPath: videoPath || undefined,
      videoThumbnailPath: videoThumbnailPath || undefined
    })
  }

  return (
    <div className="song-editor">
      <div className="editor-header">
        <h2>{song ? 'Edit Song' : 'New Song'}</h2>
        <div className="editor-actions">
          <button className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save</button>
        </div>
      </div>

      <div className="editor-fields">
        <div className="field-row">
          <label>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Song title" />
        </div>
        <div className="field-row">
          <label>Author</label>
          <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author / Composer" />
        </div>
        <div className="field-row-half">
          <div className="field-row">
            <label>Copyright</label>
            <input value={copyright} onChange={(e) => setCopyright(e.target.value)} placeholder="Copyright info" />
          </div>
          <div className="field-row">
            <label>CCLI #</label>
            <input value={ccliNumber} onChange={(e) => setCcliNumber(e.target.value)} placeholder="CCLI number" />
          </div>
        </div>
        <div className="field-row">
          <label>Background</label>
          <input type="color" value={defaultBackground} onChange={(e) => setDefaultBackground(e.target.value)} />
        </div>
        <div className="field-row">
          <label>Background Video</label>
          <div style={{ flex: 1 }}>
            {videoPath ? (
              <div className="video-preview-mini">
                <video src={`file://${videoPath.replace(/\\/g, '/')}`} muted autoPlay loop />
                <button className="remove-btn" onClick={removeVideo}>x</button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <button className="btn btn-secondary" onClick={handleVideoSelect}>Select Video</button>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>or drag & drop below</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="verse-editor">
        <div className="verse-actions">
          <button className="btn btn-secondary" onClick={addVerse}>+ Verse</button>
          <button className="btn btn-secondary" onClick={addChorus}>+ Chorus</button>
          <button className="btn btn-secondary" onClick={addBridge}>+ Bridge</button>
        </div>
        {verses.map((verse, i) => (
          <div key={i} className="verse-block">
            <div className="verse-header">
              <input
                className="verse-label-input"
                value={verse.label}
                onChange={(e) => updateVerseLabel(i, e.target.value)}
              />
              <span className="verse-type-badge">{verse.type}</span>
              {verses.length > 1 && (
                <button className="btn-icon" onClick={() => removeVerse(i)} title="Remove">x</button>
              )}
            </div>
            <textarea
              className="verse-textarea"
              value={verse.lines.join('\n')}
              onChange={(e) => updateVerseLines(i, e.target.value)}
              rows={4}
              placeholder="Enter lyrics..."
            />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SongListView(): JSX.Element {
  const { songs, loadSongs } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [editingSong, setEditingSong] = useState<Song | null | 'new'>(null)
  const [showShared, setShowShared] = useState(false)
  const [sharedSongs, setSharedSongs] = useState<Song[]>([])
  const [sharedQuery, setSharedQuery] = useState('')
  const [syncStatus, setSyncStatus] = useState<string | null>(null)

  useEffect(() => {
    loadSongs()
  }, [loadSongs])

  const filteredSongs = searchQuery
    ? songs.filter((s) =>
        s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.author.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : songs

  const handleSave = useCallback(async (data: Omit<Song, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editingSong && editingSong !== 'new') {
      await window.api.updateSong(editingSong.id, data)
    } else {
      await window.api.createSong(data)
    }
    setEditingSong(null)
    loadSongs()
  }, [editingSong, loadSongs])

  const handleDelete = useCallback(async (id: string) => {
    await window.api.deleteSong(id)
    loadSongs()
  }, [loadSongs])

  const handleUploadAll = useCallback(async () => {
    setSyncStatus('Uploading...')
    const result = await window.api.cloudUploadAll()
    setSyncStatus(`Uploaded ${result.uploaded} songs${result.failed > 0 ? `, ${result.failed} failed` : ''}`)
    setTimeout(() => setSyncStatus(null), 3000)
  }, [])

  const handleSearchShared = useCallback(async () => {
    if (!sharedQuery.trim()) return
    const results = await window.api.cloudSearchSongs(sharedQuery)
    setSharedSongs(results)
  }, [sharedQuery])

  const handleDownloadSong = useCallback(async (songId: string) => {
    await window.api.cloudDownloadSong(songId)
    loadSongs()
    setSyncStatus('Song downloaded!')
    setTimeout(() => setSyncStatus(null), 2000)
  }, [loadSongs])

  if (editingSong) {
    return (
      <SongEditor
        song={editingSong === 'new' ? null : editingSong}
        onSave={handleSave}
        onCancel={() => setEditingSong(null)}
      />
    )
  }

  return (
    <div className="song-list-view">
      <div className="list-header">
        <h2>Songs ({songs.length})</h2>
        <div className="list-actions">
          <input
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search songs..."
          />
          <button className="btn btn-primary" onClick={() => setEditingSong('new')}>
            + New Song
          </button>
          <button className="btn btn-secondary" onClick={() => setShowShared(!showShared)}>
            {showShared ? 'My Songs' : 'Browse Shared'}
          </button>
          <button className="btn btn-secondary" onClick={handleUploadAll}>
            Upload All
          </button>
        </div>
      </div>

      {syncStatus && <div className="sync-status">{syncStatus}</div>}

      {showShared ? (
        <div>
          <div className="list-actions" style={{ marginBottom: 12 }}>
            <input
              className="search-input"
              value={sharedQuery}
              onChange={(e) => setSharedQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearchShared()}
              placeholder="Search shared songs..."
            />
            <button className="btn btn-primary" onClick={handleSearchShared}>Search</button>
          </div>
          <div className="song-table">
            <div className="song-table-header">
              <span className="col-title">Title</span>
              <span className="col-author">Author</span>
              <span className="col-actions">Actions</span>
            </div>
            {sharedSongs.map((song) => (
              <div key={song.id} className="song-table-row">
                <span className="col-title">{song.title}</span>
                <span className="col-author">{song.author || '-'}</span>
                <span className="col-actions">
                  <button className="btn btn-primary" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => handleDownloadSong(song.id)}>Download</button>
                </span>
              </div>
            ))}
            {sharedSongs.length === 0 && <p style={{ padding: 12, color: 'var(--text-secondary)', fontSize: 13 }}>Search for shared songs above</p>}
          </div>
        </div>
      ) : (
        <div className="song-table">
          <div className="song-table-header">
            <span className="col-title">Title</span>
            <span className="col-author">Author</span>
            <span className="col-verses">Verses</span>
            <span className="col-actions">Actions</span>
          </div>
          {filteredSongs.map((song) => (
            <div key={song.id} className="song-table-row">
              <span className="col-title">{song.title}</span>
              <span className="col-author">{song.author || '-'}</span>
              <span className="col-verses">{song.verses.map((v) => v.label).join(', ')}</span>
              <span className="col-actions">
                <button className="btn-icon" onClick={() => setEditingSong(song)} title="Edit">E</button>
                <button className="btn-icon danger" onClick={() => handleDelete(song.id)} title="Delete">D</button>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
