// 702 · песок: low-latency PCM capture worklet for PitchEngineV2Adapter mic path.
// Mirrors the app's yin-processor.js wiring (source -> hp -> lp -> worklet,
// worklet NOT connected to destination => no feedback). Posts raw mono Float32
// frames (frameSize samples) at ~21Hz so the main thread runs the V2 core
// without MediaStream->AnalyserNode buffering and without setInterval throttling.
class PcmCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._frameSize = 2048;
    this._buf = new Float32Array(this._frameSize);
    this._filled = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0]) return true;
    const ch = input[0];
    let i = 0;
    while (i < ch.length) {
      this._buf[this._filled++] = ch[i++];
      if (this._filled >= this._frameSize) {
        this.port.postMessage(this._buf.slice(0));
        this._filled = 0;
      }
    }
    return true;
  }
}

registerProcessor('pcm-capture', PcmCaptureProcessor);
