// The letter lies on the table of the archive's photograph, a sheet of paper is pushed under it, and its typed words move onto the
// sheet and become TEI. All places are units of the photograph, 1568 for its whole width. A camera [x, y, width] looks at them.
import { paper } from '/studio/paper.js';
import { LEAD_IN as LEAD, HUES, levels, marker } from '/studio/dhcraft.js';
import { table } from './table.js';
import { tr } from '/studio/lang.js';

const UNIT = 1568, TALL = 2350, CW = 15.53, SIZE = CW / 0.6, LEFT = 300, ASIDE = 1178, PITCH = 54, TOP = 660, X0 = LEFT - ASIDE;
const PAGE = [[137, 323], [1396, 331], [1387, 1946], [127, 1942]], SHEET = [-2600, 292, 4800, 2300];
const KIND = { date: HUES.orange, placeName: HUES.green, persName: HUES.purple, orgName: HUES.blue }, PART = HUES.ink;
// Text as typed, with the height of each line on the photograph.
const ROWS = [
  [474, 'Hotel Westminster                    Nizza, den 4.Januar 1935.'], [626, 'Liebe Frau Meingast!'],
  [705, '     Vor allem erinnere ich daran, dass ich am 10. mit dem Conte'], [756, 'di Savoia nach New York fahre. Drüben ist meine Adresse selbst-'],
  [807, 'verständlich die Viking Press, New York, 18 East, 48th Street.'], [858, 'Da ich aber noch nicht gewiss bin, so lange drüben zu bleiben,'],
  [909, 'bis Post mir nachkommen kann, bringe ich für alle Fälle in Er-'], [961, 'innerung, dass die Telegrammadresse Vikpress New York lautet'],
  [1012, 'und wichtigere Dinge allenfalls per Nachtbrief (nightletter)'], [1063, 'hinübertelegraphiert werden können. Im allgemeinen geben Sie'],
  [1114, 'bei allen Briefen jetzt Auskunft, dass ich zur Zeit in Amerika'], [1165, 'bin und eine Beantwortung vor längerer Frist nicht zu erwarten'], [1216, 'ist.'],
];
// The same letter in TEI: a tag of its own line, or the number of a line of text, each with its depth.
const TEI = [['<opener>', 0], ['<dateline>', 1], [0, 2], ['</dateline>', 1], ['<salute>', 1], [1, 2], ['</salute>', 1], ['</opener>', 0], ['<p>', 0], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1]];
const BLOCKS = [[0, 7], [1, 3], [4, 6]]; // rows of a start tag and its end tag
const MARKS = [
  { row: 0, text: 'Nizza', el: 'placeName' }, { row: 0, text: '4.Januar 1935', el: 'date', attr: 'when', value: '1935-01-04' },
  { row: 1, text: 'Meingast', el: 'persName', attr: 'ref', value: '#SZDPER.1575' }, { row: 2, text: '10.', el: 'date', attr: 'when', value: '1935-01-10' },
  { row: 3, text: 'New York', el: 'placeName' }, { row: 4, text: 'Viking Press', el: 'orgName' }, { row: 4, text: 'New York', el: 'placeName' }, { row: 10, text: 'Amerika', el: 'placeName' },
];
const ON_PAGE = { place: [866, 455, 84, 40], date: [1034, 455, 212, 40], person: [468, 606, 128, 40] };
const SLIP = [1024, 432, 258, 84]; // the date as it is cut out of the photograph
// The parts of the letter on the photograph, with the place of the name of each part.
const PARTS = [
  { at: 'line', name: tr('place and date', 'Ort und Datum'), box: [288, 448, 1012, 54], label: [1300, 436, 'right'] }, { at: 'salutation', name: tr('salutation', 'Anrede'), box: [288, 600, 332, 54], label: [636, 636, 'left'] },
  { at: 'first', name: tr('first paragraph', 'erster Absatz'), box: [288, 680, 1012, 562], label: [1300, 668, 'right'] },
];
const WAYS = [['4. 1. 1935', -205, 102], [tr('4 January 1935', '4. Jänner 1935'), 120, 96], [tr('Jan. 4th, 1935', '4. Jan. 1935'), -110, 152], ['4.I.35', 205, 148]]; // other ways to write the same day

