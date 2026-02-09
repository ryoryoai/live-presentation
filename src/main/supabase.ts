import { createClient, SupabaseClient, Session } from '@supabase/supabase-js'
import { shell } from 'electron'
import { createServer, IncomingMessage, ServerResponse } from 'http'
import { URL } from 'url'
import { getDb } from './database'

// These should be set via environment variables or a config file
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://your-project.supabase.co'
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'your-anon-key'

let supabase: SupabaseClient | null = null
let currentSession: Session | null = null

export function getSupabase(): SupabaseClient {
  if (!supabase) {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
      }
    })
  }
  return supabase
}

export function getCurrentSession(): Session | null {
  return currentSession
}

/**
 * OAuth login flow for Electron desktop app.
 * Opens the system browser for Google consent, captures the callback via a local HTTP server.
 */
export async function loginWithGoogle(): Promise<Session | null> {
  const client = getSupabase()

  return new Promise((resolve, reject) => {
    // Start a temporary local HTTP server to catch the OAuth callback
    const server = createServer((req: IncomingMessage, res: ServerResponse) => {
      const url = new URL(req.url || '/', `http://localhost`)
      const accessToken = url.searchParams.get('access_token') || url.hash?.match(/access_token=([^&]+)/)?.[1]
      const refreshToken = url.searchParams.get('refresh_token') || url.hash?.match(/refresh_token=([^&]+)/)?.[1]

      // Serve a page that extracts tokens from the URL fragment
      if (!accessToken) {
        res.writeHead(200, { 'Content-Type': 'text/html' })
        res.end(`
          <html><body>
            <p>Completing login...</p>
            <script>
              const hash = window.location.hash.substring(1);
              const params = new URLSearchParams(hash);
              const access_token = params.get('access_token');
              const refresh_token = params.get('refresh_token');
              if (access_token) {
                window.location.href = '/?access_token=' + access_token + '&refresh_token=' + refresh_token;
              } else {
                document.body.innerHTML = '<p>Login failed. You can close this window.</p>';
              }
            </script>
          </body></html>
        `)
        return
      }

      // Got tokens - set the session
      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end('<html><body><p>Login successful! You can close this window.</p></body></html>')

      server.close()

      // Check for provider_token (Google access token for Drive API)
      const providerToken = url.searchParams.get('provider_token')
      const providerRefreshToken = url.searchParams.get('provider_refresh_token')

      if (accessToken && refreshToken) {
        client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken }).then(({ data, error }) => {
          if (error) {
            reject(error)
          } else {
            currentSession = data.session
            // Store provider tokens for Google Drive access
            if (providerToken) storeProviderToken(providerToken)
            if (providerRefreshToken) storeProviderRefreshToken(providerRefreshToken)
            resolve(data.session)
          }
        })
      } else {
        resolve(null)
      }
    })

    // Listen on a random port
    server.listen(0, '127.0.0.1', async () => {
      const address = server.address()
      if (!address || typeof address === 'string') {
        server.close()
        reject(new Error('Failed to start callback server'))
        return
      }

      const port = address.port
      const redirectUrl = `http://127.0.0.1:${port}`

      try {
        const { data, error } = await client.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: redirectUrl,
            skipBrowserRedirect: true,
            scopes: 'https://www.googleapis.com/auth/drive.readonly'
          }
        })

        if (error || !data.url) {
          server.close()
          reject(error || new Error('No auth URL returned'))
          return
        }

        // Open the auth URL in the system browser
        shell.openExternal(data.url)
      } catch (err) {
        server.close()
        reject(err)
      }

      // Timeout after 5 minutes
      setTimeout(() => {
        server.close()
        resolve(null)
      }, 5 * 60 * 1000)
    })
  })
}

function storeProviderToken(token: string): void {
  try {
    const db = getDb()
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('provider_token', ?)").run(JSON.stringify(token))
  } catch {
    // Settings table may not exist yet
  }
}

function storeProviderRefreshToken(token: string): void {
  try {
    const db = getDb()
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('provider_refresh_token', ?)").run(JSON.stringify(token))
  } catch {
    // Settings table may not exist yet
  }
}

export function getProviderToken(): string | null {
  try {
    const db = getDb()
    const row = db.prepare("SELECT value FROM settings WHERE key = 'provider_token'").get() as { value: string } | undefined
    if (row) return JSON.parse(row.value)
  } catch {
    // no token stored
  }
  return null
}

export async function logout(): Promise<void> {
  const client = getSupabase()
  await client.auth.signOut()
  currentSession = null
}

export async function restoreSession(): Promise<Session | null> {
  const client = getSupabase()
  const { data } = await client.auth.getSession()
  currentSession = data.session
  return currentSession
}
