import { useState, useEffect, useCallback } from 'react'
import { useAppStore } from '../stores/appStore'
import type { BibleMeta, BibleBook, BibleVerse, ScriptureReference, ScriptureServiceItem } from '../../../shared/types'

type SearchMode = 'reference' | 'text'
type LayoutMode = 'per-verse' | 'continuous'

export default function BibleView(): JSX.Element {
  const { currentService, setCurrentService } = useAppStore()
  const [bibles, setBibles] = useState<BibleMeta[]>([])
  const [selectedBibleId, setSelectedBibleId] = useState('')
  const [books, setBooks] = useState<BibleBook[]>([])
  const [selectedBookId, setSelectedBookId] = useState<number>(0)
  const [chapterCount, setChapterCount] = useState(0)
  const [selectedChapter, setSelectedChapter] = useState(1)
  const [verses, setVerses] = useState<BibleVerse[]>([])
  const [searchMode, setSearchMode] = useState<SearchMode>('reference')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<BibleVerse[]>([])
  const [refResults, setRefResults] = useState<ScriptureReference[]>([])
  const [layout, setLayout] = useState<LayoutMode>('per-verse')
  const [selectedVerses, setSelectedVerses] = useState<Set<number>>(new Set())
  const [importing, setImporting] = useState(false)
  const [importStatus, setImportStatus] = useState('')

  // Load bibles on mount
  useEffect(() => {
    window.api.getAllBibles().then((b) => {
      setBibles(b)
      if (b.length > 0 && !selectedBibleId) {
        setSelectedBibleId(b[0].id)
      }
    })
  }, [])

  // Load books when bible changes
  useEffect(() => {
    if (!selectedBibleId) return
    window.api.getBibleBooks(selectedBibleId).then((b) => {
      setBooks(b)
      if (b.length > 0) {
        setSelectedBookId(b[0].id)
      }
    })
  }, [selectedBibleId])

  // Load chapter count when book changes
  useEffect(() => {
    if (!selectedBibleId || !selectedBookId) return
    window.api.getBibleChapters(selectedBibleId, selectedBookId).then((count) => {
      setChapterCount(count)
      setSelectedChapter(1)
    })
  }, [selectedBibleId, selectedBookId])

  // Load verses when chapter changes
  useEffect(() => {
    if (!selectedBibleId || !selectedBookId || !selectedChapter) return
    window.api.getBibleVerses(selectedBibleId, selectedBookId, selectedChapter).then((v) => {
      setVerses(v)
      setSelectedVerses(new Set())
    })
  }, [selectedBibleId, selectedBookId, selectedChapter])

  const handleSearch = useCallback(async () => {
    if (!selectedBibleId || !searchQuery.trim()) return
    if (searchMode === 'text') {
      const results = await window.api.searchBibleText(selectedBibleId, searchQuery)
      setSearchResults(results)
      setRefResults([])
    } else {
      const refs = await window.api.searchBibleReference(searchQuery, selectedBibleId)
      setRefResults(refs)
      setSearchResults([])
    }
  }, [selectedBibleId, searchQuery, searchMode])

  const handleImportCSV = async (): Promise<void> => {
    setImporting(true)
    setImportStatus('Select books CSV file...')
    try {
      const booksFile = await window.api.showBibleImportDialog('csv-books')
      if (!booksFile) { setImporting(false); setImportStatus(''); return }
      setImportStatus('Select verses CSV file...')
      const versesFile = await window.api.showBibleImportDialog('csv-verses')
      if (!versesFile) { setImporting(false); setImportStatus(''); return }
      const name = prompt('Bible name (e.g. KJV):') || 'Imported Bible'
      const lang = prompt('Language code (e.g. en, ja):') || 'en'
      setImportStatus('Importing...')
      const bible = await window.api.importBibleCSV(booksFile, versesFile, name, lang)
      setBibles((prev) => [...prev, bible])
      setSelectedBibleId(bible.id)
      setImportStatus('Import complete!')
      setTimeout(() => setImportStatus(''), 2000)
    } catch (err) {
      setImportStatus(`Error: ${err}`)
    }
    setImporting(false)
  }

  const handleImportZefania = async (): Promise<void> => {
    setImporting(true)
    setImportStatus('Select Zefania XML file...')
    try {
      const xmlFile = await window.api.showBibleImportDialog('zefania')
      if (!xmlFile) { setImporting(false); setImportStatus(''); return }
      setImportStatus('Importing...')
      const bible = await window.api.importBibleZefania(xmlFile)
      setBibles((prev) => [...prev, bible])
      setSelectedBibleId(bible.id)
      setImportStatus('Import complete!')
      setTimeout(() => setImportStatus(''), 2000)
    } catch (err) {
      setImportStatus(`Error: ${err}`)
    }
    setImporting(false)
  }

  const handleDeleteBible = async (): Promise<void> => {
    if (!selectedBibleId) return
    const bible = bibles.find((b) => b.id === selectedBibleId)
    if (!confirm(`Delete "${bible?.name}"? This cannot be undone.`)) return
    await window.api.deleteBible(selectedBibleId)
    setBibles((prev) => prev.filter((b) => b.id !== selectedBibleId))
    setSelectedBibleId(bibles.find((b) => b.id !== selectedBibleId)?.id ?? '')
    setBooks([])
    setVerses([])
  }

  const toggleVerseSelection = (verseNum: number): void => {
    setSelectedVerses((prev) => {
      const next = new Set(prev)
      if (next.has(verseNum)) next.delete(verseNum)
      else next.add(verseNum)
      return next
    })
  }

  const selectAllVerses = (): void => {
    setSelectedVerses(new Set(verses.map((v) => v.verse)))
  }

  const addToService = (): void => {
    if (!selectedBibleId || verses.length === 0) return
    const bible = bibles.find((b) => b.id === selectedBibleId)
    const book = books.find((b) => b.id === selectedBookId)
    if (!bible || !book) return

    const selected = selectedVerses.size > 0
      ? verses.filter((v) => selectedVerses.has(v.verse))
      : verses

    const verseStart = selected[0]?.verse ?? 1
    const verseEnd = selected[selected.length - 1]?.verse ?? verseStart
    const reference = verseStart === verseEnd
      ? `${book.name} ${selectedChapter}:${verseStart}`
      : `${book.name} ${selectedChapter}:${verseStart}-${verseEnd}`

    const text = selected.map((v) => `${v.verse} ${v.text}`).join('\n')

    const scriptureRefs: ScriptureReference[] = [{
      bibleId: selectedBibleId,
      bibleName: bible.name,
      bookName: book.name,
      bookId: selectedBookId,
      chapter: selectedChapter,
      verseStart,
      verseEnd,
      text
    }]

    const item: ScriptureServiceItem = {
      id: crypto.randomUUID(),
      type: 'scripture',
      title: `${reference} (${bible.name})`,
      reference,
      text,
      scriptureRefs,
      layout
    }

    if (currentService) {
      const updated = { ...currentService, items: [...currentService.items, item] }
      setCurrentService(updated)
      window.api.updateService(currentService.id, { items: updated.items })
    }
  }

  const selectedBook = books.find((b) => b.id === selectedBookId)

  return (
    <div className="bible-view">
      <div className="bible-sidebar">
        <div className="panel-title">Bible</div>

        <div className="bible-select-row">
          <select
            className="bible-select"
            value={selectedBibleId}
            onChange={(e) => setSelectedBibleId(e.target.value)}
          >
            {bibles.length === 0 && <option value="">No bibles imported</option>}
            {bibles.map((b) => (
              <option key={b.id} value={b.id}>{b.name} ({b.language})</option>
            ))}
          </select>
          {selectedBibleId && (
            <button className="btn-icon danger" onClick={handleDeleteBible} title="Delete Bible">x</button>
          )}
        </div>

        <div className="bible-import-actions">
          <button className="btn btn-secondary" onClick={handleImportCSV} disabled={importing}>CSV Import</button>
          <button className="btn btn-secondary" onClick={handleImportZefania} disabled={importing}>Zefania XML</button>
        </div>
        {importStatus && <div className="bible-import-status">{importStatus}</div>}

        {books.length > 0 && (
          <>
            <div className="panel-title" style={{ marginTop: 12 }}>Book</div>
            <select
              className="bible-select"
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(Number(e.target.value))}
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.testament})
                </option>
              ))}
            </select>

            <div className="panel-title" style={{ marginTop: 8 }}>Chapter</div>
            <div className="bible-chapter-grid">
              {Array.from({ length: chapterCount }, (_, i) => i + 1).map((ch) => (
                <button
                  key={ch}
                  className={`bible-chapter-btn ${selectedChapter === ch ? 'active' : ''}`}
                  onClick={() => setSelectedChapter(ch)}
                >
                  {ch}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="bible-content">
        <div className="bible-search-bar">
          <div className="bible-search-mode">
            <button
              className={`btn ${searchMode === 'reference' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSearchMode('reference')}
            >
              Reference
            </button>
            <button
              className={`btn ${searchMode === 'text' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSearchMode('text')}
            >
              Text
            </button>
          </div>
          <input
            className="search-input"
            style={{ flex: 1 }}
            placeholder={searchMode === 'reference' ? 'e.g. John 3:16' : 'Search text...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button className="btn btn-primary" onClick={handleSearch}>Search</button>
        </div>

        {refResults.length > 0 && (
          <div className="bible-ref-results">
            {refResults.map((ref, i) => (
              <div key={i} className="bible-ref-result">
                <strong>{ref.bookName} {ref.chapter}:{ref.verseStart}-{ref.verseEnd}</strong>
                <p>{ref.text}</p>
              </div>
            ))}
          </div>
        )}

        {searchResults.length > 0 && (
          <div className="bible-search-results">
            <div className="panel-title">Search Results ({searchResults.length})</div>
            {searchResults.map((v) => {
              const book = books.find((b) => b.id === v.bookId)
              return (
                <div key={v.id} className="bible-verse-row">
                  <span className="bible-verse-ref">{book?.name} {v.chapter}:{v.verse}</span>
                  <span className="bible-verse-text">{v.text}</span>
                </div>
              )
            })}
          </div>
        )}

        {searchResults.length === 0 && refResults.length === 0 && verses.length > 0 && (
          <div className="bible-verses-list">
            <div className="bible-verses-header">
              <span className="panel-title">
                {selectedBook?.name} {selectedChapter} ({verses.length} verses)
              </span>
              <button className="btn btn-secondary" onClick={selectAllVerses}>Select All</button>
              <button className="btn btn-secondary" onClick={() => setSelectedVerses(new Set())}>Clear</button>
            </div>
            {verses.map((v) => (
              <div
                key={v.id}
                className={`bible-verse-row ${selectedVerses.has(v.verse) ? 'selected' : ''}`}
                onClick={() => toggleVerseSelection(v.verse)}
              >
                <span className="bible-verse-num">{v.verse}</span>
                <span className="bible-verse-text">{v.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bible-actions-panel">
        <div className="panel-title">Preview</div>
        <div className="bible-preview">
          {selectedVerses.size > 0 && selectedBook && (
            <>
              <div className="bible-preview-ref">
                {selectedBook.name} {selectedChapter}:
                {formatVerseSelection(selectedVerses)}
              </div>
              <div className="bible-preview-text">
                {verses
                  .filter((v) => selectedVerses.has(v.verse))
                  .map((v) => `${v.verse} ${v.text}`)
                  .join('\n')}
              </div>
            </>
          )}
        </div>

        <div className="bible-layout-select">
          <label>Layout:</label>
          <select value={layout} onChange={(e) => setLayout(e.target.value as LayoutMode)}>
            <option value="per-verse">1 Verse per Slide</option>
            <option value="continuous">Continuous</option>
          </select>
        </div>

        <button
          className="btn btn-primary"
          style={{ width: '100%', marginTop: 8 }}
          onClick={addToService}
          disabled={!selectedBibleId || (verses.length === 0 && refResults.length === 0)}
        >
          Add to Service
        </button>
      </div>
    </div>
  )
}

function formatVerseSelection(selected: Set<number>): string {
  const sorted = Array.from(selected).sort((a, b) => a - b)
  if (sorted.length === 0) return ''
  if (sorted.length === 1) return String(sorted[0])

  const ranges: string[] = []
  let start = sorted[0]
  let end = sorted[0]

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i]
    } else {
      ranges.push(start === end ? String(start) : `${start}-${end}`)
      start = sorted[i]
      end = sorted[i]
    }
  }
  ranges.push(start === end ? String(start) : `${start}-${end}`)
  return ranges.join(',')
}
