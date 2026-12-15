import { useRef, useState } from 'react';
import { ease, glow, oval } from '../birthday/draw';
import { heart } from '../birthday/extras';
import { useCanvasScene } from './useCanvasScene';
import { EndNotes } from './EndNotes';
import { box } from './people';
import { standing } from './figures';

const PARTS = ['walls', 'roof', 'door', 'left window', 'right window'];
const CANDIES = ['gumdrop', 'peppermint', 'icing', 'cane', 'star'];
const NEEDED = 6;

function candy(g, kind, x, y, s, hue = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (kind === 'gumdrop') { const c = ['#e0566a', '#7bc47f', '#f2b53c', '#b58adf'][hue % 4]; g.beginPath(); g.arc(0, 2, 11, Math.PI, 0); g.lineTo(11, 8); g.lineTo(-11, 8); g.fillStyle = c; g.fill(); oval(g, -4, -3, 3, 3, 'rgba(255,255,255,.7)'); }
  if (kind === 'peppermint') { oval(g, 0, 0, 12, 12, '#fff'); g.fillStyle = '#d8364f'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 12, (i * Math.PI) / 2, (i * Math.PI) / 2 + 0.75); g.fill(); } }
  if (kind === 'icing') { for (let i = 0; i < 6; i++) oval(g, Math.cos((i * Math.PI) / 3) * 8, Math.sin((i * Math.PI) / 3) * 8, 5, 5, '#fff7ee'); oval(g, 0, 0, 4, 4, '#ff9fb4'); }
  if (kind === 'cane') { g.lineCap = 'round'; g.lineWidth = 7; const hook = () => { g.beginPath(); g.moveTo(5, 16); g.lineTo(5, -6); g.arc(-1, -6, 6, 0, Math.PI, true); g.stroke(); }; g.strokeStyle = '#fff'; hook(); g.strokeStyle = '#d8364f'; g.setLineDash([5, 6]); hook(); }
  if (kind === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? 5 : 12; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.fillStyle = '#ffe27a'; g.fill(); }
  g.restore();
}

