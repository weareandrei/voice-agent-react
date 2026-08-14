import { Alert, AlertDescription, AlertTitle } from '@/components/ui'
import type { SessionInfo } from '@/types/protocol'

type ContinuityAlertProps = {
  session: SessionInfo | null
}

export const ContinuityAlert = ({ session }: ContinuityAlertProps) => {
  if (!session?.continuing) return null

  return (
    <Alert className="shrink-0 rounded-r-lg rounded-l-none border-y-0 border-r-0 border-l-2 border-primary bg-primary/8">
      <AlertTitle className="font-heading text-[0.78rem] font-semibold tracking-[0.12em] text-primary uppercase">
        Conversation restored
      </AlertTitle>
      <AlertDescription>
        Your previous context is ready. Continue where you left off.
      </AlertDescription>
    </Alert>
  )
}
