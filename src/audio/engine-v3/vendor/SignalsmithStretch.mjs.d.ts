/** Minimal type declarations for signalsmith-stretch vendor copy */
declare module '../vendor/SignalsmithStretch.mjs' {
  interface StretchNode extends AudioWorkletNode {
    inputTime: number
    configure: (config: { blockMs?: number; intervalMs?: number; splitComputation?: boolean }) => Promise<void> | void
    latency: () => Promise<number>
    addBuffers: (channels: Float32Array[], transfer?: ArrayBufferLike[]) => Promise<number>
    dropBuffers: (toSeconds?: number) => Promise<{ start: number; end: number }>
    start: (opts: {
      input?: number
      rate?: number
      semitones?: number
      active?: boolean
    }) => Promise<void>
    schedule: (opts: {
      input?: number
      rate?: number
      semitones?: number
      active?: boolean
      loopStart?: number
      loopEnd?: number
      output?: number
      outputTime?: number
    }) => Promise<unknown>
    stop: (when?: number) => Promise<void> | void
    setInstrumentation?: (opts: unknown) => void
    getInstrumentMetrics?: () => unknown
    setUpdateInterval: (seconds: number, callback?: (time: number) => void) => Promise<void> | void
    disconnect: (dest?: AudioNode) => void
  }

  export default function SignalsmithStretch(
    audioContext: AudioContext,
    options: { numberOfInputs: number; outputChannelCount: number[] }
  ): Promise<StretchNode>
}
