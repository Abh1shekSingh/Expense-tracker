class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setMuted(muteState) {
    this.muted = muteState;
  }

  // Crisp POS keypad micro-switch click
  click() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.03);
  }

  // Full 3-stage Thermal POS Billing Machine Print + Cut + Terminal Beep
  print() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const printDuration = 0.48; // Matches the 0.48s GSAP steps(12) feed

    // --- STAGE 1: Thermal Print-Head & Stepper Motor Ratchet ---
    const bufferSize = Math.floor(this.ctx.sampleRate * printDuration);
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);

    // Modulate noise in 12 mechanical steps to match the visual paper feed
    const steps = 12;
    const samplesPerStep = Math.floor(bufferSize / steps);
    for (let i = 0; i < bufferSize; i++) {
      const stepPos = (i % samplesPerStep) / samplesPerStep;
      // Sharp transient at the start of each step, slight decay within step
      const envelope = stepPos < 0.65 ? 1.0 - stepPos * 0.4 : 0.15;
      data[i] = (Math.random() * 2 - 1) * envelope;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    // Bandpass filter tuned to crisp thermal paper + roller friction
    const paperFilter = this.ctx.createBiquadFilter();
    paperFilter.type = 'bandpass';
    paperFilter.frequency.setValueAtTime(2400, now);
    paperFilter.Q.setValueAtTime(1.8, now);

    const paperGain = this.ctx.createGain();
    paperGain.gain.setValueAtTime(0.09, now);
    paperGain.gain.setValueAtTime(0.09, now + printDuration - 0.04);
    paperGain.gain.exponentialRampToValueAtTime(0.001, now + printDuration);

    noise.connect(paperFilter);
    paperFilter.connect(paperGain);
    paperGain.connect(this.ctx.destination);
    noise.start(now);

    // Subtle stepper motor buzz underneath the paper sound
    const motorOsc = this.ctx.createOscillator();
    const motorGain = this.ctx.createGain();
    motorOsc.type = 'sawtooth';
    motorOsc.frequency.setValueAtTime(145, now);
    motorOsc.frequency.linearRampToValueAtTime(165, now + printDuration);

    motorGain.gain.setValueAtTime(0.025, now);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + printDuration);

    motorOsc.connect(motorGain);
    motorGain.connect(this.ctx.destination);
    motorOsc.start(now);
    motorOsc.stop(now + printDuration);

    // --- STAGE 2: Auto-Cutter / Serrated Paper Zip (at 0.50s) ---
    const cutStart = now + 0.50;
    const cutDuration = 0.09;
    const cutBufferSize = Math.floor(this.ctx.sampleRate * cutDuration);
    const cutBuffer = this.ctx.createBuffer(1, cutBufferSize, this.ctx.sampleRate);
    const cutData = cutBuffer.getChannelData(0);
    for (let i = 0; i < cutBufferSize; i++) {
      cutData[i] = Math.random() * 2 - 1;
    }

    const cutNoise = this.ctx.createBufferSource();
    cutNoise.buffer = cutBuffer;

    const cutFilter = this.ctx.createBiquadFilter();
    cutFilter.type = 'highpass';
    cutFilter.frequency.setValueAtTime(3200, cutStart);

    const cutGain = this.ctx.createGain();
    cutGain.gain.setValueAtTime(0.001, cutStart);
    cutGain.gain.linearRampToValueAtTime(0.11, cutStart + 0.02);
    cutGain.gain.exponentialRampToValueAtTime(0.001, cutStart + cutDuration);

    cutNoise.connect(cutFilter);
    cutFilter.connect(cutGain);
    cutGain.connect(this.ctx.destination);
    cutNoise.start(cutStart);

    // --- STAGE 3: Crisp POS Terminal Confirmation Beep (at 0.62s) ---
    const beepStart = now + 0.62;
    const beepOsc = this.ctx.createOscillator();
    const beepGain = this.ctx.createGain();

    beepOsc.type = 'sine';
    beepOsc.frequency.setValueAtTime(2050, beepStart);
    beepOsc.frequency.setValueAtTime(2450, beepStart + 0.055);

    beepGain.gain.setValueAtTime(0.045, beepStart);
    beepGain.gain.setValueAtTime(0.045, beepStart + 0.11);
    beepGain.gain.exponentialRampToValueAtTime(0.0001, beepStart + 0.14);

    beepOsc.connect(beepGain);
    beepGain.connect(this.ctx.destination);

    beepOsc.start(beepStart);
    beepOsc.stop(beepStart + 0.15);
  }

  // Low mechanical void/cancel thud
  trash() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.12);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.13);
  }
}

export const sound = new SoundEngine();