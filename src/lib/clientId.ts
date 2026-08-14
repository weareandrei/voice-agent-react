const STORAGE_KEY = 'oya_client_id'
const EXPIRY_MS = 7 * 24 * 60 * 60 * 1000

type StoredClientId = {
  id: string
  expiresAt: number
}

const readStored = (): StoredClientId | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredClientId
    if (!parsed?.id || typeof parsed.expiresAt !== 'number') return null
    return parsed
  } catch {
    return null
  }
}

const writeStored = (value: StoredClientId) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}

/** Anonymous browser id that expires after 7 days on the client. */
export const getClientId = (): string => {
  const existing = readStored()
  const now = Date.now()
  if (existing && existing.expiresAt > now) {
    console.log('[clientId] reusing cookie_id', {
      id: existing.id,
      expiresInMs: existing.expiresAt - now,
    })
    return existing.id
  }

  const id = crypto.randomUUID()
  writeStored({ id, expiresAt: now + EXPIRY_MS })
  console.log('[clientId] minted new cookie_id (expired or missing)', { id })
  return id
}

export const withClientId = (wsUrl: string): string => {
  const cookieId = getClientId()
  const base =
    wsUrl.startsWith('ws://') || wsUrl.startsWith('wss://')
      ? new URL(wsUrl)
      : new URL(wsUrl, window.location.href)
  base.searchParams.set('cookie_id', cookieId)
  console.log('[clientId] attaching cookie_id to websocket', {
    cookieId,
    url: base.toString(),
  })
  return base.toString()
}
