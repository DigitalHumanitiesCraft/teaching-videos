// Draws a film from three independent parts: its type (types.js), its style (styles.js) and its content (<film>/film.js).
// Every frame depends on the time only. Places are given in CSS pixels of the recorded tool, screens in 1920 x 1080.
import { types } from './types.js';
import { styles } from './styles.js';
import { timeline } from './timeline.js';
import { paper } from './paper.js';
import { LANG } from './lang.js';

const query = new URLSearchParams(location.search), name = query.get('film'), W = +(query.get('w') || 1280), H = Math.round(W * 9 / 32) * 2, K = W / 1920;
const get = async (url, how) => { const r = await fetch(url); if (r.status === 204) return null; if (!r.ok) throw new Error(`${r.status} ${url}`); return r[how](); };
const { film } = await import(`/${name}/film.js`);
const type = types[film.type], look = styles[query.get('style') || film.style];
if (!type || !look) throw new Error('unknown type or style');
const takes = query.get('silent') === '1' ? null : await get(`/out/${name}${LANG && `-${LANG}`}/takes.json`, 'json'), voiced = !!takes;
const time = timeline(await get(`/${name}/speech${LANG && `.${LANG}`}.txt`, 'text'), takes, type, +(query.get('stretch') || 1), film.lead);
const record = film.recorded === false ? { states: {} } : await get(`/out/${name}/states/states.json`, 'json');
const captions = query.has('captions') ? query.get('captions') === '1' : !voiced; // without a voice the captions are the voice
// A style with `full` has no window: its scenes fill the picture and count in 1920 x 1080. Captions get a strip below, or they would cover it.
const win = look.full && !captions ? [0, 0, 1920, 1080] : captions ? [144, 26, 1632, 918] : [80, 45, 1760, 990];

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
// A long film has more stills than fit into memory, so only those around the current time are kept.
const states = {}, KEEP = 14, recent = [];
const needed = (t) => { if (!plan.states) return []; const i = plan.states.findLastIndex(([at]) => at <= t), z = (plan.zooms || []).find((z) => t >= z.from - 0.2 && t < z.to + 0.2); return [...new Set([plan.states[Math.max(0, i - 1)][1], plan.states[Math.max(0, i)][1], ...(plan.compares || []).filter((c) => t >= c.from && t <= c.to).map((c) => c.state), ...(z ? z.steps : [])])]; };
async function load(t) {
  const ids = needed(t);
  await Promise.all(ids.map(async (id) => { states[id] ??= await bitmap(`/out/${name}/states/${id}.png`); }));
  for (const id of ids) { const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.push(id); }
  while (recent.length > Math.max(KEEP, ids.length)) { const id = recent.shift(); states[id].close(); delete states[id]; }
}
await load(0);
const images = Object.fromEntries(await Promise.all(Object.entries(plan.images || {}).filter(([, url]) => url).map(async ([id, url]) => [id, await bitmap(url)])));
const made = await plan.prepare?.(images, { W, H, look }); // what a scene computes once from its images
for (const [, id] of plan.states || []) if (!record.states[id]) throw new Error(`state ${id} was not recorded`);
// The label of the EU for content made with AI, in its unchanged official form. A film asks for it with `ai`.
const label = film.ai && Object.assign(new Image(), { src: '/studio/eu-ai-label.svg' }); if (label) await label.decode();
const scan = plan.paper && await bitmap(plan.paper.image), sheet = scan && paper(await createImageBitmap(scan, { imageOrientation: 'flipY' }), W, H, look.paper);

/** Value of a series of moves { at, dur, to } at time t. Each move starts where the one before has ended. */
function moved(moves, t, blend = mixAll) {
  let now = moves[0].to;
  for (const m of moves.slice(1)) { if (t <= m.at) break; now = blend(now, m.to, ease(t, m.at, m.at + m.dur)); }
  return now;
}
const camBlend = (a, b, p) => { const w = Math.exp(mix(Math.log(a[2]), Math.log(b[2]), p)), q = Math.abs(b[2] - a[2]) > 1 ? (w - a[2]) / (b[2] - a[2]) : p; return [mix(a[0], b[0], q), mix(a[1], b[1], q), w]; };
const camera = (t) => { const [x, y, w] = moved(plan.camera, t, camBlend), h = w * 9 / 16; return [clamp(x, w / 2, record.view.width - w / 2), clamp(y, h / 2, record.view.height - h / 2), w]; };
const toScreen = ([x, y], [cx, cy, w]) => { const s = win[2] / w; return [win[0] + win[2] / 2 + (x - cx) * s, win[1] + win[3] / 2 + (y - cy) * s]; };
const boxOnScreen = (b, cam) => { const s = win[2] / cam[2]; return [...toScreen(b, cam), b[2] * s, b[3] * s]; };
const stateAt = (t) => plan.states.findLast(([at]) => at <= t)?.[1] ?? plan.states[0][1];

