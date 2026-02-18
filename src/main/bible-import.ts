import { readFileSync } from 'fs'
import { getDb } from './database'
import { randomUUID } from 'crypto'
import type { BibleMeta } from '../shared/types'

export function importCSV(
  booksFilePath: string,
  versesFilePath: string,
  bibleName: string,
  language: string = 'en'
): BibleMeta {
  const db = getDb()
  const bibleId = randomUUID()

  // Read files with encoding detection
  const booksContent = readFileDetectEncoding(booksFilePath)
  const versesContent = readFileDetectEncoding(versesFilePath)

  // Parse books CSV: book_id,testament_id,book_name,abbreviation
  const bookLines = booksContent
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)

  // Parse verses CSV: book_id,chapter,verse,text
  const verseLines = versesContent
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)

  const insertBible = db.prepare(
    'INSERT INTO bibles (id, name, language, copyright) VALUES (?, ?, ?, ?)'
  )
  const insertBook = db.prepare(
    'INSERT INTO bible_books (id, bible_id, name, abbreviation, testament, chapter_count) VALUES (?, ?, ?, ?, ?, ?)'
  )
  const insertVerse = db.prepare(
    'INSERT INTO bible_verses (bible_id, book_id, chapter, verse, text) VALUES (?, ?, ?, ?, ?)'
  )

  const transaction = db.transaction(() => {
    insertBible.run(bibleId, bibleName, language, '')

    // Track chapter counts per book
    const chapterCounts = new Map<number, number>()

    // Skip header line if present
    const bookStart = bookLines[0]?.match(/^book_id|^id/i) ? 1 : 0
    for (let i = bookStart; i < bookLines.length; i++) {
      const parts = parseCSVLine(bookLines[i])
      if (parts.length < 3) continue
      const bookId = parseInt(parts[0])
      const testament = parts[1] === '1' || parts[1].toUpperCase() === 'OT' ? 'OT' : 'NT'
      const bookName = parts[2]
      const abbreviation = parts[3] || ''
      if (isNaN(bookId)) continue
      chapterCounts.set(bookId, 0)
      insertBook.run(bookId, bibleId, bookName, abbreviation, testament, 0)
    }

    // Insert verses in batches
    const verseStart = verseLines[0]?.match(/^book_id|^id/i) ? 1 : 0
    for (let i = verseStart; i < verseLines.length; i++) {
      const parts = parseCSVLine(verseLines[i])
      if (parts.length < 4) continue
      const bookId = parseInt(parts[0])
      const chapter = parseInt(parts[1])
      const verse = parseInt(parts[2])
      const text = parts.slice(3).join(',').trim()
      if (isNaN(bookId) || isNaN(chapter) || isNaN(verse)) continue

      insertVerse.run(bibleId, bookId, chapter, verse, text)

      // Track max chapter
      const current = chapterCounts.get(bookId) ?? 0
      if (chapter > current) {
        chapterCounts.set(bookId, chapter)
      }
    }

    // Update chapter counts
    const updateChapterCount = db.prepare(
      'UPDATE bible_books SET chapter_count = ? WHERE id = ? AND bible_id = ?'
    )
    for (const [bookId, count] of chapterCounts) {
      updateChapterCount.run(count, bookId, bibleId)
    }
  })

  transaction()

  return {
    id: bibleId,
    name: bibleName,
    language,
    copyright: '',
    createdAt: new Date().toISOString()
  }
}

