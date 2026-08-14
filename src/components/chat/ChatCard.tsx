import { ConnectionIndicator } from './ConnectionIndicator'
import { ContinuityAlert } from './ContinuityAlert'
import { MessageComposer } from './MessageComposer'
import { ModeTabs } from './ModeTabs'
import { Transcript } from './Transcript'
import { Card, CardContent, CardFooter } from '@/components/ui'
import type { ChatModel } from '@/hooks/useAgentSession'

type ChatCardProps = {
  chat: ChatModel
}

export const ChatCard = ({ chat }: ChatCardProps) => (
  <Card className="mx-auto flex min-h-0 w-full flex-1 flex-col gap-3 rounded-none bg-transparent py-0 ring-0 md:max-w-[46rem] md:rounded-xl md:bg-card md:py-3.5 md:ring-1 md:ring-foreground/10">
    <CardContent className="flex min-h-0 flex-1 flex-col gap-3 px-0 md:px-(--card-spacing)">
      <ConnectionIndicator
        status={chat.status}
        agentState={chat.agentState}
        variant="badge"
      />
      <ModeTabs mode={chat.mode} onModeChange={chat.setMode} />
      <ContinuityAlert session={chat.session} />
      <Transcript
        messages={chat.messages}
        mode={chat.mode}
        session={chat.session}
        agentState={chat.agentState}
      />
    </CardContent>

    <CardFooter className="shrink-0 flex-col items-stretch gap-3 border-0 bg-transparent p-0 md:border-t md:p-(--card-spacing)">
      <MessageComposer
        composer={chat.composer}
        status={chat.status}
        agentState={chat.agentState}
      />
    </CardFooter>
  </Card>
)
