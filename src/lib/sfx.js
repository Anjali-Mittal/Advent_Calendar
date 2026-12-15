import { soundEngine } from './sound';

// Small synthesised game sounds. Silent where the browser has no audio.
function tone(freq, { at = 0, dur = 0.16, type = 'sine', vol = 0.18, to } = {}) {
  const ctx = soundEngine.ensureCtx();
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  pick: () => tone(520, { dur: 0.08, type: 'triangle', to: 700 }),
  thud: () => { tone(170, { dur: 0.22, type: 'triangle', vol: 0.35, to: 60 }); tone(900, { dur: 0.05, vol: 0.05 }); },
  pop: () => tone(420 + Math.random() * 160, { dur: 0.11, to: 1100, vol: 0.2 }),
  pipe: () => tone(240 + Math.random() * 80, { dur: 0.09, type: 'triangle', vol: 0.05, to: 330 }),
  no: () => tone(220, { dur: 0.18, type: 'triangle', to: 150 }),
  chime: () => [1047, 1319, 1568].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.5, vol: 0.1 })),
  jingle: () => [784, 988, 1175, 1568, 1319, 1568].forEach((f, i) => tone(f, { at: i * 0.16, dur: 0.6, vol: 0.12 })),
};
