import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ALGORITHM } from '../lib/api'
import { createPcmPlayer, startPcmCapture } from '../lib/players'
import type {
  AgentState,
  ChatMessage,
  ClientLiveMessage,
  ConnectionStatus,
  ServerMessage,
  SessionInfo,
} from '../types/protocol'

export const useLiveVoice = () => {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected')
  const [agentState, setAgentState] = useState<AgentState>('idle')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isTalking, setIsTalking] = useState(false)
  const [session, setSession] = useState<SessionInfo | null>(null)
  const socketRef = useRef<WebSocket | null>(null)
  const captureRef = useRef<{ stop: () => void } | null>(null)
  const playerRef = useRef(createPcmPlayer(24000))
  const userPartialRef = useRef<string | null>(null)
  const assistantPartialRef = useRef<string | null>(null)
  const wantTalkRef = useRef(false)

  const isConnected = status === 'connected' || status === 'connecting'

  useEffect(() => {
    return () => {
      captureRef.current?.stop()
      socketRef.current?.close()
      void playerRef.current.close()
    }
  }, [])

  const connect = (): Promise<WebSocket> => {
    const existing = socketRef.current
    if (existing?.readyState === WebSocket.OPEN) {
      return Promise.resolve(existing)
    }
    if (existing?.readyState === WebSocket.CONNECTING) {
      return waitForOpen(existing)
    }

    setStatus('connecting')
    setSession(null)
    console.log('[live] connecting — checking returning visitor via cookie_id')
    const socket = ALGORITHM.google_live.connect()
    socketRef.current = socket

    socket.onmessage = (event) => handlePayload(String(event.data))
    socket.onerror = () => setStatus('error')
    socket.onclose = () => {
      console.log('[live] websocket closed')
      socketRef.current = null
      captureRef.current?.stop()
      captureRef.current = null
      setIsTalking(false)
      setAgentState('idle')
      setSession(null)
      setStatus((prev) => (prev === 'error' ? 'error' : 'disconnected'))
    }

    return new Promise((resolve, reject) => {
      socket.onopen = () => {
        console.log('[live] websocket open — awaiting session payload')
        setStatus('connected')
        resolve(socket)
      }
      socket.addEventListener(
        'error',
        () => reject(new Error('Live websocket failed')),
        { once: true },
      )
      socket.addEventListener(
        'close',
        () => reject(new Error('Live websocket closed')),
        { once: true },
      )
    })
  }

  const waitForOpen = (socket: WebSocket): Promise<WebSocket> => {
    return new Promise((resolve, reject) => {
      if (socket.readyState === WebSocket.OPEN) {
        resolve(socket)
        return
      }
      const onOpen = () => {
        cleanup()
        resolve(socket)
      }
      const onFail = () => {
        cleanup()
        reject(new Error('Live websocket failed while connecting'))
      }
      const cleanup = () => {
        socket.removeEventListener('open', onOpen)
        socket.removeEventListener('error', onFail)
        socket.removeEventListener('close', onFail)
      }
      socket.addEventListener('open', onOpen)
      socket.addEventListener('error', onFail)
      socket.addEventListener('close', onFail)
    })
  }

  const handlePayload = (raw: string) => {
    let payload: ServerMessage
    try {
      payload = JSON.parse(raw) as ServerMessage
    } catch {
      return
    }

    if (payload.type === 'session') {
      const info: SessionInfo = {
        continuing: Boolean(payload.continuing),
        clientId: payload.client_id ?? null,
        conversationId: payload.conversation_id ?? null,
        priorSource: payload.prior_source ?? null,
        priorPreview: payload.prior_preview ?? null,
        continueCode: payload.continue_code ?? null,
      }
      setSession(info)
      if (info.continuing) {
        console.log('[live] CONTINUING conversation', info)
      } else {
        console.log('[live] FRESH conversation', info)
      }
      if (info.continueCode) {
        console.log(
          `[live] To continue on another device, use code ${info.continueCode}`,
        )
      }
      return
    }

    if (payload.type === 'continue_code_result') {
      console.log('[live] continue_code_result', payload)
      if (payload.message) {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            text: payload.message ?? '',
          },
        ])
      }
      return
    }

    if (payload.type === 'state') {
      setAgentState(payload.value as AgentState)
      return
    }

    if (payload.type === 'audio' && (payload.format === 'pcm' || !payload.format)) {
      void playerRef.current.playBase64(payload.data)
      return
    }

    if (payload.type === 'transcript') {
      upsertTranscript(payload.role, payload.text, Boolean(payload.final))
      return
    }

    if (payload.type === 'turn_complete') {
      userPartialRef.current = null
      assistantPartialRef.current = null
      setMessages((prev) =>
        prev.map((message) =>
          message.streaming ? { ...message, streaming: false } : message,
        ),
      )
      return
    }

    if (payload.type === 'error') {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: `Error: ${payload.message}`,
        },
      ])
    }
  }

  const upsertTranscript = (
    role: 'user' | 'assistant',
    text: string,
    final: boolean,
  ) => {
    if (!text) return

    flushSync(() => {
      const partialRef = role === 'user' ? userPartialRef : assistantPartialRef
      const existingId = partialRef.current

      if (!existingId) {
        const id = crypto.randomUUID()
        // Keep tracking the bubble until the turn ends, even if a chunk is marked final.
        partialRef.current = id
        setMessages((prev) => [
          ...prev,
          { id, role, text, streaming: !final },
        ])
        return
      }

      setMessages((prev) =>
        prev.map((message) => {
          if (message.id !== existingId) return message
          return {
            ...message,
            text: mergeTranscript(message.text, text),
            streaming: !final,
          }
        }),
      )
    })
  }

  const disconnect = () => {
    captureRef.current?.stop()
    captureRef.current = null
    setIsTalking(false)
    socketRef.current?.close()
    socketRef.current = null
    void playerRef.current.close()
    playerRef.current = createPcmPlayer(24000)
    setAgentState('idle')
    setStatus('disconnected')
  }

  const toggle = () => {
    if (isConnected) disconnect()
    else void connect()
  }

  const startTalking = async () => {
    if (isTalking || wantTalkRef.current) return
    wantTalkRef.current = true
    try {
      const socket = await connect()
      if (!wantTalkRef.current) return
      setIsTalking(true)
      setAgentState('listening')
      captureRef.current = await startPcmCapture((base64) => {
        if (!wantTalkRef.current || socket.readyState !== WebSocket.OPEN) return
        const msg: ClientLiveMessage = {
          type: 'audio',
          data: base64,
          mime_type: 'audio/pcm;rate=16000',
        }
        socket.send(JSON.stringify(msg))
      })
      if (!wantTalkRef.current) {
        captureRef.current?.stop()
        captureRef.current = null
      }
    } catch (error) {
      console.error('[live] startTalking connect failed', error)
      wantTalkRef.current = false
      setIsTalking(false)
      setAgentState('idle')
    }
  }

  const stopTalking = () => {
    wantTalkRef.current = false
    captureRef.current?.stop()
    captureRef.current = null
    setIsTalking(false)
    const socket = socketRef.current
    if (socket && socket.readyState === WebSocket.OPEN) {
      const msg: ClientLiveMessage = { type: 'audio_stream_end' }
      socket.send(JSON.stringify(msg))
      setAgentState('thinking')
    }
  }

  const sendText = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return false
    try {
      const socket = await connect()
      const msg: ClientLiveMessage = { type: 'text', text: trimmed }
      socket.send(JSON.stringify(msg))
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'user', text: trimmed },
      ])
      setAgentState('thinking')
      return true
    } catch (error) {
      console.error('[live] sendText connect failed', error)
      return false
    }
  }

  const redeemContinueCode = async (code: string) => {
    const trimmed = code.trim()
    if (!trimmed) return false
    try {
      const socket = await connect()
      console.log('[live] redeeming continue_code', trimmed)
      const msg: ClientLiveMessage = { type: 'continue_code', code: trimmed }
      socket.send(JSON.stringify(msg))
      return true
    } catch (error) {
      console.error('[live] redeemContinueCode connect failed', error)
      return false
    }
  }

  return {
    status,
    agentState,
    messages,
    session,
    isConnected,
    isTalking,
    connect,
    disconnect,
    toggle,
    startTalking,
    stopTalking,
    sendText,
    redeemContinueCode,
  }
}

/** Gemini Live may send deltas or cumulative snapshots — support both. */
const mergeTranscript = (existing: string, incoming: string): string => {
  if (!existing) return incoming
  if (incoming === existing) return existing
  if (incoming.startsWith(existing)) return incoming
  if (existing.endsWith(incoming)) return existing
  return existing + incoming
}