export function importZefania(xmlFilePath: string): BibleMeta {
  const db = getDb()
  const bibleId = randomUUID()

  const content = readFileDetectEncoding(xmlFilePath)

  // Parse XML manually (lightweight, no dependency)
  let bibleName = 'Unknown Bible'
  let language = 'en'
  let copyright = ''

  // Extract <INFORMATION> fields
  const infoMatch = content.match(/<INFORMATION>([\s\S]*?)<\/INFORMATION>/i)
  if (infoMatch) {
    const info = infoMatch[1]
    const titleMatch = info.match(/<title>(.*?)<\/title>/i)
    if (titleMatch) bibleName = titleMatch[1].trim()
    const langMatch = info.match(/<language>(.*?)<\/language>/i)
    if (langMatch) language = langMatch[1].trim()
    const rightsMatch = info.match(/<rights>(.*?)<\/rights>/i)
    if (rightsMatch) copyright = rightsMatch[1].trim()
  }

  const insertBible = db.prepare(
    'INSERT INTO bibles (id, name, language, copyright) VALUES (?, ?, ?, ?)'
  )
  const insertBook = db.prepare(
    'INSERT INTO bible_books (id, bible_id, name, abbreviation, testament, chapter_count) VALUES (?, ?, ?, ?, ?, ?)'
  )
  const insertVerse = db.prepare(
    'INSERT INTO bible_verses (bible_id, book_id, chapter, verse, text) VALUES (?, ?, ?, ?, ?)'
  )

  const transaction = db.transaction(() => {
    insertBible.run(bibleId, bibleName, language, copyright)

    // Parse <BIBLEBOOK> elements
    const bookRegex = /<BIBLEBOOK\s+bnumber="(\d+)"[^>]*bname="([^"]*)"[^>]*bsname="([^"]*)"[^>]*>([\s\S]*?)<\/BIBLEBOOK>/gi
    let bookMatch: RegExpExecArray | null
    while ((bookMatch = bookRegex.exec(content)) !== null) {
      const bookId = parseInt(bookMatch[1])
      const bookName = bookMatch[2]
      const abbreviation = bookMatch[3]
      const bookContent = bookMatch[4]
      const testament = bookId <= 39 ? 'OT' : 'NT'

      // Count chapters and parse verses
      const chapterRegex = /<CHAPTER\s+cnumber="(\d+)"[^>]*>([\s\S]*?)<\/CHAPTER>/gi
      let chapterMatch: RegExpExecArray | null
      let maxChapter = 0

      const versesToInsert: Array<[number, number, string]> = []

      while ((chapterMatch = chapterRegex.exec(bookContent)) !== null) {
        const chapter = parseInt(chapterMatch[1])
        if (chapter > maxChapter) maxChapter = chapter
        const chapterContent = chapterMatch[2]

        const verseRegex = /<VERS\s+vnumber="(\d+)"[^>]*>([\s\S]*?)<\/VERS>/gi
        let verseMatch: RegExpExecArray | null
        while ((verseMatch = verseRegex.exec(chapterContent)) !== null) {
          const verseNum = parseInt(verseMatch[1])
          const verseText = verseMatch[2]
            .replace(/<BR\s*\/?>/gi, '\n')
            .replace(/<[^>]+>/g, '')
            .trim()
          versesToInsert.push([chapter, verseNum, verseText])
        }
      }

      insertBook.run(bookId, bibleId, bookName, abbreviation, testament, maxChapter)

      for (const [chapter, verse, text] of versesToInsert) {
        insertVerse.run(bibleId, bookId, chapter, verse, text)
      }
    }
  })

  transaction()

  return {
    id: bibleId,
    name: bibleName,
    language,
    copyright,
    createdAt: new Date().toISOString()
  }
}

function readFileDetectEncoding(filePath: string): string {
  const buffer = readFileSync(filePath)

  // Check BOM
  if (buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    return buffer.toString('utf8')
  }
  if (buffer[0] === 0xff && buffer[1] === 0xfe) {
    return buffer.toString('utf16le')
  }

  // Try UTF-8 first
  const utf8 = buffer.toString('utf8')
  // Simple heuristic: if no replacement chars, it's likely UTF-8
  if (!utf8.includes('\ufffd')) {
    return utf8
  }

  // Fallback: try latin1
  return buffer.toString('latin1')
}

function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}
