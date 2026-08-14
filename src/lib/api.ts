import { withClientId } from './clientId'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://127.0.0.1:8000'

const websocketUrl = (path: string): string => {
  const url = new URL(path, BACKEND_URL)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return withClientId(url.toString())
}

export const ALGORITHM = {
  google_live: {
    connect: () => new WebSocket(websocketUrl('/ws/google_live')),
  },
  google_elevenlabs: {
    connect: () => new WebSocket(websocketUrl('/ws/google_elevenlabs')),
  },
} as const
