// Tiny WebAudio synthesizer: every sound is generated at runtime, no audio files.

export class GardenAudio {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.context) return this.context;
    const AudioContextClass = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AudioContextClass) return null;
    this.context = new AudioContextClass();
    return this.context;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  tone(frequency, duration, type = 'sine', volume = 0.12, delay = 0, slideTo = null) {
    if (this.muted) return;
    const context = this.ensureContext();
    if (!context) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  noise(duration = 0.16, volume = 0.07) {
    if (this.muted) return;
    const context = this.ensureContext();
    if (!context) return;
    const frames = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < frames; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / frames);
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
  }

  play(kind) {
    if (this.muted) return;
    switch (kind) {
      case 'plant':
        this.tone(260, 0.1, 'triangle', 0.1);
        this.tone(390, 0.16, 'sine', 0.08, 0.07);
        break;
      case 'water':
        this.noise(0.35, 0.05);
        this.tone(620, 0.18, 'sine', 0.045, 0, 380);
        break;
      case 'harvest':
        this.tone(520, 0.1, 'triangle', 0.1);
        this.tone(760, 0.13, 'triangle', 0.09, 0.08);
        break;
      case 'coin':
        this.tone(880, 0.09, 'square', 0.06);
        this.tone(1320, 0.16, 'square', 0.045, 0.08);
        break;
      case 'day':
        this.tone(330, 0.16, 'sine', 0.09);
        this.tone(440, 0.18, 'sine', 0.08, 0.12);
        this.tone(550, 0.24, 'sine', 0.07, 0.24);
        break;
      case 'pest':
        this.tone(180, 0.12, 'sawtooth', 0.06, 0, 90);
        break;
      case 'error':
        this.tone(190, 0.16, 'square', 0.045, 0, 130);
        break;
      case 'order':
        this.tone(660, 0.1, 'triangle', 0.09);
        this.tone(990, 0.22, 'triangle', 0.08, 0.1);
        break;
      case 'win':
        [523, 659, 784, 1046].forEach((note, index) => this.tone(note, 0.34, 'triangle', 0.1, index * 0.16));
        break;
      case 'click':
      default:
        this.tone(480, 0.055, 'sine', 0.05);
        break;
    }
  }
}