const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const font = (size, family = look.text, weight = 600) => { g.font = `${weight} ${size}px ${family}`; };
const alpha = (a, fn) => { if (a <= 0.003) return; g.save(); g.globalAlpha *= a; fn(); g.restore(); };
const shadow = (blur, y = blur / 3) => { g.shadowColor = look.shadow; g.shadowBlur = blur * K; g.shadowOffsetY = y * K; };
const noShadow = () => { g.shadowColor = 'transparent'; };

function ground() {
  const c = g.createRadialGradient(960, 420, 100, 960, 540, 1250); c.addColorStop(0, look.ground[0]); c.addColorStop(1, look.ground[1]); g.fillStyle = c; g.fillRect(0, 0, 1920, 1080);
}

function tool(t) {
  const cam = camera(t), s = win[2] / cam[2], [x0, y0] = toScreen([0, 0], cam), { width: vw, height: vh } = record.view, zoom = (plan.zooms || []).find((z) => t >= z.from && t < z.to);
  g.save(); shadow(60, 22); g.fillStyle = look.plate; round(...win, look.radius); g.fill(); noShadow(); g.clip();
  g.translate(x0, y0); g.scale(s, s);
  if (!zoom) {
    const i = Math.max(0, plan.states.findLastIndex(([at]) => at <= t)), [at, id, fade = 0] = plan.states[i], p = fade ? ease(t, at, at + fade) : 1;
    if (p < 1 && i) g.drawImage(states[plan.states[i - 1][1]], 0, 0, vw, vh);
    alpha(p, () => g.drawImage(states[id], 0, 0, vw, vh));
  }
  else { // between two turns of the wheel the recorded picture itself is enlarged, up to the size of the next recording
    const u = ease(t, zoom.from, zoom.to) * zoom.steps.length, i = Math.min(zoom.steps.length - 1, Math.floor(u)), base = states[i ? zoom.steps[i - 1] : stateAt(zoom.from - 0.001)], f = zoom.factor ** (u - i), [ax, ay] = zoom.around;
    g.drawImage(base, 0, 0, vw, vh);
    g.save(); g.beginPath(); g.rect(...zoom.region); g.clip(); g.translate(ax, ay); g.scale(f, f); g.translate(-ax, -ay); g.drawImage(base, 0, 0, vw, vh); g.restore();
    if (i && zoom.fixed) { const [a, b, c, d] = zoom.fixed, q = record.scale; g.drawImage(base, a * q, b * q, c * q, d * q, a, b, c, d); }
  }
  g.restore();
  g.save(); round(...win, look.radius); g.clip();
  for (const r of plan.rings || []) alpha(shown(t, r.from, r.to), () => ring(boxOnScreen(r.box, cam), ease(t, r.from, r.from + 0.45), r.spot ?? 0.3));
  for (const c of plan.compares || []) alpha(shown(t, c.from, c.to, 0.4), () => compare(c, t));
  pointer(t, cam); g.restore();
  for (const k of plan.keys || []) keycap(k, t);
}

function ring([x, y, w, h], p, spot) {
  const grow = 10 + 16 * (1 - p), r = 14; x -= grow; y -= grow; w += 2 * grow; h += 2 * grow;
  g.save(); g.fillStyle = look.dim; g.globalAlpha *= spot; g.beginPath(); g.rect(...win); g.roundRect(x, y, w, h, r); g.fill('evenodd'); g.restore();
  g.strokeStyle = look.accent; g.lineWidth = 6; round(x, y, w, h, r); g.stroke();
}

function compare(c, t) { // the same word from the text, enlarged beside its original, so that both stand in one picture
  const p = ease(t, c.from, c.from + 0.5), [bx, by, bw, bh] = c.box, q = record.scale, h = 120, w = h * bw / bh, x = c.at[0], y = c.at[1] + 30 * (1 - p), img = states[c.state];
  shadow(40); g.fillStyle = look.plate; round(x, y, w + 60, h + 108, look.radius); g.fill(); noShadow();
  font(32); g.fillStyle = look.accent; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(c.label, x + 30, y + 52);
  g.save(); round(x + 30, y + 76, w, h, 8); g.clip(); g.drawImage(img, bx * q, by * q, bw * q, bh * q, x + 30, y + 76, w, h); g.restore();
}

