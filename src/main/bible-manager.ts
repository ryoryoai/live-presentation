import { getDb } from './database'
import type { BibleMeta, BibleBook, BibleVerse, ScriptureReference } from '../shared/types'

function rowToBibleMeta(row: Record<string, unknown>): BibleMeta {
  return {
    id: row.id as string,
    name: row.name as string,
    language: row.language as string,
    copyright: row.copyright as string,
    createdAt: row.created_at as string
  }
}

function rowToBibleBook(row: Record<string, unknown>): BibleBook {
  return {
    id: row.id as number,
    bibleId: row.bible_id as string,
    name: row.name as string,
    abbreviation: row.abbreviation as string,
    testament: row.testament as 'OT' | 'NT',
    chapterCount: row.chapter_count as number
  }
}

function rowToBibleVerse(row: Record<string, unknown>): BibleVerse {
  return {
    id: row.id as number,
    bookId: row.book_id as number,
    chapter: row.chapter as number,
    verse: row.verse as number,
    text: row.text as string
  }
}

export function getAllBibles(): BibleMeta[] {
  return getDb()
    .prepare('SELECT * FROM bibles ORDER BY name')
    .all()
    .map((r) => rowToBibleMeta(r as Record<string, unknown>))
}

export function getBible(id: string): BibleMeta | null {
  const row = getDb().prepare('SELECT * FROM bibles WHERE id = ?').get(id)
  return row ? rowToBibleMeta(row as Record<string, unknown>) : null
}

export function deleteBible(id: string): boolean {
  const result = getDb().prepare('DELETE FROM bibles WHERE id = ?').run(id)
  return result.changes > 0
}

export function getBooks(bibleId: string): BibleBook[] {
  return getDb()
    .prepare('SELECT * FROM bible_books WHERE bible_id = ? ORDER BY id')
    .all(bibleId)
    .map((r) => rowToBibleBook(r as Record<string, unknown>))
}

export function getChapterCount(bibleId: string, bookId: number): number {
  const row = getDb()
    .prepare('SELECT chapter_count FROM bible_books WHERE bible_id = ? AND id = ?')
    .get(bibleId, bookId) as { chapter_count: number } | undefined
  return row?.chapter_count ?? 0
}

export function getVerses(
  bibleId: string,
  bookId: number,
  chapter: number,
  verseStart?: number,
  verseEnd?: number
): BibleVerse[] {
  if (verseStart !== undefined && verseEnd !== undefined) {
    return getDb()
      .prepare(
        'SELECT * FROM bible_verses WHERE bible_id = ? AND book_id = ? AND chapter = ? AND verse >= ? AND verse <= ? ORDER BY verse'
      )
      .all(bibleId, bookId, chapter, verseStart, verseEnd)
      .map((r) => rowToBibleVerse(r as Record<string, unknown>))
  }
  if (verseStart !== undefined) {
    return getDb()
      .prepare(
        'SELECT * FROM bible_verses WHERE bible_id = ? AND book_id = ? AND chapter = ? AND verse = ? ORDER BY verse'
      )
      .all(bibleId, bookId, chapter, verseStart)
      .map((r) => rowToBibleVerse(r as Record<string, unknown>))
  }
  return getDb()
    .prepare(
      'SELECT * FROM bible_verses WHERE bible_id = ? AND book_id = ? AND chapter = ? ORDER BY verse'
    )
    .all(bibleId, bookId, chapter)
    .map((r) => rowToBibleVerse(r as Record<string, unknown>))
}

export function searchText(bibleId: string, query: string): BibleVerse[] {
  const terms = query
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0)
  if (terms.length === 0) return []

  const conditions = terms.map(() => 'text LIKE ?').join(' AND ')
  const params = terms.map((t) => `%${t}%`)

  return getDb()
    .prepare(
      `SELECT * FROM bible_verses WHERE bible_id = ? AND ${conditions} ORDER BY book_id, chapter, verse LIMIT 200`
    )
    .all(bibleId, ...params)
    .map((r) => rowToBibleVerse(r as Record<string, unknown>))
}

