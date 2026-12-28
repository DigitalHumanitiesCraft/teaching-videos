// The look of Digital Humanities Craft for teaching videos: a real source on a table, a sheet of paper beside it, and the
// colours, fonts and mark of brand-assets. It holds what every film of this look shares. Places are given in 1920 x 1080.
import { MUSIC, SITE } from './brand.js';
import { tr } from './lang.js';

export const LEAD_IN = 4.5, CREDITS = 8;
/** Four kinds of marks in the four hues of the logo. `hue` marks a place, `text` is the same hue dark enough to be read. */
export const HUES = {
  orange: { hue: '#e39a3b', text: '#965808' }, green: { hue: '#5c9e4a', text: '#3a7429' },
  purple: { hue: '#8a4fa3', text: '#7d4296' }, blue: { hue: '#4a7ab8', text: '#2f62a0' }, ink: { hue: '#576078', text: '#4a546c' },
};
export { MARK, MAKERS } from './brand.js';
/** What the label in the corner says while title and credits stand. */
export const AI = { text: tr('Voice and animation made with AI', 'Stimme und Animation mit KI erstellt'), silent: tr('Animation made with AI', 'Animation mit KI erstellt'), until: LEAD_IN - 1 };

/** Series and title. The film shows its source behind them. */
export function title(t, { g, ease, alpha, look, images }, { series, text, x = 130, y = 250 }) {
  const gone = 1 - ease(t, LEAD_IN - 1.5, LEAD_IN - 0.8), rise = (a) => 14 * (1 - ease(t, a, a + 1));
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  alpha(ease(t, 0.5, 1.3) * gone, () => { const h = 62, mark = images.mark; if (mark) g.drawImage(mark, x, y - 171 + rise(0.5), (h * mark.width) / mark.height, h); g.font = `600 32px ${look.text}`; g.fillStyle = look.ink; g.fillText(series, mark ? x + 74 : x, y - 129 + rise(0.5)); });
  alpha(ease(t, 0.8, 1.7) * gone, () => { g.font = `600 112px ${look.title}`; g.fillStyle = look.ink; g.fillText(text, x - 6, y + rise(0.8)); });
}

/** The last card: the mark, who made the film, and where to find us. `rows` are [what, ...who]. */
export function credits(t, { g, ease, alpha, look, images, voiced, music }, from, all) {
  const named = music ? [...all.slice(0, -1), MUSIC.row, [...all.at(-1).slice(0, 2), MUSIC.except]] : all;
  const rows = named.filter(([what]) => voiced || what !== tr('Voice', 'Stimme')), left = images.mark ? 760 : 420, step = Math.min(172, 780 / (rows.length - 1));
  alpha(ease(t, from, from + 0.9), () => {
    g.fillStyle = look.plate; g.fillRect(0, 0, 1920, 1080); g.textBaseline = 'alphabetic';
    if (images.mark) alpha(ease(t, from + 0.6, from + 1.8), () => { const h = 400 * (0.965 + 0.035 * ease(t, from + 0.6, from + 2.6)), w = (h * images.mark.width) / images.mark.height; g.drawImage(images.mark, 390 - w / 2, 490 - h / 2, w, h); g.textAlign = 'center'; g.font = `600 32px ${look.title}`; g.fillStyle = look.ink; g.fillText(SITE, 390, 772); });
    g.textAlign = 'left';
    rows.forEach(([what, ...who], i) => alpha(ease(t, from + 0.9 + i * 0.18, from + 1.7 + i * 0.18), () => {
      const y = 525 + (i - (rows.length - 1) / 2) * step - 25; g.font = `600 28px ${look.text}`; g.fillStyle = look.accent; g.fillText(what, left, y);
      g.fillStyle = look.ink; who.forEach((w, k) => { g.font = `${k ? 400 : 600} 36px ${look.text}`; g.fillText(w, left + 140, y + k * 50); });
    }));
  });
}

/** Smaller copies of a large picture. The browser takes the fitting one, so fine print does not flicker while the view moves. */
export function levels(canvas) {
  const all = [canvas]; while (all.at(-1).width > 500) { const last = all.at(-1), c = new OffscreenCanvas(Math.ceil(last.width / 2), Math.ceil(last.height / 2)), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(last, 0, 0, c.width, c.height); all.push(c); }
  const at = (scale) => all[Math.max(0, Math.min(all.length - 1, Math.floor(Math.log2(1 / scale) + 0.35)))];
  /** Draws the picture at `scale` screen pixels for each pixel of the original. `.at(scale)` gives the copy it takes. */
  return Object.assign((g, scale, x, y, w, h) => g.drawImage(at(scale), x, y, w, h), { at });
}

/** Marks a place like a highlighter that is drawn from left to right. */
export function marker(g, [x, y, w, h], hue, p, strength = 0.3) {
  if (p <= 0) return; g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha *= strength; g.fillStyle = hue; g.beginPath(); g.roundRect(x, y, w * p, h, Math.min(h * 0.16, w * p / 2)); g.fill(); g.restore();
}
