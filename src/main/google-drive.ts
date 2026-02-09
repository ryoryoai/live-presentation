import { google } from 'googleapis'
import { createWriteStream } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import { randomUUID } from 'crypto'
import { getProviderToken } from './supabase'

export function extractFileIdFromUrl(urlOrId: string): string | null {
  // Direct file ID (no slashes)
  if (/^[\w-]{25,}$/.test(urlOrId)) return urlOrId

  // https://drive.google.com/file/d/FILE_ID/view
  const fileMatch = urlOrId.match(/\/file\/d\/([\w-]+)/)
  if (fileMatch) return fileMatch[1]

  // https://drive.google.com/open?id=FILE_ID
  const openMatch = urlOrId.match(/[?&]id=([\w-]+)/)
  if (openMatch) return openMatch[1]

  // https://docs.google.com/uc?id=FILE_ID
  const ucMatch = urlOrId.match(/uc\?.*id=([\w-]+)/)
  if (ucMatch) return ucMatch[1]

  return null
}

export async function downloadFromGoogleDrive(
  urlOrId: string,
  onProgress?: (downloaded: number, total: number) => void
): Promise<{ filePath: string; fileName: string }> {
  const fileId = extractFileIdFromUrl(urlOrId)
  if (!fileId) throw new Error('Invalid Google Drive URL or file ID')

  const token = getProviderToken()
  if (!token) throw new Error('Not authenticated with Google. Please sign in first.')

  const auth = new google.auth.OAuth2()
  auth.setCredentials({ access_token: token })

  const drive = google.drive({ version: 'v3', auth })

  // Get file metadata
  const metaRes = await drive.files.get({
    fileId,
    fields: 'name,size,mimeType'
  })

  const fileName = metaRes.data.name || `video-${fileId}.mp4`
  const totalSize = parseInt(metaRes.data.size || '0', 10)

  // Download file
  const tempPath = join(app.getPath('temp'), `gdrive-${randomUUID()}-${fileName}`)
  const dest = createWriteStream(tempPath)

  const res = await drive.files.get(
    { fileId, alt: 'media' },
    { responseType: 'stream' }
  )

  return new Promise((resolve, reject) => {
    let downloaded = 0

    res.data
      .on('data', (chunk: Buffer) => {
        downloaded += chunk.length
        if (onProgress) onProgress(downloaded, totalSize)
      })
      .on('end', () => {
        dest.end()
        resolve({ filePath: tempPath, fileName })
      })
      .on('error', (err: Error) => {
        dest.end()
        reject(err)
      })
      .pipe(dest)
  })
}