export function parseReference(
  text: string,
  bibleId: string
): ScriptureReference[] {
  const bible = getBible(bibleId)
  if (!bible) return []

  const books = getBooks(bibleId)
  const results: ScriptureReference[] = []

  // Match: BookName Chapter:VerseStart-VerseEnd
  // Examples: "Genesis 1:1-10", "創世記 1:1", "Gen 1", "John 3:16,18-20"
  // Sort books by name length descending so longer names match first
  const sortedBooks = [...books].sort((a, b) => {
    const lenA = Math.max(a.name.length, a.abbreviation.length)
    const lenB = Math.max(b.name.length, b.abbreviation.length)
    return lenB - lenA
  })

  const remaining = text.trim()

  for (const book of sortedBooks) {
    const names = [book.name, book.abbreviation].filter((n) => n.length > 0)
    for (const bookName of names) {
      const escaped = bookName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(`^${escaped}\\s+(.+)$`, 'i')
      const match = remaining.match(regex)
      if (!match) continue

      const refPart = match[1]
      // Parse chapter:verse patterns
      const parsed = parseChapterVerse(refPart)
      for (const range of parsed) {
        const verses = getVerses(
          bibleId,
          book.id,
          range.chapter,
          range.verseStart,
          range.verseEnd
        )
        const combinedText = verses.map((v) => `${v.verse} ${v.text}`).join(' ')
        results.push({
          bibleId,
          bibleName: bible.name,
          bookName: book.name,
          bookId: book.id,
          chapter: range.chapter,
          verseStart: range.verseStart ?? 1,
          verseEnd:
            range.verseEnd ??
            range.verseStart ??
            verses[verses.length - 1]?.verse ??
            1,
          text: combinedText
        })
      }
      return results
    }
  }

  return results
}

interface ChapterVerseRange {
  chapter: number
  verseStart?: number
  verseEnd?: number
}

function parseChapterVerse(text: string): ChapterVerseRange[] {
  const ranges: ChapterVerseRange[] = []

  // Split by comma for multiple ranges: "1:1-10,15-20"
  const segments = text.split(',').map((s) => s.trim())

  let currentChapter = 0

  for (const segment of segments) {
    // Chapter:Verse-Verse (e.g. "1:1-10", "2:5")
    const chapterVerseMatch = segment.match(/^(\d+):(\d+)(?:-(\d+)(?::(\d+))?)?$/)
    if (chapterVerseMatch) {
      currentChapter = parseInt(chapterVerseMatch[1])
      const verseStart = parseInt(chapterVerseMatch[2])
      if (chapterVerseMatch[4]) {
        // Cross-chapter: 1:1-2:5 → split into separate ranges
        const endChapter = parseInt(chapterVerseMatch[3])
        const endVerse = parseInt(chapterVerseMatch[4])
        ranges.push({ chapter: currentChapter, verseStart })
        if (endChapter > currentChapter) {
          ranges.push({ chapter: endChapter, verseStart: 1, verseEnd: endVerse })
        }
      } else if (chapterVerseMatch[3]) {
        ranges.push({
          chapter: currentChapter,
          verseStart,
          verseEnd: parseInt(chapterVerseMatch[3])
        })
      } else {
        ranges.push({ chapter: currentChapter, verseStart, verseEnd: verseStart })
      }
      continue
    }

    // Just chapter number (e.g. "1")
    const chapterOnly = segment.match(/^(\d+)$/)
    if (chapterOnly) {
      if (currentChapter > 0) {
        // After a chapter:verse, a bare number is a verse range continuation
        ranges.push({
          chapter: currentChapter,
          verseStart: parseInt(chapterOnly[1]),
          verseEnd: parseInt(chapterOnly[1])
        })
      } else {
        currentChapter = parseInt(chapterOnly[1])
        ranges.push({ chapter: currentChapter })
      }
      continue
    }

    // Verse range within current chapter (e.g. "15-20")
    const verseRange = segment.match(/^(\d+)-(\d+)$/)
    if (verseRange && currentChapter > 0) {
      ranges.push({
        chapter: currentChapter,
        verseStart: parseInt(verseRange[1]),
        verseEnd: parseInt(verseRange[2])
      })
    }
  }

  return ranges
}
