let ctx: AudioContext | null = null;
let enabled = true;

try {
  enabled = localStorage.getItem('drinkgame.sound') !== '0';
} catch {
  /* ignore */
}

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem('drinkgame.sound', on ? '1' : '0');
  } catch {
    /* ignore */
  }
}

export function soundOn(): boolean {
  return enabled;
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.06, delay = 0) {
  if (!enabled) return;
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  click: () => tone(520, 0.07, 'triangle', 0.04),
  tap: () => tone(760, 0.05, 'square', 0.03),
  spin: () => {
    tone(220, 0.16, 'sawtooth', 0.03);
    tone(330, 0.16, 'sawtooth', 0.03, 0.08);
    tone(440, 0.2, 'sawtooth', 0.03, 0.16);
  },
  win: () => {
    tone(523, 0.12, 'sine', 0.06);
    tone(659, 0.12, 'sine', 0.06, 0.1);
    tone(784, 0.22, 'sine', 0.06, 0.2);
  },
  lose: () => {
    tone(330, 0.18, 'sawtooth', 0.05);
    tone(220, 0.32, 'sawtooth', 0.05, 0.14);
  },
  boom: () => {
    tone(90, 0.5, 'sawtooth', 0.09);
    tone(60, 0.6, 'triangle', 0.08, 0.04);
  },
  go: () => tone(880, 0.08, 'square', 0.05),
  tick: () => tone(1200, 0.03, 'square', 0.02),
};
