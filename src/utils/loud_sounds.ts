// A media element can only be attached to a MediaElementAudioSourceNode once.
// Keep a dry path for bypass and reuse the graph across track changes.
export class LoudSounds {
  readonly context: AudioContext;
  readonly dry: GainNode;
  readonly wet: GainNode;
  enabled = false;

  constructor(media: HTMLMediaElement) {
    const context = (this.context = new AudioContext());
    try {
      this.dry = context.createGain();
      this.wet = context.createGain();
      this.wet.gain.value = 0;
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 6;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.25;
      this.dry.connect(context.destination);
      compressor.connect(this.wet);
      this.wet.connect(context.destination);
      const source = context.createMediaElementSource(media);
      source.connect(this.dry);
      source.connect(compressor);
    } catch (error) {
      void context.close();
      throw error;
    }
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    const now = this.context.currentTime;
    // Offset the compressor's automatic makeup gain (about 8 dB).
    this.dry.gain.setTargetAtTime(enabled ? 0 : 1, now, 0.005);
    this.wet.gain.setTargetAtTime(enabled ? 0.4 : 0, now, 0.005);
  }
}