export function letter({ L }) {
  const B = L.brief, Z = L.ziel, meet = L.ziel2.at('works') - 0.2, grow = L.haben.at('text') - 0.5, grown = L.haben.end + L.haben.pause - 0.9;
  const many = L.viele.at('many') - 0.7, back = Z.at('have') - 0.1, leave = L.daten.start - 0.5, words = L.tei.start - 0.3, near = L.date.start - 0.9, tags = L.date.at('use') - 0.2;
  const attr = L.attribut.at('attribute') - 0.7, wide = L.attribut.end + L.attribut.pause - 1.2, search = L.nutzen.start - 0.5, ship = L.frage.start - 0.5;
  const landed = attr + 1.6; // when the normalised date has arrived in its attribute
  const pieces = [['year', tr('year', 'Jahr'), 0, 4], ['month', tr('month', 'Monat'), 5, 7], ['day', tr('day', 'Tag'), 8, 10]].map(([w, name, a, b]) => ({ name, a, b, at: L.normal.at(w) }));
  // What is explained while the rest steps back: rows with a part, or the marks of one element, all of them or those of one row.
  const steps = [
    { from: L.opener.at('opener'), to: L.opener.end + 0.7, rows: [0, 7] }, { from: L.dateline.at('dateline') - 0.2, to: L.dateline.end + 0.5, rows: [1, 3] },
    { from: L.ort.at('placename') - 0.5, to: L.ort.at('and') + 0.1, el: 'placeName', row: 0 }, { from: L.ort.at('and') + 0.1, to: L.ort.end + 0.7, el: 'date', row: 0 },
    { from: L.salute.at('salute') - 0.6, to: L.salute.end + 0.7, rows: [4, 6] }, { from: L.person.start + 0.2, to: L.ref.end + 0.8, el: 'persName' },
    { from: L.absatz.at('element') - 0.2, to: L.absatz.end + 0.6, rows: [8, 17] }, { from: L.org.start + 0.1, to: L.org.end + 0.8, el: 'orgName' }, { from: L.lb.at('lb') - 0.2, to: L.lb.end + 1, lb: true },
    { from: L.fazit.at('parts') - 0.3, to: L.fazit.at('details') - 0.1, parts: true },
    ...[['place', 'placeName', 'date'], ['date', 'date', 'person'], ['person', 'persName', 'organisation'], ['organisation', 'orgName']].map(([w, el, next]) => ({ from: L.fazit.at(w) - 0.1, to: next ? L.fazit.at(next) + 0.1 : search + 0.4, el })),
    { from: L.frage.at('conte') - 0.4, to: 1e9, ship: true },
  ];
  return {
    images: { scan: '/tei-letter/images/letter.jpg', ...table.images },
    /** The photograph, a little clearer for the screen, as paper in space and as a flat page. */
    async prepare(images, { W, H, look }) {
      const { scan } = images;
      const s = 2.1, all = new OffscreenCanvas(UNIT * s, TALL * s), a = all.getContext('2d'); a.imageSmoothingQuality = 'high';
      a.filter = 'brightness(0.99) contrast(1.32) saturate(0.92)'; a.drawImage(scan, 0, 0, all.width, all.height); a.filter = 'none';
      const page = new OffscreenCanvas(all.width, all.height), b = page.getContext('2d'); b.beginPath(); PAGE.forEach(([x, y], i) => b[i ? 'lineTo' : 'moveTo'](x * s, y * s)); b.closePath(); b.clip(); b.drawImage(all, 0, 0);
      // The table goes on to the left with the colours of the edge of the photograph.
      const edge = new OffscreenCanvas(1, 200); edge.getContext('2d').drawImage(all, 0, 0, 60, all.height, 0, 0, 1, 200);
      // The typed ink without its paper: dark where a point is darker than its surroundings.
      const box = [280, 440, 1030, 810], ink = new OffscreenCanvas(box[2] * s, box[3] * s), c = ink.getContext('2d'), soft = new OffscreenCanvas(ink.width, ink.height), d = soft.getContext('2d');
      c.drawImage(all, box[0] * s, box[1] * s, ink.width, ink.height, 0, 0, ink.width, ink.height); d.filter = 'blur(26px)'; d.drawImage(ink, 0, 0);
      const p = c.getImageData(0, 0, ink.width, ink.height), q = d.getImageData(0, 0, ink.width, ink.height).data, sum = (v, i) => v[i] * 0.3 + v[i + 1] * 0.5 + v[i + 2] * 0.2;
      for (let i = 0; i < p.data.length; i += 4) { const dark = sum(q, i) - sum(p.data, i); p.data[i] = 30; p.data[i + 1] = 39; p.data[i + 2] = 73; p.data[i + 3] = 255 * Math.min(1, Math.max(0, (dark - 13) / 46)); }
      c.putImageData(p, 0, 0);
      // Where a line has no letters, folds and stains stay on the letter.
      for (const [y, text] of ROWS) for (const gap of [...text.matchAll(/^ {5}| {6,}/g), { index: text.length, 0: ' '.repeat(70 - text.length) }]) c.clearRect((LEFT + (gap.index + (gap.index ? 0.7 : -2)) * CW - box[0]) * s, (y - 25 - box[1]) * s, (gap[0].length - (gap.index ? 1.2 : -1.6)) * CW * s, 50 * s);
      const fine = scan.width / UNIT, slip = new OffscreenCanvas(SLIP[2] * fine, SLIP[3] * fine), e = slip.getContext('2d'); e.filter = 'brightness(0.99) contrast(1.32) saturate(0.92)'; e.drawImage(scan, SLIP[0] * fine, SLIP[1] * fine, slip.width, slip.height, 0, 0, slip.width, slip.height);
      return { table: table.prepare(images), s, edge, box, ink, slip, all: levels(all), page: levels(page), space: paper(await createImageBitmap(all, { imageOrientation: 'flipY' }), W, H, look.paper) };
    },
    draw(t, { g, made, ease, clamp, shown, alpha, look }) {
      const mix = (a, b, p) => a + (b - a) * p, on = (at, d = 0.4) => ease(t, at, at + d);
      const tag = on(tags, 1.1), attrIn = on(attr, 1), glow = shown(t, L.daten.at('structured') - 0.2, words, 0.8), full = ease(t, wide, wide + 1.5), move = ease(t, near, near + 1.2), close = move * (1 - full), over = ease(t, search, search + 0.9) * (1 - ease(t, ship, ship + 0.9));
      const lines = ROWS.map(([, text], i) => layout(text, i, i === 0 ? tag : full, { date: attrIn, late: full }, move, full)), theDate = lines[0].find((q) => q.mark?.el === 'date');
      const rowOf = (row) => TEI.findIndex(([c]) => c === row), rowY = (r) => TOP + r * PITCH;
      const place = (row) => { const r = rowOf(row), d = r < 0 ? 1 : TEI[r][1]; return { r, x: X0 + mix(0, (2 * d + 5) * CW, move), y: mix(ROWS[row][0], r < 0 ? ROWS[row][0] : rowY(r), move) }; };

      // One camera for the whole film.
      const dateAt = () => { const p = place(0); return [p.x + (theDate.at + theDate.width / 2) * CW, p.y - 62, 860]; };
      const part = (y, w = 1330) => () => [X0 + w / 2 - 65, TOP + y * PITCH, w], all = () => [X0 + 890, TOP + 8.5 * PITCH, 1940];
      const moves = [[LEAD - 1.7, 3.0, () => [1010, 540, 760]], [B.at('to') - 0.5, 1.7, () => [785, 640, 1030]], [many, 2.0, () => table.view], [back, 1.8, () => [975, 500, 780]], [meet, 2.0, () => [195, 838, 2214]],
        [leave, 1.9, () => [X0 + 500, 838, 1660]], [near, 1.6, dateAt], [wide, 1.9, all], [L.dateline.start - 0.6, 1.6, part(5, 1800)], [L.salute.end - 0.4, 1.6, part(6)], [L.absatz.start - 0.8, 1.6, part(11)], [L.fazit.start - 0.6, 1.8, all], [ship, 0.6, part(10.5, 1700)]];
      const start = Math.min(t, LEAD); let cam = [700 + 6 * start, 455, 1150 - 10 * start]; for (const [at, d, to] of moves) { const p = ease(t, at, at + d), b = to(); if (p > 0) cam = [mix(cam[0], b[0], p), mix(cam[1], b[1], p), Math.exp(mix(Math.log(cam[2]), Math.log(b[2]), p))]; }
      const k = 1920 / cam[2], sx = (x) => 960 + (x - cam[0]) * k, sy = (y) => 540 + (y - cam[1]) * k, flat = ease(t, LEAD - 1.6, LEAD + 1.1);

      if (flat < 1) return space(cam, flat);
      const sheet = ease(t, meet + 0.1, meet + 1.9), off = ease(t, leave + 0.1, leave + 1.6) * 2100, far = ease(t, many + 0.2, many + 1.5) * (1 - ease(t, back + 0.2, back + 1.5));
      g.fillStyle = look.ground[0]; g.fillRect(0, 0, 1920, 1080); g.drawImage(made.edge, 0, 0, 1, 200, sx(-3000), sy(0), 3001 * k, TALL * k);
      made.all(g, k / made.s, sx(0), sy(0), UNIT * k, TALL * k);
      const nice = ease(t, Z.at('wrote') - 0.3, Z.at('wrote') + 0.5);
      // Seen from above, the letter is one of many on the same table.
      if (far > 0) { alpha(far, () => table.ground(g, look)); table.draw(g, { made: made.table, cam, look, ease, alpha, own: false, appear: (i) => ease(t, many + 0.4 + i * 0.035, many + 1.1 + i * 0.035) * (1 - ease(t, back + 0.3, back + 1.2)), nice }); }

      // The sheet is pushed under the letter.
      if (sheet > 0) {
        const X = sx(SHEET[0] - 3500 * (1 - sheet)), Y = sy(SHEET[1]), w = SHEET[2] * k, h = SHEET[3] * k;
        g.save(); g.shadowColor = look.shadow; g.shadowBlur = 34 * k; g.shadowOffsetY = 12 * k; g.fillStyle = look.plate; g.fillRect(X, Y, w, h); g.restore();
        const light = g.createLinearGradient(0, 0, 1920, 1080); light.addColorStop(0, 'rgba(255,255,255,.5)'); light.addColorStop(0.45, 'rgba(255,255,255,0)'); light.addColorStop(1, 'rgba(133,160,200,.13)'); g.fillStyle = light; g.fillRect(X, Y, w, h);
      }
      const page = (dx) => { made.page(g, k / made.s, sx(dx), sy(0), UNIT * k, TALL * k); };
      if ((sheet > 0 || far > 0) && sx(PAGE[0][0] + off) < 1990) { g.save(); g.shadowColor = look.shadow; g.shadowBlur = 40 * k * Math.max(sheet, far); g.shadowOffsetX = -6 * k; g.shadowOffsetY = 12 * k; page(off); g.restore(); }
      alpha(far * nice, () => { g.strokeStyle = KIND.placeName.hue; g.lineWidth = 5; g.beginPath(); PAGE.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](sx(x), sy(y))); g.closePath(); g.stroke(); });
      const spot = (b, kind, at, to) => alpha(1 - ease(t, to, to + 0.6), () => marker(g, [sx(b[0]), sy(b[1]), b[2] * k, b[3] * k], KIND[kind].hue, on(at, 0.7), 0.42));
      for (const [key, kind, word, lead] of [['date', 'date', '4th', 0], ['place', 'placeName', 'nice', 0.15], ['person', 'persName', 'meingast', 0.35]]) spot(ON_PAGE[key], kind, B.at(word) - lead, many);
      for (const [key, kind] of [['place', 'placeName'], ['date', 'date']]) {
        const at = Z.at(key) - 0.2, b = ON_PAGE[key]; spot(b, kind, at, meet + 0.4);
        alpha(shown(t, at, meet + 0.4), () => { g.font = `600 34px ${look.text}`; g.textAlign = 'center'; g.fillStyle = KIND[kind].text; g.fillText(key === 'place' ? tr('place', 'Ort') : tr('date', 'Datum'), sx(b[0] + b[2] / 2), sy(b[1]) - 18); });
      }
      const A = L.angaben, both = (fn) => { fn(0); fn(-ASIDE); };
      for (const [key, kind] of [['place', 'placeName'], ['date', 'date'], ['person', 'persName']]) both((dx) => spot([ON_PAGE[key][0] + dx, ...ON_PAGE[key].slice(1)], kind, A.at(key) - 0.15, leave));
      // How the letter is built, on the photograph and in the text at the same time.
      for (const p of PARTS) alpha(shown(t, L.teile.at(p.at) - 0.2, A.at('capture'), 0.5), () => {
        both((dx) => { g.beginPath(); g.roundRect(sx(p.box[0] + dx), sy(p.box[1]), p.box[2] * k, p.box[3] * k, 8); g.fillStyle = 'rgba(138,79,163,.08)'; g.fill(); g.lineWidth = 3; g.strokeStyle = look.accent; g.stroke(); });
        g.font = `600 27px ${look.text}`; g.fillStyle = look.accent; g.textAlign = p.label[2]; g.fillText(p.name, sx(p.label[0] - ASIDE), sy(p.label[1]));
      });

      // From here on everything is written on the sheet, in its own units.
      if (t < grow) return;
      const quiet = 1 - 0.9 * shown(t, words, near + 0.6, 0.8);
      g.save(); g.translate(sx(0), sy(0)); g.scale(k, k); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      const font = (w) => { g.font = `${w} ${SIZE}px ${look.mono}`; }, BASE = SIZE * 0.31;
      const weights = steps.map((q) => shown(t, q.from - 0.15, q.to, 0.45)), strong = (lit) => steps.reduce((n, q, i) => n + (lit(q) ? weights[i] : 0), 0), dim = (lit) => 1 - 0.62 * steps.reduce((n, q, i) => n + (lit(q) ? 0 : weights[i]), 0);
      const inside = (q, r) => (!!q.rows && r >= q.rows[0] && r <= q.rows[1]) || (!!q.parts && typeof TEI[r]?.[0] === 'string');
      const names = (q, m) => q.el === m.el && (q.row === undefined || q.row === m.row);

      // Which part encloses which: a quiet line from a start tag to its end tag, and a tinted field while a part is explained.
      for (const [a, b] of BLOCKS) {
        const q = steps.find((s) => s.rows?.[0] === a), lit = q ? strong((s) => s === q) : 0, x = X0 + 2 * TEI[a][1] * CW, y = rowY(a) - 24;
        alpha(lit, () => { g.fillStyle = 'rgba(138,79,163,.085)'; g.beginPath(); g.roundRect(x - 20, y - 6, 1780, rowY(b) - rowY(a) + 60, 14); g.fill(); });
        alpha(full * 0.4 * dim((s) => inside(s, a)), () => { g.fillStyle = PART.hue; g.fillRect(x + 6, rowY(a) + 17, 2, rowY(b) - rowY(a) - 36); });
      }
      TEI.forEach(([name, depth], r) => {
        const x = X0 + 2 * depth * CW, y = rowY(r) + BASE, a = ease(t, wide + 0.6 + r * 0.05, wide + 1.2 + r * 0.05);
        if (typeof name === 'string') alpha(a * dim((q) => inside(q, r)), () => { font(600); g.fillStyle = strong((q) => q.parts || (q.rows && (r === q.rows[0] || r === q.rows[1] || (r === 8 && q.rows[0] === 8)))) > 0.5 ? look.accent : PART.text; g.fillText(name, x, y); });
        else { const lit = strong((q) => q.lb); alpha(a * (0.55 + 0.45 * lit) * dim((q) => inside(q, r) || q.lb), () => { marker(g, [x - 4, y - BASE - 19, 5 * CW + 8, 38], look.accent, lit, 0.2); font(lit > 0.5 ? 600 : 400); g.fillStyle = lit > 0.5 ? look.accent : PART.text; g.fillText('<lb/>', x, y); }); }
      });

      ROWS.forEach(([from], i) => {
        // The ink of a line leaves the letter and becomes set type where it lands. Both have letters of the same width.
        const a = grow + ((grown - grow - 1.1) * i) / ROWS.length, fly = ease(t, a, a + 1.1), set = ease(fly, 0.95, 1), { x: X, y, r } = place(i); if (t < a) return;
        if (set < 1) alpha(ease(t, a, a + 0.12) * (1 - set) * quiet, () => { const { ink, box, s } = made, y0 = from - 25; g.drawImage(ink, 0, (y0 - box[1]) * s, ink.width, 50 * s, box[0] - ASIDE * fly, y0 - 14 * Math.sin(Math.PI * fly), box[2], 50); });
        if (set > 0) for (const q of lines[i]) {
          const m = q.mark, only = q === theDate, tx = X + (q.at + q.open) * CW, c = m && KIND[m.el];
          alpha(set * quiet * (only ? 1 : 1 - close) * (r < 0 ? 1 - ease(t, near - 0.5, near + 0.1) : 1) * dim((f) => inside(f, r) || (m && names(f, m))), () => {
            const lit = m ? strong((f) => names(f, m)) : 0, b = y + BASE;
            if (m) marker(g, [tx - 3, y - 19, q.text.length * CW + 6, 38], c.hue, Math.max(glow, i === 0 && only ? tag : ease(full, 0.4, 1)), 0.24 + 0.2 * lit);
            font(400); g.fillStyle = look.ink; g.fillText(q.text, X + (q.at + q.open) * CW, b);
            if (m && q.tag > 0.02) alpha(ease(q.tag, 0.45, 1), () => {
              const x = X + q.at * CW; font(lit > 0.5 || only ? 600 : 500); g.fillStyle = c.text; g.fillText(`<${m.el}`, x, b); g.fillText('>', tx - CW, b); g.fillText(`</${m.el}>`, tx + q.text.length * CW, b);
              if (q.attr > 0) alpha(ease(q.attr, 0.5, 1), () => { const ax = x + (m.el.length + 2) * CW; font(500); g.fillStyle = c.text; g.fillText(m.attr, ax, b); font(400); g.fillStyle = look.ink; const v = only && t < landed ? ' '.repeat(m.value.length) : m.value; g.fillText(`="${v}"`, ax + m.attr.length * CW, b); });
            });
          });
        }
      });

      // The date cut out of the letter lies above the date in TEI, and below it stands what is said about it.
      const p0 = place(0), mid = p0.x + (theDate.at + theDate.width / 2) * CW, E = L.element, M = L.maschine, N = L.normal, T = L.attribut;
      const say = (text, x, y, hue = KIND.date.text, size = 17) => { g.font = `600 ${size}px ${look.text}`; g.textAlign = 'center'; g.fillStyle = hue; g.fillText(text, x, y); };
      const brace = (a, b, y, p, hue = KIND.date.hue) => { g.fillStyle = hue; g.fillRect(a, y, (b - a) * p, 3); };
      alpha(ease(close, 0.5, 0.9), () => {
        const w = 400, h = (w * SLIP[3]) / SLIP[2], fall = 1 - ease(t, near + 0.7, near + 1.7), same = shown(t, L.wortlaut.at('stays') - 0.2, L.wortlaut.end + 0.4);
        g.save(); g.translate(mid, p0.y - 142 - 60 * fall); g.rotate(-0.014 - 0.05 * fall); g.shadowColor = look.shadow; g.shadowBlur = 20 * k; g.shadowOffsetY = 7 * k; g.drawImage(made.slip, -w / 2, -h / 2, w, h); g.restore();
        const x0 = p0.x + theDate.at * CW, open = (theDate.mark.el.length + 2) * CW, x1 = x0 + theDate.width * CW, y = p0.y;
        for (const [a, b, name, at] of [[x0, x0 + open, tr('start tag', 'Start-Tag'), E.at('start')], [x1 - open - CW, x1, tr('end tag', 'End-Tag'), E.at('end')]]) alpha(shown(t, at - 0.15, L.wortlaut.at('stays'), 0.4), () => { brace(a, b, y + 27, on(at - 0.15, 0.5)); say(name, (a + b) / 2, y + 52); });
        for (const x of [x0, x0 + open - CW, x1 - open - CW, x1 - CW]) alpha(shown(t, E.at('angle') - 0.15, E.end + 0.5), () => { g.strokeStyle = look.accent; g.lineWidth = 2; g.beginPath(); g.roundRect(x - 1, y - 20, CW + 2, 40, 5); g.stroke(); });
        alpha(same, () => { const a = x0 + open, b = x1 - open - CW; brace(a, b, y + 27, on(L.wortlaut.at('stays') - 0.2, 0.6)); say(tr('as written in the letter', 'wie im Brief geschrieben'), (a + b) / 2, y + 52); });

        // Many ways to write a day become one, and that one goes into the attribute.
        const one = on(N.at('standard') - 0.5, 0.8), fly = ease(t, attr + 0.5, landed), from = [mid - 5 * CW * 1.7, y + 122], to = [x0 + open + 6 * CW, y + BASE];
        WAYS.forEach(([text, dx, dy], i) => alpha(ease(t, M.at('many') - 0.2 + i * 0.3, M.at('many') + 0.3 + i * 0.3) * (1 - ease(one, 0.3, 0.9)), () => { g.font = `400 26px ${look.mono}`; g.textAlign = 'center'; g.fillStyle = look.ink; g.fillText(text, mid + mix(dx, 0, one), y + mix(dy, 122, one)); }));
        if (t < landed) alpha(ease(one, 0.5, 1), () => {
          const f = mix(1.7, 1, fly), x = mix(from[0], to[0], fly), yy = mix(from[1], to[1], fly) - 26 * Math.sin(Math.PI * fly) * 0; font(500); g.font = `500 ${SIZE * f}px ${look.mono}`; g.textAlign = 'left'; g.fillStyle = look.ink; g.fillText(theDate.mark.value, x, yy);
          for (const q of pieces) alpha(on(q.at - 0.1) * (1 - ease(fly, 0, 0.3)), () => { const a = x + q.a * CW * f + 2, b = x + q.b * CW * f - 2; brace(a, b, yy + 13, on(q.at - 0.1, 0.5)); say(q.name, (a + b) / 2, yy + 38); });
        });
        alpha(ease(t, landed - 0.1, landed + 0.4), () => { const a = x0 + (theDate.mark.el.length + 2) * CW, b = a + 17 * CW; brace(a, b, y + 27, on(landed - 0.1, 0.5)); say(tr('attribute', 'Attribut'), (a + b) / 2, y + 52); });
        alpha(on(T.at('called') - 0.1), () => { const a = x0 + (theDate.mark.el.length + 2) * CW; g.strokeStyle = look.accent; g.lineWidth = 2; g.beginPath(); g.roundRect(a - 3, y - 20, 4 * CW + 6, 40, 5); g.stroke(); });
      });

      // The attribute of the person leads to her entry in the register.
      const R = L.ref;
      alpha(shown(t, R.at('points') - 0.2, R.end + 0.7, 0.5), () => {
        const { x, y } = place(1), m = lines[1].find((q) => q.mark?.el === 'persName'), a = x + (m.at + 14) * CW, bx = X0 + 560, by = rowY(8) - 10, p = on(R.at('points') - 0.2, 0.8);
        g.strokeStyle = KIND.persName.hue; g.lineWidth = 3; g.beginPath(); g.roundRect(a - 4, y - 21, 14 * CW, 42, 6); g.stroke();
        g.beginPath(); g.moveTo(a + 6 * CW, y + 21); g.lineTo(a + 6 * CW, y + 21 + (by - y - 21) * p); g.stroke();
        alpha(on(R.at('entry') - 0.3), () => {
          g.save(); g.shadowColor = look.shadow; g.shadowBlur = 26 * k; g.shadowOffsetY = 9 * k; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(bx - 190, by, 470, 168, 10); g.fill(); g.restore();
          g.textAlign = 'left'; g.font = `600 19px ${look.text}`; g.fillStyle = KIND.persName.text; g.fillText(tr('Register of persons', 'Personenregister'), bx - 162, by + 40);
          g.font = `600 34px ${look.title}`; g.fillStyle = look.ink; g.fillText('Anna Meingast', bx - 162, by + 90); g.font = `400 22px ${look.mono}`; g.fillStyle = PART.text; g.fillText('SZDPER.1575', bx - 162, by + 134);
        });
      });

      // The name of the ship runs over two lines. How to mark it stays open.
      const F = L.frage, Q = L.frage2;
      alpha(shown(t, F.at('conte') - 0.4, 1e9, 0.5), () => {
        [[2, 'Conte'], [3, 'di Savoia']].forEach(([row, name]) => {
          const q = lines[row].find((p) => p.text.includes(name)), { x, y } = place(row), a = x + (q.at + q.open + q.text.indexOf(name)) * CW;
          g.font = `600 ${SIZE}px ${look.mono}`; g.textAlign = 'left'; g.fillStyle = look.ink; g.fillText(name, a, y + BASE);
          g.strokeStyle = look.accent; g.lineWidth = 3; g.setLineDash([10, 7]); g.beginPath(); g.roundRect(a - 8, y - 23, name.length * CW + 16, 46, 7); g.stroke(); g.setLineDash([]);
          if (row === 3) alpha(on(Q.at('how') - 0.1, 0.6), () => { g.save(); g.shadowColor = look.shadow; g.shadowBlur = 26 * k; g.shadowOffsetY = 9 * k; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(a - 8, y + 42, 190, 98, 10); g.fill(); g.restore(); g.font = `600 58px ${look.mono}`; g.textAlign = 'center'; g.fillStyle = look.accent; g.fillText('<?>', a + 87, y + 110); });
        });
      });
      g.restore();

      // What TEI and XML are, in large words over the text.
      const D = L.tei, X = L.xml, big = (text, y, size, hue = look.ink, family = look.title, weight = 600) => { g.font = `${weight} ${size}px ${family}`; g.fillStyle = hue; g.textAlign = 'center'; g.fillText(text, 960, y); };
      alpha(shown(t, D.at('text') - 0.3, X.at('xml') - 0.2, 0.5), () => {
        const full = ['Text', 'Encoding', 'Initiative'], short = on(D.at('tei') - 0.3, 0.7); g.font = `600 108px ${look.title}`; g.textAlign = 'left'; const gap = 34, w = full.map((s) => g.measureText(s).width); let x = 960 - (w[0] + w[1] + w[2] + 2 * gap) / 2;
        full.forEach((s, i) => { alpha(on(D.at(s) - 0.25), () => { const first = g.measureText(s[0]).width; alpha(1 - 0.55 * short, () => { g.fillStyle = look.ink; g.fillText(s.slice(1), x + first, 560); }); g.fillStyle = short > 0.5 ? look.accent : look.ink; g.fillText(s[0], x, 560); }); x += w[i] + gap; });
      });
      alpha(shown(t, X.at('xml') - 0.2, near + 0.5, 0.5), () => {
        const p = on(X.at('tags') - 0.3, 0.8); big('XML', 440, 108); alpha(on(X.at('markup') - 0.2), () => big(tr('a markup language', 'eine Markup-Sprache'), 510, 40, PART.text, look.text));
        alpha(on(X.at('put') - 0.4), () => { g.font = `600 76px ${look.mono}`; const c = g.measureText('m').width, words = tr('words', 'Wörter'), n = words.length; g.textAlign = 'left'; g.fillStyle = look.ink; g.fillText(words, 960 - (n * c) / 2, 680); alpha(p, () => { g.fillStyle = look.accent; g.fillText('<tag>', 960 - (n * c) / 2 - 5 * c - 40 * (1 - p), 680); g.fillText('</tag>', 960 + (n * c) / 2 + 40 * (1 - p), 680); }); });
      });

      // With places and dates in every letter, the letters can be searched and sorted.
      if (over > 0) alpha(over, () => {
        const S = L.nutzen; table.ground(g, look);
        table.draw(g, { made: made.table, cam: table.view, look, ease, alpha, own: true, appear: () => 1, labels: ease(t, S.at('every') - 0.3, S.at('every') + 0.5), nice: ease(t, S.at('nice') - 0.4, S.at('nice') + 0.4), sort: ease(t, S.at('sort') - 0.3, S.at('sort') + 1.1) });
      });

      /** The opening: the photograph as paper in space, seen at an angle under a light from the side. */
      function space([x, y, w], flat) {
        const tilt = 0.44 * (1 - flat), z = (w * 9) / 16 / UNIT / 2 / Math.tan((17 * Math.PI) / 180), px = x / UNIT - 0.5, py = (TALL / 2 - y) / UNIT;
        const night = g.createLinearGradient(0, 0, 0, 1080); night.addColorStop(0, '#a3aba9'); night.addColorStop(1, '#a9b0ae'); g.fillStyle = night; g.fillRect(0, 0, 1920, 1080);
        const shot = made.space.draw({ eye: [px - 0.06 * z * (1 - flat), py - z * Math.sin(tilt), z * Math.cos(tilt)], look: [px, py, 0], flat: Math.max(flat, 0.42), light: [mix(-0.5, 0.02, clamp(t / LEAD)), 0.5, 0.26] });
        g.drawImage(shot, 0, 0, 1920, 1080);
        const blur = 1 - ease(flat, 0, 0.7); if (blur <= 0) return;
        made.lens ??= new OffscreenCanvas(960, 540); const l = made.lens.getContext('2d'); l.globalCompositeOperation = 'copy'; l.filter = `blur(${7 * blur}px)`; l.drawImage(shot, 0, 0, 960, 540); l.filter = 'none';
        const m = l.createLinearGradient(0, 0, 0, 540); m.addColorStop(0.12, '#000'); m.addColorStop(0.46, 'rgba(0,0,0,0)'); m.addColorStop(0.72, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000'); l.globalCompositeOperation = 'destination-in'; l.fillStyle = m; l.fillRect(0, 0, 960, 540); g.drawImage(made.lens, 0, 0, 1920, 1080);
      }
    },
  };
}

