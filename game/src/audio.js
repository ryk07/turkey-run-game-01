// All sound is synthesised with WebAudio — no audio files, no network.
// A little two-note gobble, a corn plink, a thud, a chase sting and a
// win fanfare, all built from plain oscillators.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.22;
    return this.muted;
  }

  tone(freq, duration, type, volume, when = 0, slideTo = 0) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  jump() { this.tone(320, 0.16, 'sine', 0.5, 0, 640); }
  doubleJump() { this.tone(420, 0.14, 'sine', 0.45, 0, 880); }
  dash() { this.tone(180, 0.22, 'sawtooth', 0.3, 0, 900); }
  corn() { this.tone(880, 0.09, 'triangle', 0.5); this.tone(1320, 0.12, 'triangle', 0.35, 0.06); }
  feather() { this.tone(660, 0.12, 'triangle', 0.5, 0, 990); this.tone(990, 0.16, 'triangle', 0.4, 0.09, 1320); }
  pie() { this.tone(523, 0.14, 'triangle', 0.5); this.tone(659, 0.14, 'triangle', 0.5, 0.1); this.tone(784, 0.2, 'triangle', 0.5, 0.2); }
  hit() { this.tone(140, 0.25, 'sawtooth', 0.6, 0, 60); this.tone(90, 0.2, 'square', 0.35, 0.02, 50); }
  gobble() {
    this.tone(220, 0.07, 'square', 0.28, 0, 160);
    this.tone(200, 0.07, 'square', 0.28, 0.09, 150);
    this.tone(260, 0.1, 'square', 0.28, 0.18, 180);
  }
  spotted() {
    this.tone(196, 0.18, 'sawtooth', 0.5);
    this.tone(233, 0.18, 'sawtooth', 0.5, 0.16);
    this.tone(294, 0.3, 'sawtooth', 0.55, 0.32);
  }
  escaped() {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((freq, i) => this.tone(freq, 0.22, 'triangle', 0.5, i * 0.13));
  }
  caught() {
    const notes = [392, 330, 262, 196];
    notes.forEach((freq, i) => this.tone(freq, 0.3, 'sawtooth', 0.4, i * 0.18));
  }
}
