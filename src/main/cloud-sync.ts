import { getSupabase, getCurrentSession } from './supabase'
import { getAllSongs, getSong, createSong } from './database'
import type { Song } from '../shared/types'

// ---- Supabase DB Schema (expected) ----
// Table: shared_songs
//   id: uuid (PK)
//   title: text
//   author: text
//   copyright: text
//   ccli_number: text
//   verses: jsonb
//   default_background: text
//   uploaded_by: uuid (FK -> auth.users)
//   church_id: text
//   created_at: timestamptz
//   updated_at: timestamptz

interface SharedSong {
  id: string
  title: string
  author: string
  copyright: string
  ccli_number: string
  verses: string
  default_background: string
  uploaded_by: string
  church_id: string | null
  created_at: string
  updated_at: string
}

export async function uploadSong(songId: string): Promise<boolean> {
  const session = getCurrentSession()
  if (!session) return false

  const song = getSong(songId)
  if (!song) return false

  const supabase = getSupabase()
  const { error } = await supabase.from('shared_songs').upsert({
    id: song.id,
    title: song.title,
    author: song.author,
    copyright: song.copyright,
    ccli_number: song.ccliNumber,
    verses: JSON.stringify(song.verses),
    default_background: song.defaultBackground,
    uploaded_by: session.user.id,
    updated_at: new Date().toISOString()
  })

  return !error
}

export async function searchSharedSongs(query: string): Promise<Song[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('shared_songs')
    .select('*')
    .or(`title.ilike.%${query}%,author.ilike.%${query}%`)
    .order('title')
    .limit(50)

  if (error || !data) return []

  return (data as SharedSong[]).map((row) => ({
    id: row.id,
    title: row.title,
    author: row.author,
    copyright: row.copyright,
    ccliNumber: row.ccli_number,
    verses: typeof row.verses === 'string' ? JSON.parse(row.verses) : row.verses,
    defaultBackground: row.default_background,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }))
}

export async function downloadSong(sharedSongId: string): Promise<Song | null> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('shared_songs')
    .select('*')
    .eq('id', sharedSongId)
    .single()

  if (error || !data) return null

  const row = data as SharedSong
  const song: Omit<Song, 'id' | 'createdAt' | 'updatedAt'> = {
    title: row.title,
    author: row.author,
    copyright: row.copyright,
    ccliNumber: row.ccli_number,
    verses: typeof row.verses === 'string' ? JSON.parse(row.verses) : row.verses,
    defaultBackground: row.default_background
  }

  return createSong(song)
}

export async function uploadAllSongs(): Promise<{ uploaded: number; failed: number }> {
  const session = getCurrentSession()
  if (!session) return { uploaded: 0, failed: 0 }

  const songs = getAllSongs()
  let uploaded = 0
  let failed = 0

  for (const song of songs) {
    const ok = await uploadSong(song.id)
    if (ok) uploaded++
    else failed++
  }

  return { uploaded, failed }
}

export async function getSharedSongCount(): Promise<number> {
  const supabase = getSupabase()
  const { count, error } = await supabase
    .from('shared_songs')
    .select('*', { count: 'exact', head: true })

  if (error) return 0
  return count || 0
}
