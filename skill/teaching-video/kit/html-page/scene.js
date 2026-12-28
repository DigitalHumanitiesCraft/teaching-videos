// The letter lies on the table, its first words are typed into a file beside it, and beside the file a browser shows the page.
// Left stands what is written, right what a browser makes of it. Where the words stand in the browser was measured (states.js).
// Places are units of one table: the photograph of the letter, the file and the browser lie on it, and one camera looks at them.
import { paper } from '/studio/paper.js';
import { LEAD_IN as LEAD, HUES, levels, marker } from '/studio/dhcraft.js';
import { tr } from '/studio/lang.js';
import { ROWS, STEPS, LINK, TITLE, PAGE_WIDTH } from './page.js';
import { STATES } from './states.js';

/** The words the scene waits for, as [line, word]. In speech.de.txt the same words stand as marks: „{heading}Überschrift“. */
const CUES = {
  file: ['datei', 'type'], type: ['datei', 'text'], heading: ['dazu', 'heading'], source: ['dazu', 'source'],
  open: ['offen', 'open'], browser: ['offen', 'browser'], lineBreak: ['umbruch', 'line'], space: ['umbruch', 'only'],
  markHeading: ['ziel', 'heading'], markParagraphs: ['ziel', 'paragraphs'], markLink: ['ziel', 'link'],
  h1: ['start', 'h1'], everything: ['alles', 'everything'], endTag: ['ende', 'end'], slash: ['ende', 'slash'], element: ['ende', 'element'],
  p1: ['absatz', 'paragraph'], p2: ['absatz2', 'second'], p3: ['absatz2', 'source'], each: ['absatz2', 'each'],
  a: ['link', 'element'], address: ['fehlt', 'address'], attribute: ['attribut', 'attribute'], href: ['attribut', 'called'], click: ['blau', 'click'],
  doctype: ['rahmen', 'first'], html: ['html', 'html'], lang: ['html', 'lang'], head: ['head', 'head'], charset: ['head', 'describe'], title: ['head', 'title'], tab: ['head', 'appears'], body: ['body', 'body'],
  hasHeading: ['fertig', 'heading'], hasParagraphs: ['fertig', 'paragraphs'], hasLink: ['fertig', 'link'],
  begin: ['frage', 'Drüben'], emptyLine: ['frage', 'empty'], same: ['frage2', 'stays'], instead: ['frage2', 'instead'],
};
/** The words in the picture. */
const NAME = {
  heading: tr('heading', 'Überschrift'), paragraph: tr('paragraph', 'Absatz'), link: tr('link', 'Link'), startTag: tr('start tag', 'Start-Tag'), endTag: tr('end tag', 'End-Tag'),
  element: tr('element', 'Element'), attribute: tr('attribute', 'Attribut'), charset: tr('how the characters are stored', 'wie die Zeichen gespeichert sind'),
};

const F = 0.72, UNIT = 1568, TALL = 2350; // the photograph has 1568 units for its width and lies on the table at this scale
const SIZE = 33, CW = SIZE * 0.6, WIDE = 56, TIGHT = 45, BASE = SIZE * 0.31, MARK = 41, INK = 15.53 * F; // the type of the file, and the width of a letter in the typed letter
const FILE = { x: 1080, y: 150, w: 990, h: 738, bar: 64, pad: 30 }, S = 1.83, WEB = { x: 2090, y: 150, w: PAGE_WIDTH * S, h: 540, bar: 64 }; // S: units for each CSS pixel
const SERIF = '"Times New Roman", "Liberation Serif", Times, serif', BLUE = 'rgb(0, 0, 238)'; // what a browser takes when nobody has chosen
const KIND = { h1: HUES.orange, p1: HUES.green, p2: HUES.green, p3: HUES.green, a: HUES.blue }, FRAME = HUES.ink, kindOf = (step) => KIND[step === 'h1end' ? 'h1' : step === 'href' ? 'a' : step] ?? FRAME;
// The typed lines of the letter that go into the file, with their height on the photograph.
const TYPED = [[626, 'Liebe Frau Meingast!'], [705, '     Vor allem erinnere ich daran, dass ich am 10. mit dem Conte'], [756, 'di Savoia nach New York fahre. Drüben ist meine Adresse selbst-'], [807, 'verständlich die Viking Press, New York, 18 East, 48th Street.']];

