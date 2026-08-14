export type AgentMode = 'google_live' | 'google_elevenlabs'

export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error'

export type AgentState =
  | 'idle'
  | 'ready'
  | 'listening'
  | 'thinking'
  | 'speaking'

export type ChatRole = 'user' | 'assistant'

export type ChatMessage = {
  id: string
  role: ChatRole
  text: string
  streaming?: boolean
}

export type SessionInfo = {
  continuing: boolean
  clientId: string | null
  conversationId: string | null
  priorSource: string | null
  priorPreview: string | null
  continueCode: string | null
}

export type ClientPipelineMessage =
  | {
      type: 'chat'
      text: string
    }
  | {
      type: 'continue_code'
      code: string
    }

export type ClientLiveMessage =
  | {
      type: 'audio'
      data: string
      mime_type?: string
    }
  | { type: 'audio_stream_end' }
  | { type: 'text'; text: string }
  | { type: 'ping' }
  | { type: 'continue_code'; code: string }

export type ServerMessage =
  | { type: 'token'; text: string }
  | { type: 'done' }
  | { type: 'error'; message: string }
  | { type: 'state'; value: AgentState | string }
  | {
      type: 'session'
      continuing: boolean
      client_id?: string | null
      conversation_id?: string | null
      prior_source?: string | null
      prior_preview?: string | null
      continue_code?: string | null
    }
  | {
      type: 'continue_code_result'
      ok: boolean
      message?: string
      continuing?: boolean
    }
  | {
      type: 'audio'
      data: string
      format?: 'mp3' | 'pcm'
      mime_type?: string
      sample_rate?: number
    }
  | {
      type: 'transcript'
      role: ChatRole
      text: string
      final?: boolean
    }
  | { type: 'turn_complete' }
  | { type: 'pong' }
