import { ContinueSession } from '@/components/ContinueSession'
import { BrandHeader } from './BrandHeader'
import type { ContinuationModel } from '@/hooks/useAgentSession'

type AppHeaderProps = {
  continuation: ContinuationModel
}

export const AppHeader = ({ continuation }: AppHeaderProps) => (
  <div className="flex shrink-0 items-start justify-between gap-3 md:mx-auto md:block md:w-full md:max-w-lg">
    <BrandHeader />
    <ContinueSession continuation={continuation} />
  </div>
)
