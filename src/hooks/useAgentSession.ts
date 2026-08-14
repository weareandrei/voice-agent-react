import { useEffect, useState } from 'react'
import { useLiveVoice } from './useLiveVoice'
import { usePipelineChat } from './usePipelineChat'
import type {
  AgentMode,
  AgentState,
  ChatMessage,
  ConnectionStatus,
  SessionInfo,
} from '@/types/protocol'

type SharedComposer = {
  draft: string
  setDraft: (value: string) => void
  submit: () => Promise<void>
}

export type ComposerModel =
  | (SharedComposer & {
      kind: 'live'
      isTalking: boolean
      startTalking: () => Promise<void>
      stopTalking: () => void
    })
  | (SharedComposer & {
      kind: 'pipeline'
      isStreaming: boolean
    })

export type ChatModel = {
  mode: AgentMode
  setMode: (mode: AgentMode) => void
  status: ConnectionStatus
  agentState: AgentState
  messages: ChatMessage[]
  session: SessionInfo | null
  composer: ComposerModel
}

export type ContinuationModel = {
  hasMessages: boolean
  status: ConnectionStatus
  session: SessionInfo | null
  isConnected: boolean
  connect: () => Promise<WebSocket>
  redeemContinueCode: (code: string) => Promise<boolean>
}

export type AgentSession = {
  chat: ChatModel
  continuation: ContinuationModel
}

export const useAgentSession = (): AgentSession => {
  const [mode, setMode] = useState<AgentMode>('google_live')
  const [draft, setDraft] = useState('')
  const live = useLiveVoice()
  const pipeline = usePipelineChat()
  const active = mode === 'google_live' ? live : pipeline

  useEffect(() => {
    if (mode === 'google_live') {
      pipeline.disconnect()
    } else {
      live.disconnect()
    }
  }, [mode]) // eslint-disable-line react-hooks/exhaustive-deps -- mode owns the active transport

  const submit = async () => {
    const sent =
      mode === 'google_live'
        ? await live.sendText(draft)
        : await pipeline.sendChat(draft)

    if (sent) setDraft('')
  }

  const composer: ComposerModel =
    mode === 'google_live'
      ? {
          kind: 'live',
          draft,
          setDraft,
          submit,
          isTalking: live.isTalking,
          startTalking: live.startTalking,
          stopTalking: live.stopTalking,
        }
      : {
          kind: 'pipeline',
          draft,
          setDraft,
          submit,
          isStreaming: pipeline.isStreaming,
        }

  return {
    chat: {
      mode,
      setMode,
      status: active.status,
      agentState: active.agentState,
      messages: active.messages,
      session: active.session,
      composer,
    },
    continuation: {
      hasMessages: active.messages.length > 0,
      status: active.status,
      session: active.session,
      isConnected: active.isConnected,
      connect: active.connect,
      redeemContinueCode: active.redeemContinueCode,
    },
  }
}
