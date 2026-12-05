/* global currentFrame, sampleRate */
// 702 · 02.12 · R1b: PCM capture worklet, now stamped by AudioWorkletGlobalScope.currentFrame.
// Source -> hp -> lp -> worklet in the MAIN AudioContext (one clock domain).
// Worklet is NOT connected to destination => no feedback.
// Posts a 2048-sample block plus the exact sample frame where that block started.
// The main thread derives content-center as blockStartFrame + F/2 - lag*H,
// never from performance.now() and never from the instant the message is received.
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._frameSize = 2048;
    this._buf = new Float32Array(this._frameSize);
    this._filled = 0;
    this._blockStartFrame = 0;
    this._blockIndex = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) {
      return true;
    }
    const ch = input[0];
    let i = 0;
    while (i < ch.length) {
      if (this._filled === 0) {
        // First sample of a new accumulator block. currentFrame is the frame
        // index of the first sample of THIS 128-sample render quantum.
        this._blockStartFrame = currentFrame + i;
      }
      this._buf[this._filled++] = ch[i++];
      if (this._filled >= this._frameSize) {
        this.port.postMessage({
          pcm: this._buf.slice(0),
          blockStartFrame: this._blockStartFrame,
          currentFrameAtPost: currentFrame + ch.length,
          blockIndex: this._blockIndex++,
          sr: sampleRate,
        });
        this._filled = 0;
      }
    }
    return true;
  }
}

registerProcessor('pcm-capture', PcmCaptureProcessor);
