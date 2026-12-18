// Tidebound Duel — tiny WebAudio synth. No audio files, no network:
// every sound is a few oscillators shaped on the fly, nautical and soft.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, { type = 'sine', dur = 0.18, gain = 0.12, delay = 0, slide = null } = {}) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.25, gain = 0.08, delay = 0, freq = 800 } = {}) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, { type: 'triangle', dur: 0.08, gain: 0.05 }); },
  play(suit) {
    const base = { tide: 392, storm: 523, ember: 330 }[suit] || 440;
    tone(base, { type: 'triangle', dur: 0.16, gain: 0.1, slide: base * 1.5 });
    noise({ dur: 0.12, gain: 0.03, freq: 1800 });
  },
  spell(suit) {
    const base = { tide: 587, storm: 784, ember: 494 }[suit] || 587;
    tone(base, { type: 'sine', dur: 0.3, gain: 0.1, slide: base * 2 });
    tone(base * 1.5, { type: 'sine', dur: 0.3, gain: 0.06, delay: 0.06 });
  },
  combo() {
    [523, 659, 784].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.22, gain: 0.09, delay: i * 0.07 }));
  },
  clash() {
    noise({ dur: 0.35, gain: 0.14, freq: 420 });
    tone(98, { type: 'sine', dur: 0.4, gain: 0.16, slide: 55 });
  },
  laneWin(suit) {
    const base = { tide: 523, storm: 784, ember: 392 }[suit] || 523;
    tone(base, { type: 'triangle', dur: 0.22, gain: 0.11, slide: base * 1.5 });
    tone(base * 2, { type: 'sine', dur: 0.18, gain: 0.06, delay: 0.07 });
  },
  ladder(step, damage = 0) {
    // Balatro-style rising pitch as lanes settle left → right.
    const base = [392, 523, 659][step] || 523;
    tone(base, { type: 'triangle', dur: 0.2, gain: 0.1 + Math.min(0.06, damage * 0.01), slide: base * 1.335 });
    tone(base * 2, { type: 'sine', dur: 0.16, gain: 0.05, delay: 0.05 });
  },
  heavy() { tone(147, { type: 'sawtooth', dur: 0.35, gain: 0.07, slide: 98 }); noise({ dur: 0.3, gain: 0.06, freq: 300 }); },
  hurt() { tone(220, { type: 'sawtooth', dur: 0.25, gain: 0.06, slide: 110 }); },
  heal() { tone(523, { dur: 0.25, gain: 0.07, slide: 784 }); },
  turn() { tone(440, { type: 'triangle', dur: 0.12, gain: 0.05 }); },
  win() {
    [392, 523, 659, 784, 1047].forEach((f, i) =>
      tone(f, { type: 'triangle', dur: 0.45, gain: 0.11, delay: i * 0.13 }));
    noise({ dur: 0.8, gain: 0.03, freq: 2400, delay: 0.2 });
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) =>
      tone(f, { type: 'sine', dur: 0.5, gain: 0.1, delay: i * 0.18 }));
  },
};
