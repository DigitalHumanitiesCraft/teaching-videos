// Draws a film from its content (<film>/film.js) and the look (look.js). Every frame depends on the time only.
// The scene draws in 1920 x 1080. Places of a recorded tool, which only the check looks at, are CSS pixels of that tool.
import { look } from './look.js';
import { timeline } from './timeline.js';
import { LANG } from './lang.js';

const query = new URLSearchParams(location.search), name = query.get('film'), W = +(query.get('w') || 1280), H = Math.round(W * 9 / 32) * 2, K = W / 1920;
const get = async (url, how) => { const r = await fetch(url); if (r.status === 204) return null; if (!r.ok) throw new Error(`${r.status} ${url}`); return r[how](); };
const { film } = await import(`/${name}/film.js`);
// What a highlighted place in a recorded tool needs: seconds it stays, height on a 1080 screen so that a phone shows it, rest before a click.
const MIN_RING = 1.2, MIN_RING_HEIGHT = 26, SETTLE = 0.25;
const takes = query.get('silent') === '1' ? null : await get(`/out/${name}${LANG && `-${LANG}`}/takes.json`, 'json'), voiced = !!takes;
const time = timeline(await get(`/${name}/speech${LANG && `.${LANG}`}.txt`, 'text'), takes, +(query.get('stretch') || 1), film.lead);
const record = film.recorded === false ? { states: {} } : await get(`/out/${name}/states/states.json`, 'json');
const captions = query.has('captions') ? query.get('captions') === '1' : !voiced; // without a voice the captions are the voice
// The scene fills the picture. Captions get a strip below, or they would cover it.
const win = captions ? [144, 26, 1632, 918] : [0, 0, 1920, 1080];

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a, b, p) => a + (b - a) * p, mixAll = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
const shown = (t, a, b, f = 0.3) => ease(t, a, a + f) * (1 - ease(t, b - f, b));

for (const [family, url, weight] of look.fonts || []) document.fonts.add(await new FontFace(family, `url(${url})`, { weight }).load());
const canvas = document.body.appendChild(document.createElement('canvas')); canvas.width = W; canvas.height = H;
const g = canvas.getContext('2d', { willReadFrequently: false }); g.imageSmoothingQuality = 'high';

const plan = film.build({ L: time.lines, marks: record.states, total: time.total, view: record.view });
const END = plan.end ?? time.total;
const bitmap = async (url) => createImageBitmap(await get(url, 'blob'));
const images = Object.fromEntries(await Promise.all(Object.entries(plan.images || {}).filter(([, url]) => url).map(async ([id, url]) => [id, await bitmap(url)])));
const made = await plan.prepare?.(images, { W, H, look }); // what a scene computes once from its images
// The label of the EU for content made with AI, in its unchanged official form. A film asks for it with `ai`.
const label = film.ai && Object.assign(new Image(), { src: '/studio/eu-ai-label.svg' }); if (label) await label.decode();

/** Value of a series of moves { at, dur, to } at time t. Each move starts where the one before has ended. */
function moved(moves, t, blend = mixAll) {
  let now = moves[0].to;
  for (const m of moves.slice(1)) { if (t <= m.at) break; now = blend(now, m.to, ease(t, m.at, m.at + m.dur)); }
  return now;
}
const camBlend = (a, b, p) => { const w = Math.exp(mix(Math.log(a[2]), Math.log(b[2]), p)), q = Math.abs(b[2] - a[2]) > 1 ? (w - a[2]) / (b[2] - a[2]) : p; return [mix(a[0], b[0], q), mix(a[1], b[1], q), w]; };
const camera = (t) => moved(plan.camera, t, camBlend);
const toScreen = ([x, y], [cx, cy, w]) => { const s = win[2] / w; return [win[0] + win[2] / 2 + (x - cx) * s, win[1] + win[3] / 2 + (y - cy) * s]; };
const boxOnScreen = (b, cam) => { const s = win[2] / cam[2]; return [...toScreen(b, cam), b[2] * s, b[3] * s]; };

const font = (size, family = look.text, weight = 600) => { g.font = `${weight} ${size}px ${family}`; };
const alpha = (a, fn) => { if (a <= 0.003) return; g.save(); g.globalAlpha *= a; fn(); g.restore(); };

function ground() {
  const c = g.createRadialGradient(960, 420, 100, 960, 540, 1250); c.addColorStop(0, look.ground[0]); c.addColorStop(1, look.ground[1]); g.fillStyle = c; g.fillRect(0, 0, 1920, 1080);
}

function wrap(text, width) {
  const rows = ['']; for (const w of text.split(' ')) { const next = rows.at(-1) ? `${rows.at(-1)} ${w}` : w; if (g.measureText(next).width > width) rows.push(w); else rows[rows.length - 1] = next; }
  return rows;
}
const CAPTION = 44, balanced = (text) => { font(CAPTION); const n = wrap(text, 1500).length; let w = 1500; while (w > 300 && wrap(text, w - 20).length === n) w -= 20; return wrap(text, w); };
// A line too long for two rows is shown in parts, cut behind the sentence or comma that divides it most evenly.
const captionParts = (line) => {
  const cut = (from, to) => {
    const words = line.text.split(/\s+/), text = words.slice(from, to).join(' '); if (balanced(text).length <= 2) return [[from, text]];
    const middle = (i) => Math.abs(words.slice(from, i).join(' ').length - text.length / 2), ends = words.map((w, i) => i + 1).filter((i) => i > from && i < to);
    const at = [/[.?!]$/, /,$/, /./].map((mark) => ends.filter((i) => mark.test(words[i - 1]) && middle(i) < text.length * 0.3).sort((a, b) => middle(a) - middle(b))[0]).find(Boolean);
    return at ? [...cut(from, at), ...cut(at, to)] : [[from, text]];
  };
  const parts = cut(0, line.text.split(/\s+/).length), last = line.end + Math.min(line.pause, 0.5);
  return parts.map(([from, text], i) => ({ text, start: (i ? line.times[from] : line.start) - 0.1, end: i < parts.length - 1 ? line.times[parts[i + 1][0]] - 0.1 : last }));
};
let captionLines; const allCaptions = () => (captionLines ??= Object.values(time.lines).flatMap(captionParts));
function caption(t) {
  if (!captions) return;
  const line = allCaptions().find((l) => t >= l.start && t < l.end); if (!line) return;
  alpha(shown(t, line.start, line.end, 0.18), () => {
    const rows = balanced(line.text); font(CAPTION); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = look.ink; rows.forEach((r, i) => g.fillText(r, 960, 1012 + (i - (rows.length - 1) / 2) * 56));
  });
}

