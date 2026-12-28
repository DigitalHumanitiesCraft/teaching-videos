// A message is typed in a window, a strip of paper below holds its text in tokens, and a card on the right holds the list of
// the LLM. All tokens, numbers and draws come from run.json, measured by measure.py for the message of each language.
import { LEAD_IN as LEAD } from '/studio/dhcraft.js';
import { tr } from '/studio/lang.js';
import { INK, QUIET, LLM, HERE, ROWS, mix, percent, number, sheet, wide, token, flow, card, inCard } from './parts.js';

const all = await (await fetch('/llm-next-token/run.json')).json(), run = all[tr('en', 'de')], pieces = (list) => list.map((q) => q.piece);

// The message: its first part, the words before the gap, and a sentence that may be put between them.
const base = pieces(run.tokens.message), CUT = base.indexOf('.') + 1, [HEAD, LAST] = [base.slice(0, CUT), base.slice(CUT)], N = base.length;
const inserted = (key) => { const list = pieces(run.tokens[key]), n = list.length - LAST.length; if (list.slice(0, CUT).join() !== HEAD.join() || list.slice(n).join() !== LAST.join()) throw new Error(`run.json: "${key}" cuts the message in another way`); return list.slice(CUT, n); };
const RULED = inserted('ruled out'), NAMED = inserted('named');
const [one, two] = run.runs, said = (r) => r.steps.map((s) => s.drawn.text), FRIDAY = run['named run'].steps[0].drawn.text;
const part = tr([' lunch', 'time'], [' Bes', 'prechung']), DAY = tr(' Monday', ' Montag'), ROOM = tr('', ' Raum');

// The strip of paper with the text in tokens. The sentence that is put in gets a row of its own, and the last words move down.
const PANEL = [50, 706, 1820, 268], S = 40, X0 = 88, WIDTH = 1772, Y0 = 752, PITCH = 59, BRANCH = 290, TAB = 880, Y = (row) => Y0 + row * PITCH;
const laid = (list, more = {}) => flow(list, { size: S, x0: X0, width: WIDTH, ...more });
const strip = { head: laid(HEAD), ruled: laid(RULED), named: laid(NAMED), last: laid([...LAST, ...said(one)]) }, tight = { head: laid(HEAD, { open: 0 }), last: laid([...LAST, ...said(one)], { open: 0 }) };
const branches = [one, two].map((r) => flow(said(r), { size: S, x0: BRANCH, width: 1850 - BRANCH }));

// The window with the message. The places inside belong to a window of 1050 x 596, which is shown large or beside the list.
const WIN = [1050, 596], BIG = [214, 117, 1.42], SIDE = [40, 36, 1], T = 40, CH = T * 0.6, LX = 58, LY = 152, LP = 62, LW = 940;
const written = (list, first) => flow(list, { size: T, x0: LX - (first ? 0 : CH), width: LW, gap: 0, trim: first ? 1 : 0 }), lines = (list) => list.at(-1).row + 1;
const note = { head: written(HEAD, 1), ruled: written(RULED), named: written(NAMED), last: written([...LAST, ...said(one)]), friday: written([...LAST, FRIDAY]) }, UNDER = lines(note.head);

// The chat version closes an empty place for thoughts before it answers. These marks say nothing here and are left out of the picture.
const mark = Object.fromEntries(run.chat.tokens.map((q) => [q.id, q.piece])), asked = pieces(run.chat.tokens), think = asked.indexOf('<think>'), before = asked.slice(0, think), start = before.lastIndexOf('<|im_start|>');
const answer = run.chat.run.steps.map((s) => s.drawn.text || mark[s.drawn.id]), chatLine = laid([...before, ...answer], { breaks: [start, before.length] });
const ASK = [before.indexOf('\n') + 1, before.indexOf('<|im_end|>')];

// The values of the list after a step: the first ROWS tokens and all others together. With another sentence in the message the same tokens stay, and only their values change.
const values = (top) => ({ rows: top.slice(0, ROWS).map((q) => [q.text || mark[q.id] || '   ', q.p]), rest: 1 - top.slice(0, ROWS).reduce((n, q) => n + q.p, 0) });
const now = values(one.steps[0].top), changed = (key) => { const p = run.after[key]['same tokens'].slice(0, ROWS); return { rows: now.rows.map(([s], i) => [s, p[i]]), rest: 1 - p.reduce((a, b) => a + b, 0) }; };
/** The row in which each token of the list stands once its values have changed. */
const rank = (key) => { const p = changed(key).rows.map(([, q]) => q); return p.map((q) => p.filter((x) => x > q).length); };
const alphabet = now.rows.map(([s]) => s).sort((a, b) => a.localeCompare(b, 'de')), unsorted = now.rows.map(([s]) => alphabet.indexOf(s)), rowOf = (s) => now.rows.findIndex(([q]) => q === s);
const TUESDAY = rowOf(tr(' Tuesday', ' Dienstag')), FREE = rowOf(FRIDAY);
const SURE = changed('named').rows[FREE][1]; // how likely the day is that the last run wrote
if (TUESDAY < 0 || FREE < 0 || [one, two].some((r) => r.steps[0].rank > ROWS)) throw new Error('run.json does not fit the scene');
// While the list runs past, it shows tokens of the same LLM that were measured at other places.
const POOL = [...new Set([one, two].flatMap((r) => r.steps.flatMap((s) => s.top.map((q) => q.text))))].filter((s) => /^ ?\p{Script=Latin}{2,9}$/u.test(s) && !alphabet.includes(s)).sort((a, b) => a.localeCompare(b, 'de')).slice(0, 56);