export function Gingerbread({ text, sign }) {
  const [hud, setHud] = useState({ step: 0, stuck: 0, done: false });
  const S = useRef({ step: 0, placed: [], deco: [], kind: 'gumdrop', done: null, t: 0 });
  const sync = () => setHud({ step: S.current.step, stuck: S.current.deco.length, done: S.current.done !== null });
  const reset = () => { Object.assign(S.current, { step: 0, placed: [], deco: [], done: null }); sync(); };

  const ref = useCanvasScene(({ ctx: g, w, h }) => {
    const u = Math.min(w / 390, h / 740), cx = w / 2, base = h * 0.57, tray = h * 0.69;
    const spot = (i) => cx + (i - 2) * 66 * u;
    const onHouse = (x, y) => Math.abs(x - cx) < 130 * u && y > base - 250 * u && y < base + 8 * u;
    const part = (name, k) => {
      const drop = (1 - ease(k)) * -120 * u;
      g.save(); g.translate(cx, base + drop); g.scale(u, u);
      if (name === 'walls') { box(g, -88, -118, 176, 118, 8, '#b9773f'); g.strokeStyle = '#fff5e8'; g.lineWidth = 7; g.strokeRect(-84, -114, 168, 110); }
      if (name === 'roof') {
        g.beginPath(); g.moveTo(-116, -108); g.lineTo(0, -208); g.lineTo(116, -108); g.closePath(); g.fillStyle = '#8d4f2b'; g.fill();
        g.strokeStyle = '#fff5e8'; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-116, -108); g.lineTo(0, -208); g.lineTo(116, -108); g.stroke();
        for (let i = -5; i <= 5; i++) oval(g, i * 21, -108, 11, 9, '#fff5e8');
      }
      if (name === 'door') { box(g, -22, -66, 44, 66, [22, 22, 0, 0], '#7a3f24'); oval(g, 12, -30, 4, 4, '#ffd36b'); }
      if (name.endsWith('window')) { const x = name.startsWith('left') ? -54 : 54; box(g, x - 20, -86, 40, 40, 8, '#ffd98a'); g.strokeStyle = '#fff5e8'; g.lineWidth = 4; g.strokeRect(x - 20, -86, 40, 40); g.beginPath(); g.moveTo(x, -86); g.lineTo(x, -46); g.moveTo(x - 20, -66); g.lineTo(x + 20, -66); g.stroke(); }
      g.restore();
    };
    return {
      down(x, y) {
        const s = S.current;
        if (s.done !== null) return;
        if (s.step < PARTS.length) { if (Math.abs(y - tray) < 56 * u) { s.placed.push({ name: PARTS[s.step], at: s.t }); s.step += 1; sync(); } return; }
        if (Math.abs(y - tray) < 34 * u) { const i = CANDIES.findIndex((_, n) => Math.abs(x - spot(n)) < 32 * u); if (i >= 0) s.kind = CANDIES[i]; return; }
        if (onHouse(x, y) && s.deco.length < 60) { s.deco.push({ kind: s.kind, x: (x - cx) / u, y: (y - base) / u, hue: s.deco.length }); sync(); }
      },
      move() {},
      up() {},
      frame(t) {
        const s = S.current;
        s.t = t;
        const glowing = s.done === null ? 0 : ease((t - s.done) / 1.5);
        const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2a1d3d'); sky.addColorStop(1, '#6b3f55'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 16; i++) { const x = (i + 0.5) * (w / 16), y = h * 0.14 + Math.sin(i * 1.7) * 10; glow(g, x, y, 18 * u, '255,220,150', 0.3 + 0.25 * Math.sin(t * 2 + i)); oval(g, x, y, 4 * u, 6 * u, ['#ff8fa3', '#ffd36b', '#8fd6a0', '#9cc7ff'][i % 4]); }
        g.fillStyle = '#7a4c36'; g.fillRect(0, base, w, h);
        oval(g, cx, base + 6 * u, 150 * u, 20 * u, '#f4efe8');
        glow(g, cx, base - 90 * u, (170 + 120 * glowing) * u, '255,200,120', 0.12 + 0.35 * glowing);
        if (!s.placed.length) { g.setLineDash([8, 9]); g.strokeStyle = 'rgba(255,240,220,.5)'; g.lineWidth = 3; g.strokeRect(cx - 88 * u, base - 118 * u, 176 * u, 118 * u); g.setLineDash([]); }
        s.placed.forEach((p) => part(p.name, (t - p.at) / 0.45));
        s.deco.forEach((d) => candy(g, d.kind, cx + d.x * u, base + d.y * u, u, d.hue));
        if (s.done !== null) {
          standing(g, 'her', cx - 150 * u, base + 70 * u, 0.36 * u, t, { happy: true });
          standing(g, 'him', cx + 150 * u, base + 70 * u, 0.38 * u, t, { happy: true });
          for (let i = 0; i < 12; i++) { const q = (t * 0.22 + i / 12) % 1; g.save(); g.globalAlpha = (1 - q) * glowing; heart(g, cx + Math.sin(i * 2.4 + t) * 90 * u, base - 150 * u - q * 180 * u, (6 + (i % 3) * 3) * u, i % 2 ? '#ff7f9c' : '#ffc0cf'); g.restore(); }
          return;
        }
        box(g, cx - 180 * u, tray - 34 * u, 360 * u, 68 * u, 18, 'rgba(20,10,28,.45)');
        if (s.step < PARTS.length) {
          box(g, cx - 110 * u, tray - 24 * u, 220 * u, 48 * u, 24 * u, '#fff1de');
          g.fillStyle = '#5a2630'; g.font = `italic 600 ${17 * u}px 'Playfair Display',Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`add the ${PARTS[s.step]}`, cx, tray);
        } else CANDIES.forEach((k, i) => { if (s.kind === k) oval(g, spot(i), tray, 27 * u, 27 * u, 'rgba(255,241,222,.35)'); candy(g, k, spot(i), tray, 1.5 * u, i); });
      },
    };
  }, []);

  return (
    <div className="sc-wrap">
      <div className="sc-frame rl-frame">
        <canvas ref={ref} className="rl-canvas" style={{ touchAction: 'none' }} aria-label="Build our gingerbread house" />
      </div>
      {!hud.done && hud.stuck >= NEEDED && <button type="button" className="fx-btn" onClick={() => { S.current.done = S.current.t; sync(); }}>light it up</button>}
      {hud.done && <button type="button" className="fx-btn" onClick={reset}>build another</button>}
      {hud.done
        ? <EndNotes text={text} fallback="Our little house. One day, a real one." sign={sign || 'me'} />
        : <div className="cn-note" key={hud.step < PARTS.length ? 'build' : 'deco'}><div className="cn-note-text">{hud.step < PARTS.length ? 'Build our house with me.' : 'Pick a candy. Tap the house.'}</div></div>}
    </div>
  );
}
