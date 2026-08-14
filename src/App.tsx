import { AppHeader, Atmosphere, ChatCard, OnboardingDialog } from '@/components'
import { useAgentSession } from '@/hooks/useAgentSession'

const App = () => {
  const agent = useAgentSession()

  return (
    <main className="relative isolate flex h-svh max-h-svh flex-col gap-3 overflow-hidden px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:gap-4 md:px-5 md:pt-4 md:pb-5">
      <Atmosphere />
      <OnboardingDialog />
      <AppHeader continuation={agent.continuation} />
      <ChatCard chat={agent.chat} />
    </main>
  )
}

export default App
