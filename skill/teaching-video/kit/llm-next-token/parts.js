// What the scene is built from: sheets of paper, tokens, and the list with its probabilities. Places are given in 1920 x 1080.
// One colour means one thing in the whole film: ink is what a person wrote, purple is what the LLM adds, orange points at a place.
import { HUES } from '/studio/dhcraft.js';
import { tr } from '/studio/lang.js';

export const INK = '#1e2749', QUIET = HUES.ink.text, LLM = HUES.purple, HERE = HUES.orange, ROWS = 5;
export const mix = (a, b, p) => a + (b - a) * p;
export const percent = (p) => p < 0.0005 ? tr('<0.1%', '<0,1 %') : tr(`${(100 * p).toFixed(1)}%`, `${(100 * p).toFixed(1).replace('.', ',')} %`);
export const number = (n) => n.toLocaleString(tr('en-GB', 'de-DE'));
const CONTROL = 0.62; // marks of the chat format are smaller than words

export function sheet(g, look, [x, y, w, h], { fill = look.plate, r = 12, k = 1 } = {}) {
  g.save(); g.shadowColor = look.shadow; g.shadowBlur = 34 * k; g.shadowOffsetY = 12 * k; g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore();
}

const isControl = (s) => s.startsWith('<|');
/** Width of a token. A space at its start belongs to it, as in the tokenizer. */
export const wide = (s, size) => s.length * size * 0.6 * (isControl(s) ? CONTROL : 1);

/** One token at its left edge and the middle of its height. `chip` shows its borders. A line break is drawn as an arrow. */
export function token(g, look, s, x, y, size, { chip = 1, added = 0, weight = added > 0.5 ? 600 : 500 } = {}) {
  const w = wide(s, size), h = size * 1.24;
  if (chip > 0) { g.save(); g.globalAlpha *= chip; g.fillStyle = added > 0.5 ? 'rgba(138,79,163,.2)' : 'rgba(87,96,120,.13)'; g.beginPath(); g.roundRect(x, y - h / 2, w, h, size * 0.16); g.fill(); g.restore(); }
  g.fillStyle = g.strokeStyle = added > 0.5 ? LLM.text : isControl(s) || s.includes('\n') ? '#7b849b' : INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  if (s.includes('\n')) { [...s].forEach((_, i) => { const c = size * 0.6, a = x + i * c + c * 0.16, b = x + (i + 1) * c - c * 0.16; g.lineWidth = size * 0.06; g.beginPath(); g.moveTo(b, y - size * 0.2); g.lineTo(b, y + size * 0.12); g.lineTo(a, y + size * 0.12); g.moveTo(a + c * 0.25, y - size * 0.02); g.lineTo(a, y + size * 0.12); g.lineTo(a + c * 0.25, y + size * 0.26); g.stroke(); }); return; }
  const f = isControl(s) ? size * CONTROL : size; g.font = `${isControl(s) ? 400 : weight} ${f}px ${look.mono}`; g.fillText(s, x, y + f * 0.31);
}

/** Lays tokens in rows. A word stays in one row, and a row also begins where `breaks` says. The rows do not depend on `open`, how far the tokens stand apart. */
export function flow(list, { size, x0, width, gap = 5, breaks = [], open = 1, trim = 0 }) {
  const out = []; let row = 0, x = 0, used = 0;
  for (let i = 0; i < list.length;) {
    let j = i + 1; while (j < list.length && !/^[ \n<]/.test(list[j]) && !list[j - 1].includes('\n')) j++;
    const need = list.slice(i, j).reduce((n, s) => n + wide(s, size) + gap, 0);
    if (i && (breaks.includes(i) || used + need > width)) { row++; x = used = 0; if (trim && list[i].startsWith(' ')) x = -wide(' ', size); }
    for (; i < j; i++) { const w = wide(list[i], size); out.push({ s: list[i], row, x: x0 + x, w }); x += w + gap * open; used += w + gap; }
  }
  return out;
}