// A page in the public domain stands for the text of the training, because the texts of the LLM that was run are not known.
// Brothers Grimm, Der Froschkönig, 7th edition 1857; Grimm’s Household Tales, translated by Margaret Hunt, 1884.
const TALE = tr('In old times when wishing still helped one, there lived a king whose daughters were all beautiful, but the youngest was so beautiful that the sun itself, which has seen so much, was astonished',
  'In den alten Zeiten, wo das Wünschen noch geholfen hat, lebte ein König, dessen Töchter waren alle schön, aber die jüngste war so schön, daß die Sonne selber, die doch so vieles gesehen hat, sich verwunderte').split(' '), KNOWN = tr(11, 12);

export function scene({ L }) {
  const B = L.brief, Q = L.satz, P = L.problem, C0 = L.token, U = L.los, E = L.ende, A = L.dazu, R = L.lauf, C = L.chat, F = L.fassung, V = L.nutzen, K = L.stimmt, G = L.frei, H = L.quelle;
  const stage = L.ziel.at('see') - 0.6, text = L.llm.at('text') - 0.4, cut = C0.at('pieces') - 0.3, listed = L.liste.at('list') - 0.5, summed = L.oben.at('100') - 0.5, sorted = L.oben.at('top') - 0.4;
  const train = L.training.at('training') - 0.5, back = L.wahl.start - 0.5, land = L.dran.at('added') + 0.2, renew = L.neu.at('again') - 0.4, limit = E.at('length') - 0.1;
  const named = L.kontext.at('context') - 0.2, clear = L.kontext.end + 0.1, add = A.at('add') - 0.1, fell = A.at('conference') + 0.3, again = R.start - 0.5, other = R.at('another') + 0.5, talk = C.start - 0.6, home = L.ganz.start - 0.6, land2 = L.ganz2.at('added') + 0.2, renew2 = L.ganz2.at('again') - 0.4;
  const close = F.start - 0.5, write = F.at('finished') - 0.4, know = K.start - 0.6, free = G.at('friday') - 0.5, rose = G.at('ahead') - 0.7, land3 = H.start + 0.2, sure = H.at('probability') - 0.3, ours = H.at('day') - 0.1, rest = H.at('send') - 0.3; // from `rest` on only the message stays in the picture
  // The tokens of the first run land faster and faster.
  const n = one.steps.length - 1, arrive = [land, ...Array.from({ length: n }, (_, i) => { const x = i / (n - 1); return mix(E.at('goes') + 0.3, limit - 0.2, 1.5 * x - 0.5 * x * x); })];
  const arrive2 = [other, ...Array.from({ length: two.steps.length - 1 }, (_, i) => R.at('there') + 0.1 + i * 0.08)], reply = answer.map((_, i) => mix(C.at('same') + 0.4, C.end - 0.7, i / (answer.length - 1)));
  // Which values the list shows, and since when.
  const steps = [{ at: 0, d: now }, { at: renew, d: values(one.steps[1].top) }, ...one.steps.slice(2).map((s, i) => ({ at: arrive[i + 1] + 0.02, d: values(s.top) })), { at: clear + 0.2, d: now }, { at: fell, d: changed('ruled out') }, { at: again, d: now },
    ...run.chat.run.steps.map((s, i) => ({ at: i ? reply[i - 1] + 0.05 : talk + 0.4, d: values(s.top) })), { at: home + 0.4, d: now }, { at: renew2, d: values(one.steps[1].top) }, { at: close + 1, d: now }, { at: rose, d: changed('named') }];
  // When each letter of the message is typed.
  const letters = [[HEAD.join('').length, B.start + 0.3, B.end], [LAST.join('').length, Q.at('we') - 0.2, Q.at('stop')]];

  return {
    draw(t, kit) {
      const { g, ease, clamp, shown, alpha, look } = kit, on = (at, d = 0.4) => ease(t, at, at + d), during = (a, b, f = 0.4) => shown(t, a, b, f);
      const blink = (t % 1.1) < 0.65 ? 1 : 0, over = []; // `over` is drawn last: what flies between the papers
      const ground = g.createLinearGradient(0, 0, 1920, 1080); ground.addColorStop(0, '#c6cccb'); ground.addColorStop(1, look.ground[1]); g.fillStyle = ground; g.fillRect(0, 0, 1920, 1080);

      const aside = on(stage, 1.6) * (1 - on(close, 1.6)) + on(know, 1.6) * (1 - on(rest, 1.8)), away = on(talk, 0.9) * (1 - on(home, 0.9)), rise = 1 - on(LEAD - 1.5, 1.8);
      const low = [126, BIG[1] + 372, BIG[2] * 0.79]; // under the title, left of the words beside the AI label
      const win = [0, 1, 2].map((i) => mix(mix(BIG[i], SIDE[i], aside), low[i], rise) - (i ? 0 : 1200 * away)), wx = (x) => win[0] + x * win[2], wy = (y) => win[1] + y * win[2];
      // The sentence that is put into the message, first the one that rules a day out, then the one that names a day.
      const put = t < again + 1.5 ? { key: 'ruled', p: on(add, 0.9) * (1 - on(again, 0.8)) } : { key: 'named', p: on(free, 0.9) };
      message();

      // The list of the LLM.
      const inside = on(L.llm.start - 0.5, 0.9) * (1 - on(close, 0.9)) + on(know + 0.5, 0.9) * (1 - on(rest, 1));
      if (inside > 0) list();
      const chat = away; if (chat > 0) bubbles(chat);
      const paper = on(text - 0.4, 0.8) * (1 - on(close, 0.8)) + on(know + 0.5, 0.9) * (1 - on(rest, 1));
      if (paper > 0) panel((1 - Math.min(1, paper)) * 420);
      if (t > train - 0.1 && t < back + 0.8) training();
      if (t > sure && t <= sure + 0.8) carry();
      for (const fn of over) fn();

      /** The bar of the day leaves the list and lies down below the word in the message. */
      function carry() {
        const p = ease(t, sure, sure + 0.8), [, y0] = inCard(rank('named')[FREE]), shift = lines(note.named), [x, y, w] = chance(note.friday.at(-1), (q) => LY + (UNDER + q.row + shift) * LP), z = win[2];
        alpha(ease(p, 0, 0.15), () => likely(mix(1410, wx(x), p), mix(y0 - 13, wy(y), p), mix(280, w * z, p), mix(26, 14 * z, p), 36 * mix(1, z, p)));
      }

      /** The window in which the message is written. It is also the last picture, with the day and its probability. */
      function message() {
        if (away >= 1) return;
        g.save(); g.translate(win[0], win[1]); g.scale(win[2], win[2]); sheet(g, look, [0, 0, ...WIN], { k: 1 });
        g.fillStyle = '#e4e6e4'; g.beginPath(); g.roundRect(0, 0, WIN[0], 78, [12, 12, 0, 0]); g.fill(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `600 32px ${look.text}`; g.fillStyle = INK;
        g.fillText(tr('New message', 'Neue Nachricht'), LX, 50);
        const sent = on(H.at('send') - 0.2), bx = [812, 500, 190, 62]; g.fillStyle = 'rgba(87,96,120,.13)'; g.beginPath(); g.roundRect(...bx, 10); g.fill(); alpha(sent, () => { g.fillStyle = INK; g.beginPath(); g.roundRect(...bx, 10); g.fill(); }); g.font = `600 32px ${look.text}`; g.textAlign = 'center'; g.fillStyle = sent > 0.5 ? '#fff' : QUIET; g.fillText(tr('Send', 'Senden'), bx[0] + 95, bx[1] + 42);
        body(); g.restore();
      }
      /** Where the probability of the last word stands in the window: a bar as wide as the word, below it. */
      function chance(q, up) { return [q.x + CH, up(q) + 40, q.w - CH]; }
      function likely(x, y, w, h, size) {
        g.fillStyle = 'rgba(138,79,163,.2)'; g.beginPath(); g.roundRect(x, y, w, h, h * 0.2); g.fill(); g.fillStyle = LLM.hue; g.beginPath(); g.roundRect(x, y, w * SURE, h, h * 0.2); g.fill();
        g.font = `600 ${size}px ${look.text}`; g.fillStyle = LLM.text; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(percent(SURE), x + w / 2, y + h + size * 1.08);
      }
      function body() {
        const typed = letters.map(([len, a, b]) => Math.floor(len * clamp((t - a) / (b - a)))), y = (row) => LY + row * LP, shift = lines(note[put.key]) * put.p, low = (q) => y(UNDER + q.row + shift);
        let left = typed[0], end = [LX, y(0)]; for (const q of note.head) { const s = q.s.slice(0, Math.max(0, left)); left -= q.s.length; if (s) { token(g, look, s, q.x, y(q.row), T, { chip: 0 }); end = [q.x + s.length * CH, y(q.row)]; } }
        left = typed[1]; for (const q of note.last.slice(0, LAST.length)) { const s = q.s.slice(0, Math.max(0, left)); left -= q.s.length; if (s) { token(g, look, s, q.x, low(q), T, { chip: 0 }); end = [q.x + s.length * CH, low(q)]; } }
        alpha(ease(put.p, 0.55, 1), () => note[put.key].forEach((q) => token(g, look, q.s, q.x, y(UNDER + q.row), T, { chip: 0 })));
        // The gap that is still open, then what the LLM wrote into it.
        alpha(during(P.at('day') - 0.3, text), () => { g.strokeStyle = HERE.hue; g.lineWidth = 3; g.setLineDash([9, 7]); const x = end[0] + CH * 0.6; g.beginPath(); g.roundRect(x, end[1] - 26, 150, 52, 8); g.stroke(); g.setLineDash([]); g.font = `600 36px ${look.title}`; g.fillStyle = HERE.text; g.textAlign = 'center'; g.fillText('?', x + 75, end[1] + 13); });
        alpha(1 - on(know - 0.1, 0.5), () => note.last.slice(LAST.length).forEach((q, i) => { const a = on(write + i * 0.11, 0.25); alpha(a, () => token(g, look, q.s, q.x, low(q) - 10 * (1 - a), T, { added: 1, chip: 0.8 })); if (a > 0) end = null; }));
        if (t > land3) { const q = note.friday.at(-1); token(g, look, q.s, q.x, low(q), T, { added: 1, chip: 0.8 }); end = null; }
        const open = t < P.at('day') || (t > land2 + 1 && t < write); if (end && open) alpha(blink, () => { g.fillStyle = INK; g.fillRect(end[0] + 5, end[1] - 23, 4, 46); });
        const circle = (list, up, a, b) => alpha(during(a, b), () => list.forEach((q) => { const x = q.x + (q.s.startsWith(' ') ? CH : 0), w = q.w - (x - q.x); g.strokeStyle = HERE.hue; g.lineWidth = 4; g.beginPath(); g.roundRect(x - 7, up(q) - 28, w + 14, 56, 9); g.stroke(); }));
        const own = note.last.slice(LAST.length), colon = own.findIndex((q) => q.s === ':'), time = own.slice(colon - 2, colon + 4), whole = { ...time[0], w: time.at(-1).x + time.at(-1).w - time[0].x };
        circle([own[0]], low, V.at('day') - 0.3, know - 0.1); circle([whole], low, V.at('time') - 0.3, know - 0.1); if (ROOM) { const r = own.slice(own.findIndex((q) => q.s === ROOM), -1); circle([{ ...r[0], w: r.at(-1).x + r.at(-1).w - r[0].x }], low, V.at('place') - 0.3, know - 0.1); }
        // The check: the day the LLM wrote, then the day in the sentence we wrote. The word keeps the probability from its row of the list below it.
        circle([note.friday.at(-1)], low, H.at('read') - 0.2, 1e9); circle(note.named.filter((q) => q.s === FRIDAY), (q) => y(UNDER + q.row), ours, 1e9);
        if (t > sure + 0.8) { const [x, by, w] = chance(note.friday.at(-1), low); likely(x, by, w, 14, 36); }
      }
      function list() {
        const i = steps.findLastIndex((q) => t >= q.at), next = steps[i + 1]?.at ?? 1e9, to = steps[i].d, was = (steps[i - 1] ?? steps[i]).d, d = { rows: to.rows.map(([s, p], r) => ({ from: was.rows[r][0], to: s, a: was.rows[r][1], b: p })), rest: [was.rest, to.rest], p: ease(t, steps[i].at, steps[i].at + Math.min(0.9, (next - steps[i].at) * 0.8)) };
        const M = L.llm, large = 1 - on(M.at('model') + 0.7, 0.8), chosen = L.ganz2.at('chosen') - 0.2, fresh = t > home, late = t > close + 1;
        const hops = [[U.at('random') - 0.3, 0.02], [U.at('random') + 0.4, 0.97], [U.at('top') - 0.1, 0.32], [U.at('another') - 0.3, 0.3], [U.at('another') + 0.3, 0.86], [U.end + 0.1, share(one)]], hops2 = [[R.at('second') - 0.2, 0.05], [R.at('second') + 0.4, 0.5], [other - 0.5, share(two)]];
        const path = t < land + 1 ? hops : hops2, moving = t > path[0][0] && t < path.at(-1)[0] + (t < land + 1 ? land - U.end : 1), at = moving ? path.reduce((x, [a, v], j) => (j ? mix(x, v, ease(t, path[j - 1][0], a)) : v), 0) : null;
        const few = during(U.at('random') - 1.1, land + 0.6, 0.7) + during(R.at('second') - 0.9, other + 1, 0.6), among = one.steps[0].among, top = now.rows.slice(0, among), whole = top.reduce((a, [, p]) => a + p, 0); let low = 0; const under = at === null ? -1 : top.findIndex(([, p]) => (low += p / whole) > at);
        const first = one.steps[0].rank - 1, picks = [[U.end + 0.1, land + 0.3, first], [other - 0.45, other + 0.6, two.steps[0].rank - 1], [chosen, land2 + 0.3, first], [land3 - 0.9, land3 + 0.4, FREE]], pick = picks.find(([a, b]) => t >= a && t < b);
        card(g, kit, { d, total: all.vocabulary, large, words: ['large', 'language', 'model'].map((w) => on(M.at(w) - 0.25)), from: again > t && t > fell ? rank('ruled out') : t > rose ? rank('named') : t > again && t < again + 0.8 ? rank('ruled out') : unsorted, sort: t < fell ? on(sorted, 1.1) : 1 - on(fell + 0.7, 0.9) * (1 - on(again, 0.7)) - on(rose + 0.7, 0.9), strip: on(summed, 1.2), few, among, at, near: under,
          names: late ? 1 : fresh ? on(L.ganz.at('list') - 0.4, 0.6) : on(listed + 2.3, 0.15) * (1 - on(home, 0.4)), values: late ? 1 : fresh ? on(L.ganz.at('probability') - 0.4, 0.9) : on(L.zahl.at('probability') - 0.4, 1),
          pick: pick ? pick[2] : t > back && t < U.at('random') ? 0 : -1, picked: pick ? on(pick[0], 0.25) : 0, frame: pick ? 1 : during(L.wahl.at('top') - 0.2, U.at('random') - 0.4), point: during(L.training.at('numbers') - 0.3, train + 0.3),
          spot: t > again + 1 ? FREE : TUESDAY, spotted: during(add, again) + during(rose + 0.2, land3 - 1) + during(sure - 0.3, H.at('read'), 0.4), dx: (1 - Math.min(1, inside)) * 860 });
        if (t > listed && t < listed + 2.45) roll(on(listed, 2.3), on(listed, 0.3) * (1 - on(listed + 2.3, 0.15)));
      }
      /** Where on the strip of a run its draw fell, as a share of the tokens that take part. */
      function share(r) { const q = r.steps[0]; return q.at / q.top.slice(0, q.among).reduce((m, x) => m + x.p, 0); }

      /** The strip of paper below, with everything that is in the context and what the LLM adds. */
      function panel(dy) {
        const [x, y, w, h] = PANEL; g.save(); g.translate(0, dy); sheet(g, look, [x, y, w, h]); g.beginPath(); g.rect(x, y, w, h); g.clip();
        alpha(1 - ease(away, 0, 0.5), tokens); alpha(ease(away, 0.5, 1), answerLine); g.restore();
        // The arrow leads from the text to the list while the LLM calculates.
        const up = [[text + 1.7, cut], [L.neu.at('longer') + 0.1, E.start], [L.ganz.at('goes') - 0.2, L.ganz.end], [free + 0.9, land3 - 0.6]].map(([a, b]) => during(a, b, 0.5) && [during(a, b, 0.5), on(a, 0.7)]).find((q) => q);
        if (up) alpha(up[0], () => { const X = 1495, a = 712, b = mix(690, 612, up[1]); g.save(); g.shadowColor = look.shadow; g.shadowBlur = 14; g.shadowOffsetY = 4; g.fillStyle = INK; g.beginPath(); g.moveTo(X - 13, a); g.lineTo(X - 13, b + 34); g.lineTo(X - 38, b + 34); g.lineTo(X, b); g.lineTo(X + 38, b + 34); g.lineTo(X + 13, b + 34); g.lineTo(X + 13, a); g.closePath(); g.fill(); g.restore(); });
      }

      function tokens() {
        const open = on(cut, 0.9), down = put.p, row = (i) => (i < CUT ? strip.head[i].row : 1 + strip.last[i - CUT].row + down), spot = (i) => { const [a, b] = i < CUT ? [tight.head[i], strip.head[i]] : [tight.last[i - CUT], strip.last[i - CUT]]; return { s: b.s, x: mix(a.x, b.x, open), y: Y(row(i)), w: b.w }; };
        const lit = [[[base.indexOf(DAY)], C0.at('word') - 0.15, C0.at('part') - 0.15, tr('word', 'Wort')], [[base.indexOf(part[0]), base.indexOf(part[0]) + 1], C0.at('part') - 0.15, C0.at('stop') - 0.15, tr('parts of a word', 'Teile eines Worts')], [[CUT - 1], C0.at('stop') - 0.15, L.liste.start, tr('full stop', 'Punkt')]];
        const naming = during(C0.at('word') - 0.15, L.liste.start, 0.4);
        for (let i = 0; i < N; i++) {
          const q = spot(i), f = on(text + (i < CUT ? 0 : 0.3), 1.2), mine = lit.find(([ids]) => ids.includes(i)), hot = mine ? during(mine[1], mine[2], 0.3) : 0; if (f <= 0) continue;
          if (f < 1) { const m = i < CUT ? note.head[i] : note.last[i - CUT], ox = wx(m.x), oy = wy(LY + (i < CUT ? m.row : UNDER + m.row) * LP); over.push(() => alpha(ease(f, 0, 0.12), () => { const X = mix(ox, q.x, f), at = mix(oy, q.y, f), size = mix(T * win[2], S, f); token(g, look, q.s, X, at, size, { chip: 0 }); })); continue; }
          // The name of a lit token stands where the second row is, so this row steps back.
          alpha(Math.max(1 - (i < CUT ? 0.62 : 0.93) * naming, hot), () => { token(g, look, q.s, q.x, q.y, S, { chip: open }); if (hot) { g.globalAlpha *= hot; g.strokeStyle = HERE.hue; g.lineWidth = 4; g.beginPath(); g.roundRect(q.x - 1, q.y - 27, q.w + 2, 54, 8); g.stroke(); } });
        }
        alpha(ease(down, 0.55, 1), () => strip[put.key].forEach((q) => { token(g, look, q.s, q.x, Y(1 + q.row), S); }));
        for (const [ids, a, b, name] of lit) alpha(during(a, b, 0.3), () => { const q = spot(ids[0]), z = spot(ids.at(-1)); g.font = `600 36px ${look.text}`; g.fillStyle = HERE.text; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(name, (q.x + z.x + z.w) / 2, q.y + 70); });
        // The tokens of the first run, up to the length that was set. For the comparison both runs stand below each other.
        const next = (i) => { const q = strip.last[LAST.length + i]; return { ...q, y: Y(1 + q.row + down) }; }, gone = (i) => 1 - on(clear - i * 0.012, 0.3);
        if (t < again) one.steps.forEach((_, i) => { if (t > arrive[i] - 0.9) alpha(gone(i), () => fly(i, arrive[i], i ? Math.max(0.16, Math.min(0.5, arrive[i] - arrive[i - 1])) : 0.8, next(i))); });
        alpha(during(limit - 0.1, named - 0.3), () => { const q = next(n), X = q.x + q.w + 16, length = tr(`set length: ${n + 1} tokens`, `festgelegte Länge: ${n + 1} Tokens`); g.fillStyle = HERE.hue; g.fillRect(X, q.y - 27, 5, 54); g.font = `600 36px ${look.text}`; g.fillStyle = HERE.text; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(length, Math.min(X + 20, 1850 - g.measureText(length).width), X + 20 + g.measureText(length).width > 1850 ? q.y + 70 : q.y + 13); });
        if (t > again && t < talk + 1) {
          const y = [Y(2) + 14, Y(3) + 14], rows = branches.map((b) => b.filter((q) => q.row === 0));
          [tr('1st run', '1. Lauf'), tr('2nd run', '2. Lauf')].forEach((s, r) => alpha(on(r ? R.at('second') - 0.3 : again + 0.6), () => { g.font = `600 36px ${look.text}`; g.fillStyle = LLM.text; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, X0 + 4, y[r] + 13); }));
          rows[0].forEach((q, i) => alpha(on(again + 0.7 + i * 0.03, 0.3), () => token(g, look, q.s, q.x, y[0], S, { added: 1 })));
          rows[1].forEach((q, i) => { if (t > arrive2[i] - 0.8) i ? alpha(on(arrive2[i] - 0.1, 0.2), () => token(g, look, q.s, q.x, y[1], S, { added: 1 })) : flight(q.s, inCard(two.steps[0].rank - 1), [q.x, y[1]], ease(t, arrive2[0] - 0.7, arrive2[0])); });
          rows.forEach((r, k) => { if (!/[.!?]$/.test(r.map((q) => q.s).join(''))) alpha(on(k ? arrive2[r.length - 1] : again + 1.4), () => { const q = r.at(-1); g.font = `600 ${S}px ${look.mono}`; g.fillStyle = LLM.text; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('…', q.x + q.w + 6, y[k] + 8); }); });
          alpha(during(other + 0.1, talk), () => rows.forEach((r, k) => { const q = r[0]; g.strokeStyle = HERE.hue; g.lineWidth = 4; g.beginPath(); g.roundRect(q.x - 1, y[k] - 27, q.w + 2, 54, 8); g.stroke(); }));
        }
        if (t > home && t < close + 1) fly(0, land2, 0.8, next(0));
        if (t > know) { const q = next(0); flight(FRIDAY, inCard(rank('named')[FREE]), [q.x, q.y], ease(t, land3 - 0.8, land3)); }
        const known = t < land + 0.01 ? 0 : arrive.filter((a) => t >= a).length, more = t > land3 - 0.01 ? null : t > close + 1 ? 0 : t > home ? (t >= land2 ? 1 : 0) : t > clear ? 0 : known;
        if (more !== null && t > text + 1.6 && !(t > limit - 0.1 && t < clear)) { const q = more ? next(more - 1) : spot(N - 1); alpha(blink, () => { g.fillStyle = LLM.hue; g.fillRect(q.x + q.w + 9, q.y - 23, 5, 46); }); }
        alpha(during(named, talk + 0.3) + during(K.at('context') - 0.3, H.at('read') + 0.2), () => { const e = spot(N - 1), q = next(n), full = 1 - on(clear, 0.5); context(t < again ? { ...e, x: mix(e.x + e.w, q.x + q.w, full), w: 0 } : e); });
      }

      /** A token leaves the list and lands in the text. */
      function fly(i, at, d, q) { const s = one.steps[i]; flight(s.drawn.text, inCard(s.rank - 1), [q.x, q.y], ease(t, at - d, at)); }
      function flight(s, [ax, ay], [bx, by], p) {
        if (p <= 0) return; if (p >= 1) return token(g, look, s, bx, by, S, { added: 1 });
        over.push(() => { const x = mix(ax, bx, p), y = mix(ay, by, p) - 50 * Math.sin(Math.PI * p), size = mix(36, S, p); sheet(g, look, [x, y - size * 0.62, wide(s, size), size * 1.24], { r: size * 0.16, k: 0.5 }); token(g, look, s, x, y, size, { added: 1 }); });
      }

      /** A line around everything that is in the context. */
      function context(e) {
        const x = X0 - 10, r = 1858, y = Y(0) - 31, mid = e.y - 30, X = e.x + e.w + 5, a = g.globalAlpha;
        frame([[x, y], [r, y], [r, mid], [X, mid], [X, e.y + 30], [x, e.y + 30]]); over.push(() => alpha(a, () => tab(TAB, PANEL[1] + 14)));
      }

      function answerLine() {
        chatLine.forEach((q, i) => { const j = i - before.length, y = Y0 + 28 + q.row * PITCH; alpha(j < 0 ? 1 : on(reply[j] - 0.12, 0.24), () => token(g, look, q.s, q.x, y, S, { added: j >= 0 ? 1 : 0 })); if (i === ASK[0]) alpha(during(C.at('question') - 0.3, home - 0.3), () => { const z = chatLine[ASK[1] - 1]; g.strokeStyle = HERE.hue; g.lineWidth = 4; g.beginPath(); g.roundRect(q.x - 2, y - 27, z.x + z.w - q.x + 4, 54, 8); g.stroke(); }); });
        const last = before.length + Math.max(0, reply.filter((a) => t >= a).length - 1), z = chatLine[Math.min(last, chatLine.length - 1)], top = Y0 + 28 - 33, low = Y0 + 28 + z.row * PITCH + 31;
        alpha(during(C.at('question') - 0.1, home), () => frame([[X0 - 10, top], [1858, top], [1858, low - 60], [Math.min(1858, z.x + z.w + 7), low - 60], [Math.min(1858, z.x + z.w + 7), low], [X0 - 10, low]]));
        over.push(() => alpha(during(C.at('question') - 0.1, home), () => tab(TAB, Y0 - 5)));
      }

      /** The chat as the user sees it, while the strip below shows it as one text in tokens. */
      function bubbles(p) {
        const X = 40 - (1 - p) * 1150; g.save(); g.translate(X - 40, 0); sheet(g, look, [40, 36, 1050, 596]); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        const done = reply.filter((a) => t >= a).length, shownText = answer.slice(0, Math.min(done, answer.length - 1)).join('');
        g.font = `400 42px ${look.text}`; const w = g.measureText(run.chat.question).width; g.fillStyle = 'rgba(87,96,120,.13)'; g.beginPath(); g.roundRect(1050 - w - 72, 110, w + 72, 104, 26); g.fill(); g.fillStyle = INK; g.fillText(run.chat.question, 1050 - w - 36, 176);
        alpha(during(C.at('question') - 0.3, home - 0.3), () => { g.strokeStyle = HERE.hue; g.lineWidth = 5; g.beginPath(); g.roundRect(1050 - w - 72, 110, w + 72, 104, 26); g.stroke(); });
        if (done) {
          // The marks for bold and italic letters are tokens as well. The chat shows what they mean.
          let bold = 0, x = 0, row = 0, wide1 = 0; const words = []; for (const s of shownText.replace(/(?<!\*)\*(?!\*)/g, '').split(/(\*\*|\s+)/)) { if (s === '**') { bold = 1 - bold; continue; } g.font = `${bold ? 600 : 400} 42px ${look.text}`; const m = g.measureText(s).width; if (x + m > 800 && s.trim()) { row++; x = 0; } if (s.trim()) words.push([s, x, row, bold]); x += m; wide1 = Math.max(wide1, x); }
          g.fillStyle = 'rgba(138,79,163,.14)'; g.beginPath(); g.roundRect(80, 310, wide1 + 72, 104 + row * 58, 26); g.fill(); g.fillStyle = LLM.text; for (const [s, a, r, b] of words) { g.font = `${b ? 600 : 400} 42px ${look.text}`; g.fillText(s, 116 + a, 376 + r * 58); }
        }
        g.restore();
      }

      /** Text of the training: the next word is covered, then it can be seen, and so on. */
      function training() {
        const p = on(train, 0.9) * (1 - on(back, 0.8)); alpha(0.8 * p, () => { g.fillStyle = look.ground[0]; g.fillRect(0, 0, 1920, 1080); });
        g.save(); g.translate(0, (1 - p) * 1000); for (const [a, dx, dy] of [[0.035, 26, 18], [-0.025, -20, 12], [0.012, 10, 6]]) { g.save(); g.translate(960 + dx, 520 + dy); g.rotate(a); sheet(g, look, [-740, -390, 1480, 700], { r: 6, k: 0.6, fill: '#f3f0e8' }); g.restore(); }
        sheet(g, look, [220, 130, 1480, 700], { r: 6 }); g.font = `400 58px ${look.text}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
        const from = train + 1.1, beat = 0.62, seen = KNOWN + Math.max(0, (t - from) / beat); let x = 320, y = 262; const space = g.measureText(' ').width;
        TALE.forEach((w, i) => { const m = g.measureText(w).width; if (x + m > 1610) { x = 320; y += 104; } const o = i < KNOWN ? 1 : ease(seen, i + 0.55, i + 1), next = seen >= i && seen < i + 1 && i >= KNOWN;
          alpha(ease(o, 0.5, 1), () => { g.fillStyle = INK; g.fillText(w, x, y); }); alpha(1 - o, () => { g.fillStyle = next ? '#fff' : '#c9cdd7'; g.beginPath(); g.roundRect(x - 4, y - 50, m + 8, 66, 8); g.fill(); if (next) { g.strokeStyle = LLM.hue; g.lineWidth = 5; g.stroke(); g.globalAlpha *= 1 - ease(o, 0, 0.45); g.fillStyle = LLM.text; g.textAlign = 'center'; g.fillText('?', x + m / 2, y); g.textAlign = 'left'; } }); x += m + space; });
        g.font = `400 31px ${look.text}`; g.fillStyle = QUIET; g.fillText(tr('Example: Brothers Grimm, The Frog-King, translated by Margaret Hunt, 1884', 'Beispiel: Brüder Grimm, Der Froschkönig, 1857'), 320, 782); g.restore();
      }

      /** The list runs past and stops at the tokens that are explained. */
      function roll(p, a) {
        const run1 = [...POOL, ...alphabet], shift = p * POOL.length, step = inCard(1)[1] - inCard(0)[1], top = inCard(0)[1] - step / 2; g.save(); g.beginPath(); g.rect(1130, top, 730, ROWS * step); g.clip();
        alpha(a, () => { g.fillStyle = look.plate; g.fillRect(1130, top, 730, ROWS * step); run1.forEach((s, i) => { const y = inCard(0)[1] + (i - shift) * step; if (y > 70 && y < 540) token(g, look, s, 1150, y, 36); }); }); g.restore();
        alpha(a, () => { g.font = `400 30px ${look.text}`; g.fillStyle = QUIET; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(tr(`${number(all.vocabulary)} tokens`, `${number(all.vocabulary)} Tokens`), 1150, inCard(ROWS)[1] + 10); });
      }

      function frame(points) { g.save(); g.strokeStyle = INK; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.stroke(); g.restore(); }
      /** The name of the frame, on its upper edge. */
      function tab(x, y) { const s = tr('context', 'Kontext'); g.font = `600 34px ${look.text}`; const w = g.measureText(s).width + 36; g.fillStyle = INK; g.beginPath(); g.roundRect(x - 2, y - 46, w, 48, [9, 9, 0, 0]); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(s, x + 16, y - 11); }
    },
  };
}
