import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
  downsample,
  floatTo16BitPCM,
  pcm16ToFloat32,
} from './audio'

const TARGET_INPUT_RATE = 16000

type CaptureHandle = {
  stop: () => void
}

/** Capture mic audio as 16kHz PCM16 chunks while active. */
export const startPcmCapture = async (
  onChunk: (base64Pcm: string) => void,
): Promise<CaptureHandle> => {
  const media = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
    },
  })

  const audioContext = new AudioContext()
  const source = audioContext.createMediaStreamSource(media)
  const processor = audioContext.createScriptProcessor(4096, 1, 1)

  processor.onaudioprocess = (event) => {
    const input = event.inputBuffer.getChannelData(0)
    const down = downsample(input, audioContext.sampleRate, TARGET_INPUT_RATE)
    const pcm = floatTo16BitPCM(down)
    onChunk(arrayBufferToBase64(pcm))
  }

  source.connect(processor)
  processor.connect(audioContext.destination)

  return {
    stop: () => {
      processor.disconnect()
      source.disconnect()
      media.getTracks().forEach((track) => track.stop())
      void audioContext.close()
    },
  }
}

/** Queue and play PCM16 LE audio chunks (default 24kHz from Gemini Live). */
export const createPcmPlayer = (sampleRate = 24000) => {
  let context: AudioContext | null = null
  let nextTime = 0

  const ensureContext = () => {
    if (!context) {
      context = new AudioContext({ sampleRate })
      nextTime = context.currentTime
    }
    return context
  }

  return {
    playBase64: async (base64: string) => {
      const ctx = ensureContext()
      if (ctx.state === 'suspended') await ctx.resume()

      const pcm = base64ToArrayBuffer(base64)
      const floatData = pcm16ToFloat32(pcm)
      const buffer = ctx.createBuffer(1, floatData.length, sampleRate)
      buffer.copyToChannel(floatData as Float32Array<ArrayBuffer>, 0)

      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(ctx.destination)

      const startAt = Math.max(ctx.currentTime + 0.02, nextTime)
      source.start(startAt)
      nextTime = startAt + buffer.duration
    },
    close: async () => {
      nextTime = 0
      if (context) {
        await context.close()
        context = null
      }
    },
  }
}

/** Play complete MP3 payloads one after another. */
export const createMp3Player = () => {
  let chain: Promise<void> = Promise.resolve()

  return {
    pushBase64: async (base64: string) => {
      chain = chain.then(async () => {
        const bytes = new Uint8Array(base64ToArrayBuffer(base64))
        const blob = new Blob([bytes], { type: 'audio/mpeg' })
        const url = URL.createObjectURL(blob)
        const el = new Audio(url)
        try {
          await new Promise<void>((resolve, reject) => {
            el.onended = () => resolve()
            el.onerror = () => reject(new Error('MP3 playback failed'))
            void el.play().catch(reject)
          })
        } finally {
          URL.revokeObjectURL(url)
        }
      })
      await chain
    },
    stop: () => {
      chain = Promise.resolve()
    },
  }
}