export const CARD = [1120, 36, 750, 596];
const LEFT = 1150, BAR = 1410, FULL = 280, RIGHT = 1842, FIRST = 152, PITCH = 68, REST = 494, SIZE = 36, STRIP = [LEFT, 540, 550, 58];
export const rowY = (i) => (i < ROWS ? FIRST + i * PITCH : REST);

/** The list of the LLM with its bars and, below, all bars laid end to end.
 *  d: { rows: [{ from, to, a, b }], rest: [a, b], p } the values between two steps; from: places before the list is sorted, sort: how far it is; the other values run from 0 to 1. */
export function card(g, kit, s) {
  const { look, alpha, ease } = kit, { d, total, names = 1, values = 1, from = d.rows.map((_, i) => i), sort = 1, strip = 1, few = 0, among = ROWS, at = null, pick = -1, picked = 0, frame = 0, near = -1, dx = 0, large = 0, words = [1, 1, 1], point = 0, spot = -1, spotted = 0 } = s;
  const place = (i) => mix(rowY(from[i]), rowY(i), sort);
  g.save(); g.translate(dx, 0); sheet(g, look, CARD);
  // Large Language Model, whose first letters stay as the name of the card.
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const name = (size) => { g.font = `600 ${size}px ${look.title}`; }; name(44); const small = [0, g.measureText('L').width, g.measureText('LL').width];
  ['Large', 'Language', 'Model'].forEach((w, i) => alpha(words[i], () => {
    const size = mix(44, 104, large), x = mix(LEFT + small[i], LEFT + 60, large), y = mix(98, 236 + i * 136, large); name(size); g.fillStyle = large > 0.5 ? LLM.text : INK; g.fillText(w[0], x, y);
    const first = g.measureText(w[0]).width; alpha(ease(large, 0.6, 1), () => { g.fillStyle = INK; g.fillText(w.slice(1), x + first, y); });
  }));
  alpha(1 - large, () => {
    alpha(1 - names, () => { for (let i = 0; i < ROWS; i++) { g.beginPath(); g.roundRect(LEFT, rowY(i) - 22, 210, 44, 7); g.fillStyle = 'rgba(87,96,120,.10)'; g.fill(); } });
    const bar = (y, p, hue) => { g.fillStyle = 'rgba(87,96,120,.10)'; g.beginPath(); g.roundRect(BAR, y - 13, FULL, 26, 5); g.fill(); g.fillStyle = hue; g.beginPath(); g.roundRect(BAR, y - 13, Math.max(3, FULL * p * values), 26, 5); g.fill(); };
    const say = (p, y, hue = INK) => { g.font = `600 36px ${look.text}`; g.fillStyle = hue; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText(percent(p), RIGHT, y + 12); };
    // While the list is sorted, each row covers what it passes, and the most likely one lies on top.
    d.rows.map((r, i) => [r, i]).reverse().forEach(([r, i]) => {
      const y = place(i), p = mix(r.a, r.b, d.p), hot = i === pick ? picked : 0, close = i === near ? 1 : 0;
      if (sort > 0 && sort < 1) { g.fillStyle = look.plate; g.fillRect(LEFT - 8, y - 28, RIGHT - LEFT + 16, 56); }
      alpha(i < among ? 1 : 1 - 0.72 * few, () => {
      alpha(names, () => { if (r.from !== r.to) alpha(1 - ease(d.p, 0, 0.45), () => token(g, look, r.from, LEFT, y, SIZE)); alpha(r.from === r.to ? 1 : ease(d.p, 0.45, 0.9), () => token(g, look, r.to, LEFT, y, SIZE, { added: hot })); });
      alpha(values, () => { bar(y, p, hot > 0.5 ? LLM.hue : '#737d96'); say(d.p > 0.5 ? r.b : r.a, y, hot > 0.5 ? LLM.text : INK); });
      });
      if (i === pick) alpha(frame, () => { g.strokeStyle = LLM.hue; g.lineWidth = 5; g.beginPath(); g.roundRect(LEFT - 14, y - 30, RIGHT - LEFT + 24, 60, 9); g.stroke(); });
      else if (close) { g.strokeStyle = LLM.hue; g.lineWidth = 2.5; g.beginPath(); g.roundRect(LEFT - 14, y - 30, RIGHT - LEFT + 24, 60, 9); g.stroke(); }
      if (i === spot) alpha(spotted, () => { g.strokeStyle = HERE.hue; g.lineWidth = 5; g.beginPath(); g.roundRect(LEFT - 14, y - 30, RIGHT - LEFT + 24, 60, 9); g.stroke(); });
    });
    // All tokens that are not shown share one row, so that the numbers add up to 100 percent.
    const rest = mix(...d.rest, d.p);
    alpha(1 - 0.72 * few, () => {
      const line = (text) => { g.font = `400 30px ${look.text}`; g.fillStyle = QUIET; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(text, LEFT, REST + 10); };
      alpha(names * Math.max(0, 1 - 2 * values), () => line(tr(`${number(total)} tokens`, `${number(total)} Tokens`)));
      alpha(Math.max(0, 2 * values - 1), () => { line(tr(`${number(total - ROWS)} others`, `${number(total - ROWS)} andere`)); bar(REST, rest, '#b3b9c7'); say(d.rest[d.p > 0.5 ? 1 : 0], REST, QUIET); });
    });
    alpha(point, () => { g.strokeStyle = HERE.hue; g.lineWidth = 5; g.beginPath(); g.roundRect(RIGHT - 130, FIRST - 32, 144, REST - FIRST + 60, 12); g.stroke(); });
    if (strip <= 0) return;
    // The bars leave their rows and form one strip. For the draw it holds only the tokens that take part, on their own 100 percent.
    const [X, Y, W, H] = STRIP, all = d.rows.map((r) => mix(r.a, r.b, d.p)), shares = [...all.map((p, i) => (i < among ? p : p * (1 - few))), rest * (1 - few)], sum = shares.reduce((a, b) => a + b, 0), xs = [from, from.map((_, i) => i)].map((order) => { let x = X; const at = []; for (const i of [...order.keys(), ROWS].sort((a, b) => (order[a] ?? ROWS) - (order[b] ?? ROWS))) { at[i] = x; x += (W * shares[i]) / sum; } return at; });
    shares.forEach((p, i) => {
      const go = ease(strip, i * 0.07, 0.5 + i * 0.07), tx = mix(xs[0][i], xs[1][i], sort), tw = (W * p) / sum, y0 = i < ROWS ? place(i) : REST, a = mix(BAR, tx, go), y = mix(y0 - 13, Y, go), w = mix(FULL * p * values, tw, go), h = mix(26, H, go); if (go <= 0 || w < 0.4) return;
      alpha(values, () => { g.fillStyle = i === pick && picked > 0.5 ? LLM.hue : i === ROWS ? '#c9cdd7' : i % 2 ? '#8e97ad' : '#737d96'; g.fillRect(a, y, Math.max(1, w - 2), h); });
      const label = i < ROWS ? (d.p > 0.5 ? d.rows[i].to : d.rows[i].from).trim() : '', lw = label.length * 16.8; if (i < ROWS && lw + 10 < w && !label.includes('\n')) alpha(ease(strip, 0.85, 1) * values, () => { g.font = `600 28px ${look.mono}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillText(label, a + w / 2 - 1, Y + H / 2 + 9); });
    });
    alpha(ease(strip, 0.8, 1) * values, () => { g.font = `600 32px ${look.text}`; g.fillStyle = INK; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillText(tr('100%', '100 %'), RIGHT, Y + H / 2 + 11); });
    if (at !== null) { const m = X + W * at; g.fillStyle = LLM.hue; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(m, Y + H - 6); g.lineTo(m + 21, Y + H + 30); g.lineTo(m - 21, Y + H + 30); g.closePath(); g.fill(); g.stroke(); g.fillRect(m - 4, Y - 8, 8, H + 8); }
  });
  g.restore();
}
/** Where a token stands in the list, the start of its way into the text. */
export const inCard = (row) => [LEFT, rowY(Math.min(row, ROWS))];
