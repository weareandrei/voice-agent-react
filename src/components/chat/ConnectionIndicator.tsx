import { Badge } from '@/components/ui'
import { cn } from '@/lib/utils'
import type { AgentState, ConnectionStatus } from '@/types/protocol'

type ConnectionIndicatorProps = {
  status: ConnectionStatus
  agentState: AgentState
  variant: 'text' | 'badge'
}

export const ConnectionIndicator = ({
  status,
  agentState,
  variant,
}: ConnectionIndicatorProps) => {
  const label = `${statusLabel(status)} · ${agentLabel(agentState)}`
  const labelClassName = cn(
    'tracking-wide text-muted-foreground',
    status === 'connected' && 'text-emerald-100/90',
    status === 'error' && 'text-destructive/80',
  )

  if (variant === 'text') {
    return (
      <p role="status" className={cn('text-center text-sm', labelClassName)}>
        {label}
      </p>
    )
  }

  return (
    <Badge
      variant="outline"
      role="status"
      className="pointer-events-none fixed top-3.5 right-4 z-20 hidden h-auto gap-2 bg-background/70 px-2.5 py-1.5 backdrop-blur-md md:inline-flex"
    >
      <span
        className={cn(
          'size-2 rounded-full bg-muted-foreground shadow-[0_0_0_3px_rgb(92_101_112/0.2)] transition-all',
          status === 'connecting' &&
            'animate-pulse bg-primary shadow-[0_0_0_3px_rgb(201_148_74/0.22)]',
          status === 'connected' &&
            'bg-emerald-400 shadow-[0_0_0_3px_rgb(111_175_122/0.22)]',
          status === 'error' &&
            'bg-destructive shadow-[0_0_0_3px_rgb(196_107_93/0.22)]',
        )}
        aria-hidden
      />
      <span className={cn('text-[0.8rem]', labelClassName)}>{label}</span>
    </Badge>
  )
}

const statusLabel = (status: ConnectionStatus) => {
  switch (status) {
    case 'connecting':
      return 'Connecting'
    case 'connected':
      return 'Connected'
    case 'error':
      return 'Error'
    default:
      return 'Ready'
  }
}

const agentLabel = (state: AgentState) => {
  switch (state) {
    case 'ready':
      return 'ready'
    case 'listening':
      return 'listening'
    case 'thinking':
      return 'thinking'
    case 'speaking':
      return 'speaking'
    default:
      return 'idle'
  }
}
