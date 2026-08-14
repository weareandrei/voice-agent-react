import { Mic } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { ConnectionStatus } from '@/types/protocol'

type TalkButtonProps = {
  isTalking: boolean
  status: ConnectionStatus
  onStart: () => void
  onStop: () => void
}

export const TalkButton = ({
  isTalking,
  status,
  onStart,
  onStop,
}: TalkButtonProps) => (
  <Button
    type="button"
    variant={isTalking ? 'default' : 'outline'}
    className={cn(
      'h-12 w-full rounded-full font-heading text-base font-semibold touch-none select-none',
      isTalking && 'scale-[1.02]',
    )}
    onMouseDown={() => onStart()}
    onMouseUp={onStop}
    onMouseLeave={() => {
      if (isTalking) onStop()
    }}
    onTouchStart={(event) => {
      event.preventDefault()
      onStart()
    }}
    onTouchEnd={(event) => {
      event.preventDefault()
      onStop()
    }}
  >
    <Mic />
    {status === 'connecting'
      ? 'Connecting…'
      : isTalking
        ? 'Release to send'
        : 'Hold to talk'}
  </Button>
)
