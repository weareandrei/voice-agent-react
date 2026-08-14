import { useState, type FormEvent } from 'react'
import { Smartphone } from 'lucide-react'
import {
  Button,
  Input,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui'
import type { ContinuationModel } from '@/hooks/useAgentSession'

type ContinueSessionProps = {
  continuation: ContinuationModel
}

export const ContinueSession = ({ continuation }: ContinueSessionProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [code, setCode] = useState('')

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open)
    if (open && !continuation.isConnected) void continuation.connect()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (await continuation.redeemContinueCode(code)) setCode('')
  }

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="relative z-20 h-auto max-w-[11.5rem] shrink-0 rounded-full px-3 py-2 text-left whitespace-normal md:fixed md:top-3.5 md:left-4 md:max-w-none md:whitespace-nowrap"
        >
          <Smartphone />
          Continue {continuation.hasMessages ? 'from' : 'on'} another device
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(calc(100vw-2rem),22rem)] gap-3 p-3"
      >
        {continuation.hasMessages ? (
          continuation.session?.continueCode ? (
            <PopoverHeader>
              <p className="font-heading text-[0.72rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                Your code
              </p>
              <PopoverTitle className="text-sm font-normal leading-snug">
                To continue on another device, use code{' '}
                <strong className="font-heading text-lg tracking-[0.12em] text-primary">
                  {continuation.session.continueCode}
                </strong>
              </PopoverTitle>
              <PopoverDescription>
                Share this code on another device to keep your history.
              </PopoverDescription>
            </PopoverHeader>
          ) : (
            <PopoverDescription>
              {continuation.status === 'connecting'
                ? 'Connecting to fetch your continue code…'
                : 'Your continue code will appear here once connected.'}
            </PopoverDescription>
          )
        ) : (
          <PopoverDescription>
            Already chatting on another device? Enter that code here to keep
            your history.
          </PopoverDescription>
        )}

        <form
          className="grid grid-cols-[1fr_auto] gap-2"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <Input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder={
              continuation.hasMessages
                ? 'Or enter a code to link…'
                : 'Enter continue code…'
            }
            autoComplete="off"
            className="h-9 tracking-[0.08em]"
          />
          <Button type="submit" disabled={!code.trim()} className="h-9 px-4">
            Link
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}
