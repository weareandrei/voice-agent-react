import { type FormEvent } from 'react'
import { Send } from 'lucide-react'
import { ConnectionIndicator } from './ConnectionIndicator'
import { TalkButton } from './TalkButton'
import { Button, Input } from '@/components/ui'
import type { ComposerModel } from '@/hooks/useAgentSession'
import type { AgentState, ConnectionStatus } from '@/types/protocol'

type MessageComposerProps = {
  composer: ComposerModel
  status: ConnectionStatus
  agentState: AgentState
}

export const MessageComposer = ({
  composer,
  status,
  agentState,
}: MessageComposerProps) => {
  const isPipelineBusy =
    composer.kind === 'pipeline' && composer.isStreaming
  const isDisabled = isPipelineBusy

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void composer.submit()
  }

  return (
    <>
      <div className="md:hidden">
        <ConnectionIndicator
          status={status}
          agentState={agentState}
          variant="text"
        />
      </div>

      {composer.kind === 'live' ? (
        <TalkButton
          isTalking={composer.isTalking}
          status={status}
          onStart={() => void composer.startTalking()}
          onStop={composer.stopTalking}
        />
      ) : null}

      <form
        className="grid grid-cols-[1fr_auto] gap-2"
        onSubmit={handleSubmit}
      >
        <Input
          type="text"
          value={composer.draft}
          onChange={(event) => composer.setDraft(event.target.value)}
          placeholder={placeholderFor(composer, status)}
          disabled={isDisabled}
          autoComplete="off"
          className="h-10 rounded-full px-4"
        />
        <Button
          type="submit"
          disabled={!composer.draft.trim() || isDisabled}
          className="h-10 rounded-full px-5"
        >
          <Send />
          {status === 'connecting' ? '…' : 'Send'}
        </Button>
      </form>
    </>
  )
}

const placeholderFor = (
  composer: ComposerModel,
  status: ConnectionStatus,
) => {
  if (status === 'connecting') return 'Connecting…'
  if (composer.kind === 'live') return 'Or type to Live…'
  if (composer.isStreaming) return 'Waiting for reply…'
  return 'Message Gemini…'
}
