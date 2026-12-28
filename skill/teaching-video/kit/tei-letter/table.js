// The letters of letters.txt on one table, seen from above. The letter of the film keeps its place on the photograph, the others
// lie around it. Places are units of that photograph, like in scene.js.
import { HUES, levels } from '/studio/dhcraft.js';
import { LANG, tr } from '/studio/lang.js';

const rows = (await (await fetch('/tei-letter/letters.txt')).text()).split(/\r?\n/).filter((r) => r && !r.startsWith('#')).map((r) => r.split('|').map((s) => s.trim()));
const OWN = '52', COLS = 8, STEP = [1500, 2010], UNITS = 1568 / 800, CENTER = [762, 1135], HOME = [4, 1];
// Mixed on purpose, so that searching and sorting have something to do.
const ORDER = ['48', '27', '50', '35', '26', '43', '53', '31', '39', '49', '33', '56', '52', '45', '29', '37', '32', '46', '28', '51', '36', '47', '34', '44'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONATE = ['Jän.', 'Feb.', 'März', 'April', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
const day = (d) => { const [y, m, n] = d.split('-').map(Number); return LANG === 'de' ? `${n}. ${MONATE[m - 1]} ${y}` : `${n} ${MONTHS[m - 1].slice(0, m === 9 ? 4 : 3)} ${y}`; };
const letters = ORDER.map((id, i) => { const [, place, date] = rows.find((r) => r[0] === id); return { id, place, date, x: CENTER[0] + ((i % COLS) - HOME[0]) * STEP[0], y: CENTER[1] + (Math.floor(i / COLS) - HOME[1]) * STEP[1] }; });
if (letters.length !== rows.length) throw new Error('letters.txt and the order on the table differ');
const found = letters.filter((q) => q.place === 'Nice').sort((a, b) => a.date.localeCompare(b.date)), VIEW = [CENTER[0] - STEP[0] / 2, CENTER[1] + 90, 12250];

const PLACES = { Nice: tr('Nice', 'Nizza'), Vienna: tr('Vienna', 'Wien') };

export const table = {
  view: VIEW,
  images: Object.fromEntries(letters.map((q) => [`letter${q.id}`, `/tei-letter/images/${q.id}.webp`])),
  prepare: (images) => Object.fromEntries(letters.map(({ id }) => {
    const from = images[`letter${id}`], c = new OffscreenCanvas(from.width, from.height), g = c.getContext('2d'); g.filter = 'brightness(0.99) contrast(1.32) saturate(0.92)'; g.drawImage(from, 0, 0);
    return [id, { draw: levels(c), w: from.width * UNITS, h: from.height * UNITS }];
  })),
  ground(g) { const c = g.createLinearGradient(0, 0, 0, 1080); c.addColorStop(0, '#a8b0ae'); c.addColorStop(1, '#a1a9a7'); g.fillStyle = c; g.fillRect(0, 0, 1920, 1080); },
  /** `own` also draws the letter of the film, `nice` lets the letters from elsewhere step back, `sort` puts the found ones in a row by date. */
  draw(g, { made, cam, look, ease, alpha, own, appear, labels = 0, nice = 0, sort = 0 }) {
    const k = 1920 / cam[2], mix = (a, b, p) => a + (b - a) * p;
    letters.forEach((q, i) => {
      if (!own && q.id === OWN) return;
      const n = found.indexOf(q), here = appear(i), p = n < 0 ? 0 : sort, m = made[q.id], f = mix(1, 1.62, p), x = mix(q.x, VIEW[0] + (n - (found.length - 1) / 2) * 2360, p), y = mix(q.y, VIEW[1] - 180, p) + 260 * (1 - here);
      const w = m.w * f * k, h = m.h * f * k, X = 960 + (x - cam[0]) * k - w / 2, Y = 540 + (y - cam[1]) * k - h / 2;
      alpha(here * (n < 0 ? 1 - 0.8 * nice - 0.2 * sort : 1), () => {
        g.save(); g.shadowColor = look.shadow; g.shadowBlur = 90 * k; g.shadowOffsetY = 26 * k; m.draw(g, w / m.w * UNITS, X, Y, w, h); g.restore();
        if (n >= 0 && nice > 0) alpha(nice, () => { g.strokeStyle = HUES.green.hue; g.lineWidth = 5; g.strokeRect(X - 2, Y - 2, w + 4, h + 4); });
        if (labels > 0) alpha(labels, () => {
          const s = mix(22, 32, p), cx = X + w / 2, ly = Y + h + s * 1.35; g.textAlign = 'center'; g.fillStyle = n < 0 ? look.ink : mixHue(nice); g.font = `600 ${s}px ${look.text}`; g.fillText([PLACES[q.place] ?? q.place, day(q.date)].filter(Boolean).join(', '), cx, ly);
        });
      });
      function mixHue(a) { return a > 0.5 ? '#1f4d14' : look.ink; }
    });
  },
};
