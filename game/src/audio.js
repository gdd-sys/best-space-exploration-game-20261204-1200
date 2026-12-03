// Synthesised sound effects with WebAudio: no audio files, nothing to
// download. A soft thrust hum, a scan ping, pickup chimes, a discovery
// arpeggio and a damage thud. All original, all generated at run time.

export function createAudio() {
  let context = null;
  let muted = false;
  let hum = null;

  function ensure() {
    if (!context) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        context = new AC();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopHum();
      return muted;
    },
    isMuted() {
      return muted;
    },
    startHum() {
      const ctx = ensure();
      if (!ctx || muted || hum) return;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      amp.gain.value = 0.045;
      osc.connect(filter).connect(amp).connect(ctx.destination);
      osc.start();
      hum = { osc, amp };
    },
    stopHum() {
      if (!hum) return;
      try {
        hum.amp.gain.setTargetAtTime(0.0001, context.currentTime, 0.05);
        hum.osc.stop(context.currentTime + 0.2);
      } catch { /* already stopped */ }
      hum = null;
    },
    scan() {
      tone(880, 0.5, 'sine', 0.12, 0, 440);
      tone(1320, 0.35, 'sine', 0.06, 0.05);
    },
    pickup() {
      tone(660, 0.12, 'triangle', 0.1);
      tone(990, 0.18, 'triangle', 0.1, 0.07);
    },
    survey() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.11, i * 0.09));
    },
    dock() {
      tone(392, 0.15, 'sine', 0.1);
      tone(523, 0.25, 'sine', 0.1, 0.1);
    },
    hit() {
      tone(140, 0.3, 'square', 0.14, 0, 55);
    },
    win() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, i * 0.12));
    },
    lose() {
      tone(220, 0.8, 'sawtooth', 0.08, 0, 110);
    },
  };
}