const at = (step) => ROWS.findIndex((r) => r.parts.some((p) => p[1] === step)), ROW = Object.fromEntries(['h1', 'p1', 'p2', 'p3', 'a', 'blank', 'html', 'head', 'body', 'title', 'charset'].map((s) => [s, at(s)]));
const LAST = Object.fromEntries(['h1', 'p1', 'p2', 'p3', 'head', 'body', 'html'].map((el) => [el, ROWS.findLastIndex((r) => r.el === el)])), LINKROW = ROW.a + 1;
/** Every word of the text with its line in the file. The same number finds it in each measured state. */
const WORDS = ROWS.flatMap(({ parts }, row) => parts.filter(([, step]) => step === 'plain').flatMap(([text]) => [...text.matchAll(/\S+/g)].map((m) => ({ text: m[0], row, col: m.index }))));
WORDS.forEach(({ text }, i) => { for (const s of STEPS) if (STATES[s].words[i]?.[0] !== text) throw new Error(`states.js does not fit page.js, run measure.mjs (${s}: ${text})`); });
const OWN = WORDS.findIndex((w) => w.row === ROW.p1), SOURCE = WORDS.findIndex((w) => w.row === ROW.p3), LINKED = WORDS.findIndex((w) => w.row === LINKROW), BEGIN = WORDS.findIndex((w) => w.row === ROW.blank + 1);
/** The pieces that move from the letter into the file. What stands together in both moves as one group, and a word divided at the end
 *  of a line comes in two pieces. */
const PIECES = [];
for (const [y, text] of TYPED) for (const m of text.matchAll(/\S+/g)) {
  const last = PIECES.at(-1), goesOn = last?.divided, piece = m[0].replace(/-$/, ''), word = goesOn ? last.word : last ? last.word + 1 : OWN, together = last && last.y === y * F && WORDS[last.word].row === WORDS[word].row;
  PIECES.push({ text: piece, divided: piece !== m[0], word, group: last ? last.group + (together ? 0 : 1) : 0, shift: goesOn ? last.text.length : 0, later: together ? last.later : WORDS[word].col + (goesOn ? last.text.length : 0) > 0, x: (300 + m.index * 15.53) * F, y: y * F });
}
/** When each group starts. One that ends in the middle of a line needs time to pass below what already stands there. */
const DELAY = []; for (const p of PIECES) DELAY[p.group] ??= p.group ? DELAY[p.group - 1] + (PIECES.find((q) => q.group === p.group - 1).later ? 0.5 : 0.3) : 0;
/** Where a line break of the file is a space on the page: the last word of a line. */
const BREAKS = WORDS.flatMap((w, i) => (WORDS[i + 1] && WORDS[i + 1].row !== w.row ? [i] : []));
/** Which words can be followed with the eye when the page changes: the heading, what stays, and lines that move as a whole. */
function follows(step) {
  const old = STATES[STEPS[STEPS.indexOf(step) - 1]].words, now = STATES[step].words, near = (i, ...fields) => fields.every((j) => Math.abs(old[i][j] - now[i][j]) < 1);
  return old.map((w, i) => i < OWN || near(i, 1, 2, 3) || old.every((o, j) => o[2] !== w[2] || near(j, 1, 3)));
}
const HAND = 'M8 13V3.5a2 2 0 0 1 4 0V10a2 2 0 0 1 4 .3a2 2 0 0 1 3.8.6a2 2 0 0 1 3.7 1V18c0 5-2.5 8-7.5 8h-2c-3 0-4.6-1.3-6.2-3.8L3.4 16c-1.2-1.9 1.2-3.7 2.8-2.1Z';