/** Cuts a line at its marks and makes room for the tags. Widths are in characters. */
function layout(text, row, tagDate, room, move, full) {
  const parts = [], gap = text.match(/ {5,}/); let from = 0, at = 0;
  const push = (s, mark) => {
    const first = mark?.el === 'date' && row === 0, tag = row === 0 && !first ? full : tagDate, attr = !mark?.attr ? 0 : first ? room.date : room.late;
    const open = mark ? tag * (mark.el.length + 2) + (attr && attr * (mark.attr.length + mark.value.length + 4)) : 0, width = open + s.length + (mark ? tag * (mark.el.length + 3) : 0);
    parts.push({ text: s, mark, tag, attr, open, at, width }); at += width;
  };
  for (const { m, i } of MARKS.filter((m) => m.row === row).map((m) => ({ m, i: text.indexOf(m.text) })).sort((a, b) => a.i - b.i)) {
    const before = text.slice(from, i);
    // The wide space of the typewriter closes when the text becomes XML.
    if (gap && from === 0) { push(before.slice(0, gap.index)); at += gap[0].length * (1 - move) + (gap.index ? 2 : 0) * move; push(before.slice(gap.index + gap[0].length)); } else push(before);
    push(m.text, m); from = i + m.text.length;
  }
  push(text.slice(from));
  return parts;
}
