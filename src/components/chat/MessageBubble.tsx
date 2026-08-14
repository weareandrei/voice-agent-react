import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/types/protocol'

type MessageBubbleProps = {
  message: ChatMessage
}

export const MessageBubble = ({ message }: MessageBubbleProps) => {
  const isUser = message.role === 'user'

  return (
    <article
      className={cn(
        'grid max-w-[92%] gap-1.5',
        isUser ? 'justify-self-end text-right' : 'justify-self-start',
      )}
    >
      <span className="text-[0.7rem] tracking-wider text-muted-foreground uppercase">
        {isUser ? 'You' : 'Agent'}
      </span>
      <p
        className={cn(
          'm-0 rounded-2xl px-3.5 py-3 font-mono text-sm leading-snug break-words whitespace-pre-wrap',
          isUser
            ? 'rounded-br-md bg-foreground text-background'
            : 'rounded-bl-md border border-border bg-white/5 text-foreground',
        )}
      >
        {message.text}
        {message.streaming ? (
          <span
            className="ml-[0.15ch] inline-block h-[1em] w-[0.45ch] animate-pulse bg-primary align-text-bottom"
            aria-hidden
          />
        ) : null}
      </p>
    </article>
  )
}