function pointer(t, cam) {
  if (!plan.pointer) return;
  const a = Math.max(0, ...plan.pointer.show.map(([p, q]) => shown(t, p, q, 0.25)));
  if (!a) return;
  const [x, y] = toScreen(moved(plan.pointer.moves, t), cam), click = (plan.pointer.clicks || []).find((c) => t > c - 0.12 && t < c + 0.55), press = click === undefined ? 0 : t < click ? ease(t, click - 0.12, click) : 1 - ease(t, click, click + 0.18);
  alpha(a, () => {
    if (click !== undefined && t >= click) { const p = (t - click) / 0.55; g.strokeStyle = look.accent; g.lineWidth = 7 * (1 - p) + 1; g.globalAlpha *= 1 - p; g.beginPath(); g.arc(x, y, 14 + 56 * ease(p, 0, 1), 0, 7); g.stroke(); g.globalAlpha = a; }
    g.translate(x, y); g.scale(1.75 - 0.25 * press, 1.75 - 0.25 * press); shadow(12, 4);
    g.beginPath(); for (const [i, p] of [[0, 0], [0, 27], [6.5, 21], [11, 31], [16, 29], [11.5, 19], [20, 19]].entries()) g[i ? 'lineTo' : 'moveTo'](...p); g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); noShadow(); g.fillStyle = '#111'; g.fill();
    const wheel = (plan.zooms || []).find((z) => t > z.from - 0.5 && t < z.to + 0.3);
    if (wheel) { // a mouse with a turning wheel, because the wheel leaves no trace on the screen
      const p = shown(t, wheel.from - 0.5, wheel.to + 0.3), turn = ease(t, wheel.from, wheel.to) * wheel.steps.length; g.globalAlpha *= p; shadow(16, 5); g.fillStyle = look.accent; round(-52, -34, 34, 52, 17); g.fill(); noShadow();
      g.fillStyle = look.onAccent; round(-39, -25, 8, 18, 4); g.fill(); g.fillStyle = look.accent; g.fillRect(-39, -25 + 14 * (1 - (turn % 1)), 8, 3);
    }
  });
}

function keycap(k, t) {
  const first = k.presses[0], last = k.presses.at(-1), a = shown(t, first - (k.lead ?? 0.7), last + (k.hold ?? 0.9), 0.25);
  alpha(a, () => {
    const near = k.presses.find((p) => t > p - 0.1 && t < p + 0.2), d = near === undefined ? 0 : t < near ? ease(t, near - 0.1, near) : 1 - ease(t, near, near + 0.2);
    font(64); const w = Math.max(130, g.measureText(k.label).width + 76), h = 116, x = win[0] + win[2] - w - 48, y = win[1] + win[3] - h - 56;
    shadow(36, 12); g.fillStyle = look.onAccent === '#ffffff' ? '#9c3108' : '#a86c17'; round(x, y + 12, w, h, 20); g.fill(); noShadow();
    g.fillStyle = look.accent; round(x, y + 11 * d, w, h, 20); g.fill(); g.fillStyle = look.onAccent; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k.label, x + w / 2, y + h / 2 + 11 * d + 2);
    if (k.presses.length > 1) { const n = k.presses.filter((p) => p <= t).length; if (n) { font(40); g.fillStyle = look.ink; shadow(20, 2); g.textAlign = 'right'; g.fillStyle = look.plate; round(x - 104, y + 26, 84, 64, 32); g.fill(); noShadow(); g.fillStyle = look.accent; g.textAlign = 'center'; g.fillText(`${n}×`, x - 62, y + 60); } }
  });
}

/** One word that turns into another by rolling only the letters that differ. */
function roll(r, t) {
  alpha(shown(t, r.from, r.to, 0.4), () => {
    const p = ease(t, r.turn, r.turn + 0.9), size = 150, y = r.y; font(size, look.title, look.titleWeight);
    const wide = (s) => g.measureText(s).width, mid = mix(wide(r.old), wide(r.new), p), total = wide(r.head) + mid + wide(r.tail), pw = total + 150, x = 960 - total / 2;
    shadow(60, 18); g.fillStyle = look.plate; g.save(); g.globalAlpha *= 0.96; round(960 - pw / 2, y - 205, pw, 270, look.radius); g.fill(); g.restore(); noShadow();
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = look.ink; g.fillText(r.head, x, y); g.fillText(r.tail, x + wide(r.head) + mid, y);
    g.save(); g.beginPath(); g.rect(x + wide(r.head) - 6, y - size * 0.82, mid + 12, size * 1.08); g.clip(); g.fillStyle = look.accent;
    for (const [i, c] of [...r.old].entries()) { const q = ease(p, i * 0.12, i * 0.12 + 0.6); g.fillText(c, x + wide(r.head) + wide(r.old.slice(0, i)), y - q * size * 1.15); }
    for (const [i, c] of [...r.new].entries()) { const q = ease(p, i * 0.12, i * 0.12 + 0.6); g.fillText(c, x + wide(r.head) + wide(r.new.slice(0, i)), y + (1 - q) * size * 1.15); }
    g.restore(); font(38); g.textAlign = 'center'; g.fillStyle = look.quiet;
    for (const [label, a] of [[r.before, 1 - ease(p, 0, 0.5)], [r.after, ease(p, 0.5, 1)]]) alpha(a, () => g.fillText(label, 960, y - 145));
  });
}

