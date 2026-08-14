import { useEffect, useState } from 'react'
import { hasSeenOnboarding, markOnboardingSeen } from '@/lib/onboarding'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui'
import { cn } from '@/lib/utils'

type Step = {
  title: string
  body: string
  points?: string[]
}

const STEPS: Step[] = [
  {
    title: 'Two ways to talk',
    body: 'Pick a mode at the top of the screen.',
    points: [
      'Google Live — lower-quality voice, but faster. Everything stays inside Google’s infrastructure.',
      'Gemini + ElevenLabs — slower end-to-end, but the spoken voice sounds better.',
    ],
  },
  {
    title: 'Your history travels with you',
    body: 'Memory works on the same device and across devices.',
    points: [
      'Same device — reconnect anytime and the AI will recognise you.',
      'Another device — after you start chatting, tap “Continue on another device”, share the code, and your history stays preserved.',
    ],
  },
  {
    title: 'Speak or type',
    body: 'Use whichever feels natural — both work the same session.',
    points: [
      'Hold to talk, or type in the message box.',
      'The AI answers in text and voice together.',
    ],
  },
]

export const OnboardingDialog = () => {
  const [isOpen, setIsOpen] = useState(() => !hasSeenOnboarding())
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!isOpen) return
    setStep(0)
  }, [isOpen])

  const current = STEPS[step]
  const isFirst = step === 0
  const isLast = step === STEPS.length - 1

  const finish = () => {
    markOnboardingSeen()
    setIsOpen(false)
  }

  const goNext = () => {
    if (isLast) finish()
    else setStep((value) => value + 1)
  }

  const goBack = () => {
    setStep((value) => Math.max(0, value - 1))
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(next) => {
        if (!next) finish()
      }}
    >
      <DialogContent className="gap-3 sm:max-w-md" showCloseButton>
        <div className="flex gap-1.5" aria-hidden>
          {STEPS.map((_, index) => (
            <span
              key={index}
              className={cn(
                'size-1.5 rounded-full bg-foreground/20 transition-all',
                index === step && 'scale-125 bg-primary',
                index < step && 'bg-primary/45',
              )}
            />
          ))}
        </div>

        <DialogHeader>
          <p className="text-[0.72rem] tracking-[0.14em] text-muted-foreground uppercase">
            Step {step + 1} of {STEPS.length}
          </p>
          <DialogTitle className="font-heading text-2xl font-bold tracking-tight">
            {current.title}
          </DialogTitle>
          <DialogDescription className="text-[0.95rem] leading-relaxed">
            {current.body}
          </DialogDescription>
        </DialogHeader>

        {current.points ? (
          <ul className="grid list-disc gap-2.5 pl-4 marker:text-primary">
            {current.points.map((point) => (
              <li key={point} className="text-sm leading-relaxed text-foreground/90">
                {point}
              </li>
            ))}
          </ul>
        ) : null}

        <p className="text-center text-[0.72rem] text-muted-foreground">
          Press Esc to skip · you won’t see this again
        </p>

        <DialogFooter className="sm:justify-between">
          <Button type="button" variant="ghost" onClick={finish}>
            Skip
          </Button>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={goBack}
              disabled={isFirst}
            >
              Back
            </Button>
            <Button type="button" onClick={goNext}>
              {isLast ? 'Got it' : 'Next'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