window.show = (t) => {
  t = clamp(t, 0, END); g.setTransform(K, 0, 0, K, 0, 0); g.globalAlpha = 1; ground();
  const scene = plan.scenes.find((s) => t >= s.from && t <= s.to);
  if (scene) {
    g.save(); if (captions) { g.beginPath(); g.roundRect(...win, look.radius); g.clip(); g.translate(win[0], win[1]); g.scale(win[2] / 1920, win[3] / 1080); }
    scene.draw(t, { g, images, made, ease, clamp, shown, alpha, look, voiced, music: film.music }); g.restore();
  }
  caption(t);
  if (label) { // always in the lower right corner, with words while title and credits stand
    const h = 96, w = h * label.width / label.height, x = win[0] + win[2] - w - 8, y = win[1] + win[3] - h - 6, says = Math.max(1 - ease(t, film.ai.until - 0.4, film.ai.until), ease(t, plan.credits + 0.7, plan.credits + 1.3));
    alpha(says, () => { font(28, look.text, 500); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = look.ink; g.fillText(voiced ? film.ai.text : film.ai.silent || film.ai.text, x, y + h / 2 + 1); });
    g.drawImage(label, x, y, w, h);
  }
  const edge = ease(t, 0, 0.7) * (1 - ease(t, END - 0.8, END - 0.05)); if (edge < 1) alpha(1 - edge, () => { g.fillStyle = look.ground[1]; g.fillRect(0, 0, 1920, 1080); });
};

/** Mistakes that spoil a tutorial and that a still does not always show. */
window.check = () => {
  const bad = [], say = (t, s) => bad.push(`${t.toFixed(2)} s: ${s}`), inside = ([x, y, w = 0, h = 0]) => x >= win[0] - 1 && y >= win[1] - 1 && x + w <= win[0] + win[2] + 1 && y + h <= win[1] + win[3] + 1;
  const order = (what, list) => list.forEach((m, i) => { if (i && m.at < list[i - 1].at + (list[i - 1].dur || 0) - 0.001) say(m.at, `${what} starts before the last one has ended`); });
  order('camera move', plan.camera || []); if (plan.pointer) order('pointer move', plan.pointer.moves);
  for (const r of plan.rings || []) {
    if (r.to - r.from < MIN_RING) say(r.from, `a highlighted place stays only ${(r.to - r.from).toFixed(1)} s`);
    for (const t of [r.from + 0.5, r.to - 0.4]) { const b = boxOnScreen(r.box, camera(t)); if (!inside(b)) say(t, 'a highlighted place is outside the picture'); if (b[3] < MIN_RING_HEIGHT) say(t, `a highlighted place is only ${b[3].toFixed(0)} pixels high`); }
  }
  for (const c of plan.pointer?.clicks || []) {
    if (!inside(toScreen(moved(plan.pointer.moves, c), camera(c)))) say(c, 'a click is outside the picture');
    if (camera(c - SETTLE).some((v, i) => Math.abs(v - camera(c)[i]) > 0.5)) say(c, 'the camera moves during a click');
    if (!plan.pointer.show.some(([a, b]) => a < c - 0.4 && b > c + 0.3)) say(c, 'a click without a visible pointer');
  }
  if (captions) for (const c of allCaptions()) if (balanced(c.text).length > 2 || c.end - c.start < 1.2) say(c.start, `the caption "${c.text.slice(0, 40)}" is too long or stays too short`);
  for (const [what, list] of [['camera move', plan.camera || []], ['zoom', (plan.zooms || []).map((z) => ({ at: z.from, dur: z.to - z.from }))]]) for (const m of list) if (m.dur > 0 && m.dur < 0.5) say(m.at, `a ${what} takes only ${m.dur.toFixed(2)} s`);
  return bad;
};
window.events = [...(plan.pointer?.clicks || []).map((t) => [t, 'click']), ...(plan.keys || []).flatMap((k) => k.presses.map((t) => [t, 'key'])), ...(plan.typing || []).map((t) => [t, 'type']),
  ...(plan.zooms || []).flatMap((z) => z.steps.map((_, i) => { let t = z.from; while (ease(t, z.from, z.to) * z.steps.length < i) t += 0.01; return [t, 'wheel']; }))].sort((a, b) => a[0] - b[0]);
window.lines = Object.values(time.lines).map(({ id, text, start, end }) => ({ id, text, start, end }));
window.frame = async (t) => { window.show(t); return canvas.toDataURL('image/jpeg', 0.95).slice(23); };
window.END = END; window.voiced = voiced; window.ready = true;
if (!query.has('w')) { const t0 = performance.now(), run = () => { const t = (performance.now() - t0) / 1000 % END; show(t); requestAnimationFrame(run); }; run(); }