export function page({ L }) {
  /** The moment of a named word. */
  const M = Object.fromEntries(Object.entries(CUES).map(([name, [line, word]]) => [name, L[line].at(word)]));
  // When what is written. The page follows as soon as a step is complete.
  const wrote = { h1: [M.h1 - 0.2, 0.7], h1end: [M.endTag - 0.4, 0.8], p1: [M.p1 + 0.2, 0.7], p2: [M.p2 - 0.6, 0.7], p3: [M.p3 - 0.2, 0.7], a: [M.a - 0.2, 0.7], href: [M.href - 0.9, 1.5],
    doctype: [M.doctype - 0.2, 0.9], html: [M.html - 0.3, 0.9], head: [M.head - 0.3, 0.6], charset: [M.charset + 0.3, 0.8], title: [M.title - 0.5, 1.1], body: [M.body - 0.4, 0.7], blank: [M.emptyLine - 0.3, 0.6] };
  const near = L.datei.start - 0.2, sheet = M.file - 0.5, typed = M.type - 0.4, top = M.heading - 0.6, bottom = M.source - 0.2, both = M.open - 0.6, open = M.browser - 0.4, ends = M.lineBreak - 0.3, spaces = M.space - 0.6, slot = M.address - 0.4;
  const big = M.everything - 0.3, closed = wrote.h1end[0] + wrote.h1end[1], whole = M.element - 0.1, frame = L.rahmen.start - 0.2, tab = Math.max(M.tab - 0.3, wrote.title[0] + wrote.title[1]), all = L.fertig.start - 0.5, back = L.frage.start - 0.4, name = M.begin - 0.3, done_ = L.absatz.start;
  const steps = Object.entries(wrote).map(([step, [from, dur]]) => ({ step, from: step === 'h1' ? big : from + dur, dur: step === 'h1' || step === 'h1end' ? 1.0 : 0.8, moves: follows(step) }));
  // What is explained while the rest of the file steps back.
  const focus = [
    [L.ende.start, done_ - 0.2, ['h1']], [done_ - 0.2, L.absatz2.start - 0.1, ['p1']], [L.absatz2.start - 0.1, M.p3 - 0.2, ['p2']], [M.p3 - 0.2, M.each - 0.2, ['p3']], [M.each - 0.2, L.link.start - 0.1, ['p1', 'p2', 'p3']], [L.link.start - 0.1, frame, ['p3']],
    [wrote.doctype[0], L.html.start, ['doctype']], [L.html.start, L.head.start - 0.1, ['html']], [L.head.start - 0.1, wrote.title[0], ['head', 'charset']], [wrote.title[0], L.body.start - 0.1, ['head', 'title']], [L.body.start - 0.1, all, ['body', 'h1', 'p1', 'p2', 'p3']], [name - 0.2, 1e9, ['p2', 'blank']],
  ];

  return {
    images: { scan: '/tei-letter/images/letter.jpg' },
    async prepare({ scan }, { W, H: high, look }) {
      const s = 2.1, c = new OffscreenCanvas(UNIT * s, TALL * s), a = c.getContext('2d'); a.imageSmoothingQuality = 'high'; a.filter = 'brightness(0.99) contrast(1.32) saturate(0.92)'; a.drawImage(scan, 0, 0, c.width, c.height);
      const edge = new OffscreenCanvas(1, 8), e = edge.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(c, c.width - 60, 0, 60, c.height, 0, 0, 1, 8); // the table goes on to the right with the colours of the edge
      const space = paper(await createImageBitmap(c, { imageOrientation: 'flipY' }), W, high, look.paper);
      const soft = a.createLinearGradient(1415 * s, 0, 1560 * s, 0); soft.addColorStop(0, 'rgba(0,0,0,0)'); soft.addColorStop(1, '#000'); a.filter = 'none'; a.globalCompositeOperation = 'destination-out'; a.fillStyle = soft; a.fillRect(1415 * s, 0, c.width, c.height);
      return { s, edge, photo: levels(c), space };
    },
    draw(t, { g, made, ease, clamp, shown, alpha, look }) {
      const mix = (a, b, p) => a + (b - a) * p, mixAll = (a, b, p) => a.map((v, i) => mix(v, b[i], p)), on = (from, dur = 0.4) => ease(t, from, from + dur);
      const done = (step) => (step === 'plain' ? 1 : clamp((t - wrote[step][0]) / wrote[step][1])), framed = on(frame, 1.2), PITCH = mix(WIDE, TIGHT, framed); // the whole file needs closer lines
      // One camera for the whole film.
      const pair = [2003, 535, 1920], letter = [1056, 600, 2110], moves = [[LEAD - 1.7, 3.0, [785 * F, 640 * F, 1030 * F]], [near, 1.8, letter], [both, 1.8, pair], [frame, 1.4, [2003, 657, 1920]], [all, 1.6, [1480, 834, 2960]], [back, 1.8, [2003, 691, 1960]], [M.same + 0.7, 1.6, [1575, 840, 1013]]];
      const early = Math.min(t, LEAD); let cam = [(700 + 6 * early) * F, 455 * F, (1150 - 10 * early) * F];
      for (const [from, dur, to] of moves) { const p = on(from, dur); if (p > 0) cam = [mix(cam[0], to[0], p), mix(cam[1], to[1], p), Math.exp(mix(Math.log(cam[2]), Math.log(to[2]), p))]; }
      const flat = ease(t, LEAD - 1.6, LEAD + 1.1); if (flat < 1) return opening(cam, flat);
      const k = 1920 / cam[2];
      g.fillStyle = look.ground[0]; g.fillRect(0, 0, 1920, 1080);
      g.save(); g.translate(960 - cam[0] * k, 540 - cam[1] * k); g.scale(k, k); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.drawImage(made.edge, 0, 0, 1, 8, 1400 * F, 0, 3000, TALL * F); made.photo(g, (k * F) / made.s, 0, 0, UNIT * F, TALL * F);

      const label = (text, x, y, hue, { align = 'left', size = 32, weight = 600 } = {}) => { g.font = `${weight} ${size}px ${look.text}`; g.textAlign = align; g.fillStyle = hue; g.fillText(text, x, y); g.textAlign = 'left'; };
      const mono = (text, x, y, hue, weight = 400, size = SIZE) => { g.font = `${weight} ${size}px ${look.mono}`; g.fillStyle = hue; g.fillText(text, x, y); };
      const box = (x, y, w, h, hue, dash = []) => { g.strokeStyle = hue; g.lineWidth = 3.5; g.setLineDash(dash); g.beginPath(); g.roundRect(x, y, w, h, 8); g.stroke(); g.setLineDash([]); };
      const field = (x, y, w, h, hue) => { g.fillStyle = hue; g.beginPath(); g.roundRect(x, y, w, h, 10); g.fill(); };

      // On the letter: when it was written and to whom, and at the end the paragraphs that are on the page now.
      const typedBox = (col, y, chars, hue, p) => marker(g, [(300 + col * 15.53 - 5) * F, (y - 20) * F, (chars * 15.53 + 10) * F, 40 * F], hue, p, 0.42);
      alpha(shown(t, M.hasParagraphs - 0.3, back + 0.4, 0.4), () => { for (const [y, text] of TYPED) { const indent = text.search(/\S/); typedBox(indent, y, text.length - indent, KIND.p1.hue, 1); } });

      const rows = layout(), rowY = (i) => rows[i].y, topOf = (i) => rows[i].y - (rows[i].h * PITCH) / 2, bottomOf = (i) => rows[i].y + (rows[i].h * PITCH) / 2;
      const here = (i) => { const { row, col } = WORDS[i], r = rows[row]; return [r.text + col * CW, r.y + BASE]; };
      const weights = focus.map(([from, to]) => shown(t, from - 0.2, to + 0.2, 0.4)), dim = (el) => 1 - 0.36 * focus.reduce((n, [, , els], i) => n + (els.includes(el) ? 0 : weights[i]), 0);
      if (t > sheet) file();
      if (t > both) web();
      if (t > open) crossing();
      g.restore();

      /** Every line of the file with its place at this moment. A line opens when it is written, and what stands behind it moves on. */
      function layout() {
        let y = FILE.y + FILE.bar + mix(88, 30, framed), joined = 0; const parted = on(slot, 0.8);
        return ROWS.map((row, i) => {
          const first = row.parts[0][1], x = FILE.x + FILE.pad + (row.inside === 'head' ? 2 : row.inside ? 2 * on(wrote.body[0] - 0.2, 0.7) : 0) * CW, plain = row.parts.some(([, s]) => s === 'plain');
          const h = row.opens ? parted : plain ? (row.el === 'h1' ? on(top, 0.7) : 1) : row.el === 'blank' ? 1.5 * on(wrote.blank[0], 0.8) : on(wrote[first][0] - 0.3, 0.6);
          let n = joined * (1 - parted), text = x; joined = 0; const before = {}, sum = (step) => row.parts.reduce((a, p) => a + (p[1] === step ? p[0].length : 0), 0);
          const parts = row.parts.map(([s, step, kind]) => {
            // What one step writes in a line is typed in one go from left to right.
            const count = clamp(done(step) * sum(step) - (before[step] ?? 0), 0, s.length); before[step] = (before[step] ?? 0) + s.length;
            const wide = step === 'plain' ? s.length : step === 'href' ? Math.max(parted * s.length, count) : count, part = { s, step, kind, x: x + n * CW, letters: Math.floor(count + 1e-6), busy: count > 0 && count < s.length }; if (step === 'plain') text = part.x; n += wide; return part;
          });
          if (row.opens) joined = n;
          const line = { ...row, x, y: y + (h * PITCH) / 2, h, parts, text, end: x + n * CW }; y += h * PITCH; if (row.opens) line.y = mix(y + PITCH / 2, line.y, parted); return line;
        });
      }

      /** The paper of a window, which comes in from the right. */
      function sheetOf({ x, y, w }, h, from) {
        g.translate(1500 * (1 - on(from, 1.3)), 0);
        g.save(); g.shadowColor = look.shadow; g.shadowBlur = 40 * k; g.shadowOffsetY = 12 * k; g.fillStyle = look.plate; g.beginPath(); g.roundRect(x, y, w, h, look.radius); g.fill(); g.restore();
      }

      function file() {
        g.save(); sheetOf(FILE, Math.max(FILE.h, bottomOf(rows.length - 1) - FILE.y + 20), sheet);
        g.fillStyle = '#e4e7e4'; g.beginPath(); g.roundRect(FILE.x, FILE.y, FILE.w, FILE.bar, [look.radius, look.radius, 0, 0]); g.fill(); label('letter.html', FILE.x + FILE.pad, FILE.y + 43, look.ink, { size: 32 });
        fields();
        rows.forEach((row, i) => alpha(dim(row.el), () => {
          for (const p of row.parts) if (p.step !== 'plain' && p.letters) tag(p, row.y);
          if (row.parts.some((p) => p.step === 'plain')) words(i);
        }));
        notes(); g.restore();
      }

      /** A tag in the colour of its element. In an attribute the name keeps this colour, and its value is written in ink. */
      function tag({ s, step, kind, x, letters, busy }, y) {
        const hue = kindOf(step).text, seen = s.slice(0, letters), eq = kind === 'attr' ? s.indexOf('=') : s.length;
        mono(seen.slice(0, eq), x, y + BASE, kind === 'text' ? look.ink : hue, kind === 'text' ? 400 : kind ? 500 : 600);
        if (letters > eq) mono(seen.slice(eq), x + eq * CW, y + BASE, look.ink);
        if (busy) { g.fillStyle = look.accent; g.fillRect(x + letters * CW + 1, y - 20, 4, 40); }
      }

      function words(row) {
        const wait = row === ROW.h1 ? top + 0.3 : row === ROW.p3 ? bottom : bottom + 0.3;
        WORDS.forEach((w, i) => {
          if (w.row !== row || (i >= OWN && i < SOURCE)) return;
          const n = Math.floor((t - wait) * 24) - w.col; if (n > 0) mono(w.text.slice(0, n), ...here(i), look.ink); // heading and source are not in the letter, so they are typed
        });
        for (const p of PIECES) {
          const from = typed + DELAY[p.group], q = ease(t, from, from + 1.05); if (WORDS[p.word].row !== row || t < from) continue;
          const below = p.later ? 88 : 44, [x, y] = here(p.word), f = mix(INK / CW, 1, q), py = mix(p.y + BASE * (INK / CW), y + below, ease(t, from, from + 0.7)) - below * ease(t, from + 0.85, from + 1.3); // from below, where the file is still empty
          alpha(ease(t, from, from + 0.2), () => mono(p.text, mix(p.x, x + p.shift * CW, q), py, look.ink, 400, SIZE * f));
        }
      }

      /** The coloured grounds behind the parts of the file. */
      function fields() {
        const x = FILE.x + 18, w = FILE.w - 36, tint = (el, hue, p, strength = 0.18) => alpha(p * strength, () => field(x, topOf(ROW[el]) + 2, w, bottomOf(LAST[el]) - topOf(ROW[el]) - 4, hue)), under = (px, y, wide, hue) => field(px - 5, y - MARK / 2, wide + 10, MARK, hue);
        const until = L.start.start + 0.1, end = back + 0.4;
        const part = (row, kind, title, from) => alpha(shown(t, from, until, 0.4), () => { const wide = ROWS[row].parts.find((p) => p[1] === 'plain')[0].length * CW; marker(g, [rows[row].text - 5, rowY(row) - MARK / 2, wide + 10, MARK], kind.hue, on(from, 0.6), 0.34); if (title) label(title, rows[row].text + wide + 26, rowY(row) + 11, kind.text); });
        part(ROW.h1, KIND.h1, NAME.heading, M.markHeading - 0.3); part(ROW.p1, KIND.p1, NAME.paragraph, M.markParagraphs - 0.3);
        for (let i = ROW.p2; i <= ROW.p3; i++) if (ROWS[i].el !== 'blank') part(i, KIND.p1, i === ROW.p2 || i === ROW.p3 ? NAME.paragraph : '', M.markParagraphs - 0.2 + (i - ROW.p2) * 0.05);
        part(LINKROW, KIND.a, NAME.link, M.markLink - 0.3);
        // The start tag alone takes in everything, the end tag leaves it with one line.
        alpha(shown(t, big, done_, 0.5) * 0.22, () => field(x, topOf(ROW.h1), w, mix(bottomOf(LAST.p3), bottomOf(ROW.h1), on(closed, 1.0)) - topOf(ROW.h1), KIND.h1.hue));
        for (const el of ['p1', 'p2', 'p3']) tint(el, KIND[el].hue, shown(t, wrote[el][0], L.link.start - 0.1, 0.4));
        for (const el of ['p1', 'p2', 'p3']) tint(el, KIND.p1.hue, shown(t, M.hasParagraphs - 0.3, end, 0.4), 0.28);
        tint('h1', KIND.h1.hue, shown(t, M.hasHeading - 0.3, end, 0.4), 0.34);
        alpha(Math.max(shown(t, wrote.a[0], frame, 0.4), shown(t, M.hasLink - 0.3, end, 0.4)) * 0.3, () => { const r = rows[ROW.a], s = rows[LINKROW]; under(s.text, s.y, 20 * CW, KIND.a.hue); if (r.h > 0.99) under(r.x, r.y, r.end - r.x, KIND.a.hue); });
        tint('html', look.accent, shown(t, wrote.html[0], L.head.start - 0.1, 0.5), 0.1); tint('head', look.accent, shown(t, wrote.head[0], L.body.start - 0.1, 0.5), 0.1); tint('body', look.accent, shown(t, wrote.body[0], all + 0.5, 0.5), 0.1);
        tint('p2', KIND.p2.hue, on(M.same - 0.3, 0.5)); // in the question it is still one paragraph
      }

      /** Names and outlines for what is explained in the file. */
      function notes() {
        const h1 = rows[ROW.h1], over = h1.y - 32, hue = KIND.h1.text, close = h1.end - 5 * CW, brace = (x, w, p) => { g.fillStyle = hue; g.fillRect(x, over, w * p, 3.5); }, outline = (x, y, chars, dash) => box(x - 5, y - MARK / 2, chars * CW + 10, MARK, look.accent, dash);
        alpha(shown(t, wrote.h1[0], whole + 0.2, 0.4), () => { brace(h1.x, 4 * CW, on(wrote.h1[0], 0.5)); label(NAME.startTag, h1.x, over - 14, hue); });
        alpha(shown(t, wrote.h1end[0] + 0.3, whole + 0.2, 0.4), () => { brace(close, 5 * CW, on(wrote.h1end[0] + 0.3, 0.5)); label(NAME.endTag, close, over - 14, hue); });
        alpha(shown(t, M.slash - 0.2, whole + 0.2, 0.3), () => box(close + CW - 1, h1.y - MARK / 2, CW + 2, MARK, look.accent));
        alpha(shown(t, whole + 0.1, done_, 0.4), () => { brace(h1.x, h1.end - h1.x, on(whole + 0.1, 0.7)); label(NAME.element, (h1.x + h1.end) / 2, over - 14, hue, { align: 'center' }); });
        // A line break of the file, drawn as the arrow of the enter key.
        for (const i of BREAKS) alpha(shown(t, ends, L.ziel.start + 0.1, 0.4), () => { const [x, y] = here(i); enter(x + WORDS[i].text.length * CW + 14, y - BASE); });
        // The place of the attribute is open at first, then the attribute is written into it. Its name stands above the end of it, beside the short line.
        const link = rows[ROW.a], href = link.x + 3 * CW, long = LINK.length + 7, html = rows[ROW.html], meta = rows[ROW.charset];
        alpha(shown(t, slot + 0.5, wrote.href[0] + 0.2, 0.4), () => outline(href, link.y, long, [10, 7])); alpha(shown(t, wrote.href[0], L.blau.start, 0.4), () => outline(href, link.y, long));
        alpha(shown(t, M.attribute - 0.2, L.blau.start, 0.4), () => label(NAME.attribute, href + long * CW + 5, link.y - 32, look.accent, { align: 'right' }));
        alpha(shown(t, M.lang - 0.2, L.head.start - 0.1, 0.4), () => { outline(html.x + 6 * CW, html.y, 9); label(NAME.attribute, html.end + 28, html.y + 11, look.accent); });
        alpha(shown(t, wrote.charset[0] + 0.7, L.body.start, 0.4), () => label(NAME.charset, meta.end + 22, meta.y + 10, FRAME.text, { size: 29, weight: 400 }));
        // The question: the word that shall begin a paragraph, the empty line before it, and room for what is missing there.
        const [dx, dy] = here(BEGIN), blank = rows[ROW.blank], n = 7; alpha(on(name), () => outline(dx, dy - BASE, 6));
        alpha(shown(t, wrote.blank[0], M.instead - 0.2, 0.2), () => { g.fillStyle = look.accent; g.fillRect(blank.x, blank.y - 24, 4, 48); });
        alpha(on(M.instead - 0.4), () => { field(dx - 5, blank.y - 29, n * CW + 10, 58, '#fff'); box(dx - 5, blank.y - 29, n * CW + 10, 58, look.accent, [10, 7]); g.textAlign = 'center'; mono('?', dx + (n * CW) / 2, blank.y + 15, look.accent, 600, 46); g.textAlign = 'left'; });
      }

      function enter(x, y) { g.save(); g.translate(x, y); g.scale(1.2, 1.2); g.strokeStyle = look.accent; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(20, -11); g.lineTo(20, 4); g.lineTo(2, 4); g.moveTo(9, -3); g.lineTo(2, 4); g.lineTo(9, 11); g.stroke(); g.restore(); }

      /** Word i on the page at this moment, in the units of the table: x, baseline, size, bold, underlined, opacity.
       *  The heading and a line that only moves down can be followed with the eye. Lines that are filled anew go out and come in. */
      function there(i) {
        let now = [...STATES.plain.words[i].slice(1), 1];
        for (const { step, from, dur, moves: whole } of steps) {
          if (t <= from) break; const to = [...STATES[step].words[i].slice(1), 1], p = on(from, dur);
          now = whole[i] || p === 1 ? mixAll(now, to, p) : p < 0.5 ? [...now.slice(0, 5), 1 - ease(p, 0, 0.2)] : [...to.slice(0, 5), ease(p, 0.55, 1)];
        }
        return now.map((v, j) => (j < 3 ? v * S : v) + (j === 0 ? WEB.x : j === 1 ? WEB.y + WEB.bar : 0));
      }
      /** An element on the page, moving with the states in which it exists. */
      function around(el, n = 0) { let now; for (const { step, from, dur } of steps) { const b = STATES[step].boxes[el]?.[n]; if (!b) continue; if (!now) now = b; else if (t > from) now = mixAll(now, b, on(from, dur)); } return [WEB.x + now[0] * S, WEB.y + WEB.bar + now[1] * S, now[2] * S, now[3] * S]; }

      function web() {
        // The window is as high as its page needs. Only the page that is all heading needs more.
        const tall = Math.max(WEB.h, WEB.bar + (STATES.h1.boxes.h1[0][3] + 16) * S), high = mix(WEB.h, tall, on(big, 0.9) * (1 - on(closed + 0.1, 0.9)));
        g.save(); sheetOf(WEB, high, both + 0.2); const { x, y, w, bar } = WEB, titled = on(tab + 0.9, 0.35), tabText = (text) => label(text, x + 44, y + 46, look.ink, { size: 31, weight: 400 });
        g.beginPath(); g.roundRect(x, y, w, high, look.radius); g.clip();
        g.fillStyle = '#cdd4d2'; g.fillRect(x, y, w, bar); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 14, y + 10, 560, bar, 12); g.fill(); g.fillRect(x, y + bar, w, high - bar);
        alpha(1 - on(tab + 0.3, 0.3), () => tabText('letter.html')); alpha(titled, () => tabText(TITLE));
        g.strokeStyle = look.quiet; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 536, y + 27); g.lineTo(x + 552, y + 43); g.moveTo(x + 552, y + 27); g.lineTo(x + 536, y + 43); g.moveTo(x + 598, y + 35); g.lineTo(x + 620, y + 35); g.moveTo(x + 609, y + 24); g.lineTo(x + 609, y + 46); g.stroke();
        grounds();
        if (t > open) WORDS.forEach((_, i) => { if (t > open + 1.2 + (WORDS[i].row - ROW.h1) * 0.15) word(i); });
        alpha(shown(t, tab + 1.2, L.body.start + 0.3, 0.4), () => box(x + 26, y + 12, 480, 46, look.accent));
        alpha(shown(t, name, 1e9), () => { const [wx, wy, size] = there(BEGIN); g.font = `400 ${size}px ${SERIF}`; box(wx - 5, wy - size * 0.86, g.measureText(WORDS[BEGIN].text).width + 10, size * 1.16, look.accent); });
        alpha(shown(t, wrote.body[0] + 0.5, all + 0.5, 0.5), () => { g.strokeStyle = look.accent; g.lineWidth = 4; g.strokeRect(x + 3, y + bar + 3, w - 6, high - bar - 6); });
        hover(high); g.restore();
      }

      function word(i) {
        const [x, y, size, bold, line, a] = there(i), text = WORDS[i].text, wide = (weight) => { g.font = `${weight} ${size}px ${SERIF}`; return g.measureText(text).width; }, width = bold > 0 && bold < 1 ? mix(wide(400), wide(700), bold) : 0;
        const write = (weight, hue, p) => alpha(p * a, () => { const own = wide(weight); g.fillStyle = hue; g.translate(x, y); if (width) g.scale(width / own, 1); g.fillText(text, 0, 0); });
        if (i >= LINKED && line > 0) alpha(line, () => { // the browser leaves the line out around a letter that reaches below it, here the g
          g.font = `400 ${size}px ${SERIF}`; g.fillStyle = BLUE; const wide = (n) => x + g.measureText(text.slice(0, n)).width, cut = text.indexOf('g'), end = WORDS[i + 1] ? there(i + 1)[0] : wide(text.length);
          for (const [a, b] of cut < 0 ? [[x, end]] : [[x, wide(cut) - 1], [wide(cut + 1) + 1, end]]) g.fillRect(a, y + 1.5 * S, b - a, S);
        });
        if (bold < 1) { write(400, '#000', (1 - bold) * (1 - line)); write(400, BLUE, line); } if (bold > 0) write(700, '#000', bold);
      }

      /** The same colours as in the file, behind the elements of the page. */
      function grounds() {
        const show = (el, n, hue, p, strength = 0.18) => { if (p > 0) { const [x, y, w, h] = around(el, n); alpha(p * strength, () => field(x - 7, y - 3, w + 14, h + 6, hue)); } }, until = back + 0.4;
        show('h1', 0, KIND.h1.hue, shown(t, big + 0.3, done_, 0.5), 0.22); show('h1', 0, KIND.h1.hue, shown(t, M.hasHeading - 0.3, until, 0.4), 0.3);
        ['p1', 'p2', 'p3'].forEach((el, n) => { show('p', n, KIND[el].hue, shown(t, wrote[el][0] + 0.9, L.link.start - 0.1, 0.5)); show('p', n, KIND[el].hue, shown(t, M.hasParagraphs - 0.3, until, 0.4), 0.24); });
        show('a', 0, KIND.a.hue, shown(t, wrote.a[0] + 0.7, frame, 0.4), 0.26); show('a', 0, KIND.a.hue, shown(t, M.hasLink - 0.3, until, 0.4), 0.34); show('p', 1, KIND.p2.hue, on(M.same - 0.3, 0.5));
        // Before there are elements, the same parts are only words in a row.
        for (const [from, a, b, kind] of [[M.markHeading, 0, OWN, KIND.h1], [M.markParagraphs, OWN, WORDS.length, KIND.p1], [M.markLink, LINKED, WORDS.length, KIND.a]]) alpha(shown(t, from - 0.3, L.start.start + 0.1, 0.4) * 0.3, () => {
          const lines = new Map(); for (let i = a; i < b; i++) { const [x, y, size] = there(i); g.font = `400 ${size}px ${SERIF}`; const end = x + g.measureText(WORDS[i].text).width, l = lines.get(y); lines.set(y, l ? [l[0], end] : [x, end]); }
          for (const [y, [x, end]] of lines) field(x - 2, y - 25, end - x + 4, 32, kind.hue);
        });
      }

      function hover(high) {
        const from = L.blau.start - 0.3, a = shown(t, from, frame + 0.2, 0.4); if (!a) return;
        const [lx, ly, lw, lh] = around('a'), p = on(from, 1.4), x = mix(WEB.x + 700, lx + lw * 0.8, p), y = mix(WEB.y + 500, ly + lh * 0.8, p), press = shown(t, M.click - 0.1, M.click + 0.35, 0.15);
        alpha(shown(t, from + 1.2, frame + 0.2, 0.3), () => { g.font = `400 30px ${look.text}`; const w = g.measureText(LINK).width + 40; g.fillStyle = '#e4e7e4'; g.beginPath(); g.roundRect(WEB.x, WEB.y + high - 50, w, 50, [0, 10, 0, 0]); g.fill(); label(LINK, WEB.x + 18, WEB.y + high - 15, look.ink, { size: 30, weight: 400 }); });
        if (t > M.click) { const q = clamp((t - M.click) / 0.7); alpha(1 - q, () => { g.strokeStyle = look.accent; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 14 + 52 * ease(q, 0, 1), 0, 7); g.stroke(); }); }
        alpha(a, () => { const f = 2.5 - 0.25 * press; g.translate(x - 10 * f, y - 2 * f); g.scale(f, f); const hand = new Path2D(HAND); g.lineWidth = 2.6; g.lineJoin = 'round'; g.strokeStyle = '#111'; g.stroke(hand); g.fillStyle = '#fff'; g.fill(hand); });
      }

      /** What moves from the file into the browser: the words when the file is opened, the line breaks, and the title. */
      function crossing() {
        const outside = (fn) => { g.save(); g.beginPath(); g.rect(FILE.x + FILE.w, 0, 2000, 1600); g.clip(); fn(); g.restore(); }; // words come out from under the edge of the file, so that they never stand on its text
        outside(() => WORDS.forEach((w, i) => {
          const from = open + (w.row - ROW.h1) * 0.15, q = ease(t, from, from + 0.85), up = ease(t, from + 0.5, from + 1.2); if (q <= 0 || t > from + 1.2) return;
          const [ax, ay] = here(i), [bx, by, size] = there(i), x = mix(ax, bx, q), y = mix(WEB.y + WEB.bar + ((ay - FILE.y - FILE.bar) * (WEB.h - WEB.bar)) / (FILE.h - FILE.bar), by, up), s = mix(SIZE, size, q);
          alpha(ease(q, 0, 0.1) * (1 - ease(q, 0.35, 0.65)), () => mono(w.text, x, y, look.ink, 400, s)); alpha(ease(q, 0.35, 0.65), () => { g.font = `400 ${s}px ${SERIF}`; g.fillStyle = '#000'; g.fillText(w.text, x, y); });
        }));
        alpha(shown(t, spaces, L.ziel.start + 0.1, 0.3), () => BREAKS.forEach((i, n) => {
          const q = ease(t, spaces + n * 0.05, spaces + 1.1 + n * 0.05), [ax, ay] = here(i), [bx, by, size] = there(i); g.font = `400 ${size}px ${SERIF}`;
          const gap = g.measureText(' ').width, x = mix(ax + WORDS[i].text.length * CW + 14, bx + g.measureText(WORDS[i].text).width, q), y = mix(ay - BASE, by - 9, q) - 20 * Math.sin(Math.PI * q);
          alpha(1 - ease(q, 0.6, 0.95), () => enter(x, y)); alpha(ease(q, 0.6, 0.95) * 0.6, () => { g.fillStyle = look.accent; g.fillRect(x, y - 15, gap, 31); });
        }));
        const q = ease(t, tab, tab + 1.2), r = rows[ROW.title]; if (q > 0 && t < tab + 1.3) outside(() => {
          const s = mix(SIZE, 31, q), x = mix(r.parts[1].x, WEB.x + 44, q), y = mix(r.y + BASE, WEB.y + 46, ease(t, tab, tab + 0.75));
          alpha(ease(q, 0, 0.1) * (1 - ease(q, 0.5, 0.8)), () => mono(TITLE, x, y, look.accent, 400, s)); alpha(ease(q, 0.5, 0.8) * (1 - ease(q, 0.97, 1)), () => label(TITLE, x, y, look.accent, { size: s, weight: 400 }));
        });
      }

      /** The opening: the photograph as paper in space, seen at an angle under a light from the side. */
      function opening([cx, cy, cw], level) {
        const x = cx / F, y = cy / F, z = ((cw / F) * 9) / 16 / UNIT / 2 / Math.tan((17 * Math.PI) / 180), px = x / UNIT - 0.5, py = (TALL / 2 - y) / UNIT, tilt = 0.44 * (1 - level);
        const far = g.createLinearGradient(0, 0, 0, 1080); far.addColorStop(0, '#a3aba9'); far.addColorStop(1, '#a9b0ae'); g.fillStyle = far; g.fillRect(0, 0, 1920, 1080);
        g.drawImage(made.space.draw({ eye: [px - 0.06 * z * (1 - level), py - z * Math.sin(tilt), z * Math.cos(tilt)], look: [px, py, 0], flat: Math.max(level, 0.42), light: [mix(-0.5, 0.02, clamp(t / LEAD)), 0.5, 0.26] }), 0, 0, 1920, 1080);
      }
    },
  };
}