function title(c, t) {
  // The sheet closes before the words come and opens after they have gone, so they never stand on the text below.
  alpha(shown(t, c.from, c.to, 0.35), () => { g.fillStyle = look.plate; round(...win, look.radius); g.fill(); });
  alpha(shown(t, c.from + 0.35, c.to - 0.35, 0.3), () => {
    const y = win[1] + win[3] / 2, p = ease(t, c.from, c.from + 0.8); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    font(40); g.fillStyle = look.accent; g.fillText(c.small, 960, y - 74); font(112, look.title, look.titleWeight); g.fillStyle = look.ink; g.fillText(c.text, 960, y + 46 + 16 * (1 - p));
    g.fillStyle = look.accent; g.fillRect(960 - 110 * p, y + 96, 220 * p, 5);
  });
}

function recap(c, t) {
  alpha(shown(t, c.from, c.to ?? END + 9, 0.5), () => {
    g.save(); g.fillStyle = look.dim; g.fillRect(0, 0, 1920, 1080); g.restore();
    const top = 540 - (c.steps.length * 150) / 2 + 40; font(64, look.title, look.titleWeight); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = look.ink; g.fillText(c.text, 400, top - 110);
    for (const [i, [key, text]] of c.steps.entries()) alpha(ease(t, c.from + 0.4 + i * 0.55, c.from + 0.9 + i * 0.55), () => {
      const y = top + 50 + i * 150; g.fillStyle = look.accent; round(400, y - 46, 250, 92, 18); g.fill(); font(44); g.fillStyle = look.onAccent; g.textAlign = 'center'; g.fillText(key, 525, y + 2); g.textAlign = 'left'; font(52, look.text, 500); g.fillStyle = look.ink; g.fillText(text, 700, y + 2);
    });
    if (c.credit) { font(30, look.text, 400); g.fillStyle = look.quiet; g.fillText(c.credit, 400, 1010); }
  });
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
    const rows = balanced(line.text), onPaper = plan.paper && t < plan.paper.enter + plan.paper.travel, y = onPaper ? 1000 : 1012; font(CAPTION); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (onPaper) { const w = Math.max(...rows.map((r) => g.measureText(r).width)) + 72, h = rows.length * 56 + 28; g.save(); g.globalAlpha *= 0.86; g.fillStyle = look.plate; round(960 - w / 2, y - h / 2, w, h, look.radius); g.fill(); g.restore(); }
    g.fillStyle = look.ink; rows.forEach((r, i) => g.fillText(r, 960, y + (i - (rows.length - 1) / 2) * 56));
  });
}

