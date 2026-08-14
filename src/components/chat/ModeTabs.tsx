import { Tabs, TabsList, TabsTrigger } from '@/components/ui'
import type { AgentMode } from '@/types/protocol'

const TRIGGER_CLASS =
  'h-full flex-col items-start justify-center gap-0.5 rounded-xl border border-border bg-black/20 px-3.5 py-3 text-left whitespace-normal after:hidden data-active:border-primary/55 data-active:bg-primary/12 dark:data-active:border-primary/55 dark:data-active:bg-primary/12'

type ModeTabsProps = {
  mode: AgentMode
  onModeChange: (mode: AgentMode) => void
}

export const ModeTabs = ({ mode, onModeChange }: ModeTabsProps) => (
  <Tabs
    value={mode}
    onValueChange={(value) => onModeChange(value as AgentMode)}
    className="shrink-0"
  >
    <TabsList
      aria-label="Agent mode"
      className="grid h-auto w-full grid-cols-2 items-stretch gap-1.5 bg-transparent p-0 group-data-horizontal/tabs:h-auto"
    >
      <TabsTrigger value="google_live" className={TRIGGER_CLASS}>
        <span className="font-heading text-[0.92rem] font-semibold text-foreground">
          Google Live
        </span>
        <small className="font-mono text-[0.7rem] font-normal text-muted-foreground">
          Faster. Average voice.
        </small>
      </TabsTrigger>
      <TabsTrigger value="google_elevenlabs" className={TRIGGER_CLASS}>
        <span className="font-heading text-[0.92rem] font-semibold text-foreground">
          Gemini + ElevenLabs
        </span>
        <small className="font-mono text-[0.7rem] font-normal text-muted-foreground">
          Slower. Realistic voice.
        </small>
      </TabsTrigger>
    </TabsList>
  </Tabs>
)
