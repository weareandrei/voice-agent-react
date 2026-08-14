import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ALGORITHM } from '../lib/api'
import { createMp3Player } from '../lib/players'
import type {
  AgentState,
  ChatMessage,
  ClientPipelineMessage,
  ConnectionStatus,
  ServerMessage,
  SessionInfo,
} from '../types/protocol'

export const usePipelineChat = () => {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected')
  const [agentState, setAgentState] = useState<AgentState>('idle')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [session, setSession] = useState<SessionInfo | null>(null)
  const socketRef = useRef<WebSocket | null>(null)
  const assistantIdRef = useRef<string | null>(null)
  const playerRef = useRef(createMp3Player())

  const isConnected = status === 'connected' || status === 'connecting'
  const canSend = status === 'connected' && !isStreaming

  useEffect(() => {
    return () => {
      socketRef.current?.close()
      playerRef.current.stop()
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
    console.log('[pipeline] connecting — checking returning visitor via cookie_id')
    const socket = ALGORITHM.google_elevenlabs.connect()
    socketRef.current = socket

    socket.onmessage = (event) => handlePayload(String(event.data))
    socket.onerror = () => setStatus('error')
    socket.onclose = () => {
      console.log('[pipeline] websocket closed')
      socketRef.current = null
      assistantIdRef.current = null
      setIsStreaming(false)
      setAgentState('idle')
      setSession(null)
      setStatus((prev) => (prev === 'error' ? 'error' : 'disconnected'))
    }

    return new Promise((resolve, reject) => {
      socket.onopen = () => {
        console.log('[pipeline] websocket open — awaiting session payload')
        setStatus('connected')
        resolve(socket)
      }
      socket.addEventListener(
        'error',
        () => reject(new Error('Pipeline websocket failed')),
        { once: true },
      )
      socket.addEventListener(
        'close',
        () => reject(new Error('Pipeline websocket closed')),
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
        reject(new Error('Pipeline websocket failed while connecting'))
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
        console.log('[pipeline] CONTINUING conversation', info)
      } else {
        console.log('[pipeline] FRESH conversation', info)
      }
      if (info.continueCode) {
        console.log(
          `[pipeline] To continue on another device, use code ${info.continueCode}`,
        )
      }
      return
    }
    if (payload.type === 'continue_code_result') {
      console.log('[pipeline] continue_code_result', payload)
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
    if (payload.type === 'token') {
      appendAssistantToken(payload.text)
      return
    }
    if (payload.type === 'audio' && payload.format === 'mp3') {
      void playerRef.current.pushBase64(payload.data)
      return
    }
    if (payload.type === 'done') {
      finishAssistantStream()
      return
    }
    if (payload.type === 'error') {
      finishAssistantStream()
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

  const appendAssistantToken = (token: string) => {
    if (!token) return

    flushSync(() => {
      setIsStreaming(true)
      const existingId = assistantIdRef.current
      if (!existingId) {
        const id = crypto.randomUUID()
        assistantIdRef.current = id
        setMessages((prev) => [
          ...prev,
          { id, role: 'assistant', text: token, streaming: true },
        ])
        return
      }
      setMessages((prev) =>
        prev.map((message) => {
          if (message.id !== existingId) return message
          return {
            ...message,
            text: mergeStreamText(message.text, token),
            streaming: true,
          }
        }),
      )
    })
  }

  const finishAssistantStream = () => {
    const id = assistantIdRef.current
    assistantIdRef.current = null
    flushSync(() => {
      setIsStreaming(false)
      if (!id) return
      setMessages((prev) =>
        prev.map((message) =>
          message.id === id ? { ...message, streaming: false } : message,
        ),
      )
    })
  }

  const disconnect = () => {
    socketRef.current?.close()
    socketRef.current = null
    assistantIdRef.current = null
    playerRef.current.stop()
    playerRef.current = createMp3Player()
    setIsStreaming(false)
    setAgentState('idle')
    setStatus('disconnected')
  }

  const toggle = () => {
    if (isConnected) disconnect()
    else void connect()
  }

  const sendChat = async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || isStreaming) return false
    try {
      const socket = await connect()
      const outbound: ClientPipelineMessage = { type: 'chat', text: trimmed }
      socket.send(JSON.stringify(outbound))
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'user', text: trimmed },
      ])
      setIsStreaming(true)
      assistantIdRef.current = null
      playerRef.current.stop()
      playerRef.current = createMp3Player()
      return true
    } catch (error) {
      console.error('[pipeline] sendChat connect failed', error)
      return false
    }
  }

  const redeemContinueCode = async (code: string) => {
    const trimmed = code.trim()
    if (!trimmed) return false
    try {
      const socket = await connect()
      console.log('[pipeline] redeeming continue_code', trimmed)
      const outbound: ClientPipelineMessage = {
        type: 'continue_code',
        code: trimmed,
      }
      socket.send(JSON.stringify(outbound))
      return true
    } catch (error) {
      console.error('[pipeline] redeemContinueCode connect failed', error)
      return false
    }
  }

  return {
    status,
    agentState,
    messages,
    session,
    isConnected,
    isStreaming,
    canSend,
    connect,
    disconnect,
    toggle,
    sendChat,
    redeemContinueCode,
  }
}

/** Prefer cumulative snapshots when present; otherwise append deltas. */
const mergeStreamText = (existing: string, incoming: string): string => {
  if (!existing) return incoming
  if (incoming === existing) return existing
  if (incoming.startsWith(existing)) return incoming
  if (existing.endsWith(incoming)) return existing
  return existing + incoming
}