window.show = (t) => {
  t = clamp(t, 0, END); g.setTransform(K, 0, 0, K, 0, 0); g.globalAlpha = 1; ground();
  const p = plan.paper, scene = (plan.scenes || []).find((s) => t >= s.from && t <= s.to);
  if (scene && look.full) { g.save(); if (captions) { g.beginPath(); g.roundRect(...win, look.radius); g.clip(); g.translate(win[0], win[1]); g.scale(win[2] / 1920, win[3] / 1080); } scene.draw(t, { g, images, made, ease, clamp, shown, alpha, look, voiced, music: film.music }); g.restore(); }
  else if (scene) { // a drawn scene fills the window, in units of 1632 x 918
    g.save(); shadow(60, 22); g.fillStyle = look.plate; round(...win, look.radius); g.fill(); noShadow(); g.clip(); g.translate(win[0], win[1]); g.scale(win[2] / 1632, win[2] / 1632);
    scene.draw(t, { g, images, made, ease, clamp, shown, alpha, look, voiced, music: film.music }); g.restore();
  } else if (!p || t >= p.enter) {
    alpha(p ? ease(t, p.enter, p.enter + 1) : 1, () => tool(t));
    if (p && t < p.enter + p.travel) { // the sheet flies to the place where the tool shows the same scan
      const q = ease(t, p.enter, p.enter + p.travel), cam = camera(t), from = sheet.rect(...p.leave), r = mixAll(from, boxOnScreen(p.place, cam), q), clip = mixAll([0, 0, 1920, 1080], boxOnScreen(p.region, cam), q);
      if (q < 1) { g.save(); g.globalAlpha = ease(t, p.enter, p.enter + 1); g.fillStyle = p.empty; g.fillRect(...boxOnScreen(p.region, cam)); g.restore(); } // the place stays empty until the sheet arrives
      g.save(); g.beginPath(); g.rect(...clip); g.clip(); shadow(50 * (1 - q)); g.drawImage(scan, ...r); g.restore();
    }
    for (const c of plan.titles || []) title(c, t); for (const c of plan.recaps || []) recap(c, t);
  } else {
    const v = moved(p.eye, t), l = moved(p.look, t);
    g.drawImage(sheet.draw({ eye: v, look: l, light: moved(p.light, t), flat: p.flat ? ease(t, ...p.flat) : 0, shade: p.focus ? 0.62 * shown(t, p.focus.from, p.focus.to, 0.6) : 0, focus: p.focus?.box }), 0, 0, 1920, 1080);
    if (look.vignette) alpha(look.vignette * (1 - ease(t, ...p.flat)), () => { const c = g.createRadialGradient(960, 540, 500, 960, 540, 1150); c.addColorStop(0, 'rgba(0,0,0,0)'); c.addColorStop(1, '#000'); g.fillStyle = c; g.fillRect(0, 0, 1920, 1080); });
    for (const r of p.rolls || []) roll(r, t);
  }
  if (!(plan.recaps || []).some((c) => t >= c.from)) caption(t);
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
  plan.states?.forEach(([at], i) => i && at <= plan.states[i - 1][0] && say(at, 'states are not in order'));
  for (const r of plan.rings || []) {
    if (r.to - r.from < type.minRing) say(r.from, `a highlighted place stays only ${(r.to - r.from).toFixed(1)} s`);
    for (const t of [r.from + 0.5, r.to - 0.4]) { const b = boxOnScreen(r.box, camera(t)); if (!inside(b)) say(t, 'a highlighted place is outside the picture'); if (b[3] < type.minRingHeight) say(t, `a highlighted place is only ${b[3].toFixed(0)} pixels high`); }
  }
  for (const c of plan.pointer?.clicks || []) {
    if (!inside(toScreen(moved(plan.pointer.moves, c), camera(c)))) say(c, 'a click is outside the picture');
    if (camera(c - type.settle).some((v, i) => Math.abs(v - camera(c)[i]) > 0.5)) say(c, 'the camera moves during a click');
    if (!plan.pointer.show.some(([a, b]) => a < c - 0.4 && b > c + 0.3)) say(c, 'a click without a visible pointer');
  }
  if (captions) for (const c of allCaptions()) if (balanced(c.text).length > 2 || c.end - c.start < 1.2) say(c.start, `the caption "${c.text.slice(0, 40)}" is too long or stays too short`);
  for (const [what, list] of [['camera move', plan.camera || []], ['zoom', (plan.zooms || []).map((z) => ({ at: z.from, dur: z.to - z.from }))]]) for (const m of list) if (m.dur > 0 && m.dur < 0.5) say(m.at, `a ${what} takes only ${m.dur.toFixed(2)} s`);
  return bad;
};
window.events = [...(plan.pointer?.clicks || []).map((t) => [t, 'click']), ...(plan.keys || []).flatMap((k) => k.presses.map((t) => [t, 'key'])), ...(plan.typing || []).map((t) => [t, 'type']),
  ...(plan.zooms || []).flatMap((z) => z.steps.map((_, i) => { let t = z.from; while (ease(t, z.from, z.to) * z.steps.length < i) t += 0.01; return [t, 'wheel']; })), ...(plan.paper?.rolls || []).map((r) => [r.turn, 'turn']), ...(plan.titles || []).map((c) => [c.from, 'title'])].sort((a, b) => a[0] - b[0]);
window.lines = Object.values(time.lines).map(({ id, text, start, end }) => ({ id, text, start, end }));
window.frame = async (t) => { await load(t); window.show(t); return canvas.toDataURL('image/jpeg', 0.95).slice(23); };
window.END = END; window.voiced = voiced; window.ready = true;
if (!query.has('w')) { const t0 = performance.now(), run = async () => { const t = (performance.now() - t0) / 1000 % END; await load(t); show(t); requestAnimationFrame(run); }; run(); }
