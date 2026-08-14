import { useEffect, useRef } from 'react'
import { MessageBubble } from './MessageBubble'
import { cn } from '@/lib/utils'
import type {
  AgentMode,
  AgentState,
  ChatMessage,
  SessionInfo,
} from '@/types/protocol'

type TranscriptProps = {
  messages: ChatMessage[]
  mode: AgentMode
  session: SessionInfo | null
  agentState: AgentState
}

export const Transcript = ({
  messages,
  mode,
  session,
  agentState,
}: TranscriptProps) => {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    container.scrollTop = container.scrollHeight
  }, [messages, agentState])

  return (
    <div
      ref={containerRef}
      className={cn(
        'min-h-0 flex-1 overflow-x-hidden overflow-y-auto py-2',
        messages.length === 0
          ? 'flex items-center justify-center'
          : 'grid content-start gap-3.5',
      )}
      aria-live="polite"
    >
      {messages.length === 0 ? (
        <p className="max-w-sm text-center text-sm text-muted-foreground">
          {emptyMessage(mode, session)}
        </p>
      ) : (
        messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))
      )}
    </div>
  )
}

const emptyMessage = (mode: AgentMode, session: SessionInfo | null) => {
  if (session?.continuing) {
    return 'Welcome back — the agent has your last conversation as context.'
  }

  return mode === 'google_live'
    ? 'Hold the talk button and speak — or type below.'
    : 'Type a message. Gemini streams text; ElevenLabs speaks it.'
}
