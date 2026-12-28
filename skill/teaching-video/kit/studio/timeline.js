// Times of the spoken lines. Without a voice they come from the length of the text. As soon as out/<film>/takes.json exists,
// written by tools/recording.py, they come from the recorded words, and every picture follows.
// A word of another language can stand for the word a scene waits for: "Nehmen wir das {date}Datum." answers at('date').
export const LEAD = 0.8; // a film with a title before the voice sets its own `lead`
const PACE = 14, SHORTEST = 1.9; // letters read in a second and the least seconds of a line, as long as there is no voice
const MARK = /\{([^}]+)\}/g;
const plain = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function timeline(speech, takes, stretch = 1, lead = LEAD) {
  const lines = {}; let pos = lead;
  for (const row of speech.split(/\r?\n/)) {
    if (!row.trim() || row.startsWith('#')) continue;
    const [id, pause, ...rest] = row.split('|').map((s) => s.trim()), marked = rest.join('|'), text = marked.replace(MARK, ''), take = takes?.[id];
    const cues = marked.split(/\s+/).flatMap((w, i) => [...w.matchAll(MARK)].map((m) => [plain(m[1]), i]));
    if (takes && (!take || take.text !== text)) throw new Error(`line ${id} was not recorded with this text`);
    const length = take ? take.end - take.start : Math.max(SHORTEST, text.length / PACE + 0.5) * stretch;
    const start = pos, end = pos + length;
    let words;
    if (take) words = take.words.map(([w, a]) => [plain(w), a - take.start + start]);
    else { let n = 0; words = text.split(/\s+/).map((w) => { const at = start + (n / text.length) * length; n += w.length + 1; return [plain(w), at]; }); }
    // The recognition may count "letter.html" as two words and "T E I" as one, so a word is found by its place among the letters of the line.
    const spoken = text.split(/\s+/), places = (list) => { let n = 0; const starts = list.map((w) => { const at = n; n += w.length; return at; }); return starts.map((at) => at / n); };
    const heard = places(words.map((w) => w[0])), near = (x) => heard.reduce((best, h, i) => (Math.abs(h - x) < Math.abs(heard[best] - x) ? i : best), 0);
    const times = words.length === spoken.length ? words.map((w) => w[1]) : places(spoken.map(plain)).map((x) => words[near(x)][1]);
    words = [...cues.map(([cue, i]) => [cue, times[i]]), ...words.filter(([w]) => !cues.some(([cue]) => cue === w))];
    lines[id] = {
      id, text, start, end, pause: +pause, times,
      at: (word, nth = 0) => { const hit = words.filter(([w]) => w === plain(word)); if (!hit[nth]) throw new Error(`"${word}" is not in line ${id}: ${words.map((w) => w[0]).join(' ')}`); return hit[nth][1]; },
    };
    pos = end + +pause;
  }
  return { lines, total: pos };
}
