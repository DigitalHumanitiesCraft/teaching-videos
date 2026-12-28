// The page works without this file: the browser shows its own player, the choice of the language changes the list, and every
// title leads to its film. The script brings the films onto the stage and moves the spoken text with them.
const main = document.querySelector('main');
const stage = document.querySelector('.stage'), screen = stage.querySelector('.screen'), film = screen.querySelector('video');
const title = stage.querySelector('#now'), question = stage.querySelector('#question'), list = stage.querySelector('.lines');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hovers = matchMedia('(hover: hover)').matches;
const ICON = { play: 'M7 4.5v15l12-7.5z', pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' };
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}"/></svg>`;
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const language = () => main.querySelector('input[name="language"]:checked').value;
const button = (className) => Object.assign(document.createElement('button'), { type: 'button', className });

// --- the film on the stage

// The film waits for a first choice, runs without sound as a preview, or is watched. Only then the browser shows its player.
const now = { mode: 'wait', slug: '', lang: '', lines: [], parts: [], line: -1, word: -1, turn: 0, free: 0, away: false, hushed: false };
const texts = new Map(); // address of a text -> its lines with the time of every word
const play = button('dh-btn play'), hush = button('hush');
question.after(play);
screen.append(hush);

const card = (slug) => document.getElementById(slug)?.closest('.card');
const version = (slug, lang) => card(slug).querySelector(`.version[data-lang="${lang}"]`) || card(slug).querySelector('.version');

async function linesOf(slug, lang) {
  const address = `media/${slug}-${lang}.json`;
  if (!texts.has(address)) {
    const answer = await fetch(address);
    if (!answer.ok) throw new Error(`${address}: ${answer.status}`);
    texts.set(address, await answer.json());
  }
  return texts.get(address);
}

const whole = (line) => line.words.map(([word]) => word).join(' ');

function write(lines) {
  list.replaceChildren(...lines.map((line, i) => {
    const item = document.createElement('li'), sentence = Object.assign(button(''), { textContent: whole(line), tabIndex: i ? -1 : 0 });
    sentence.addEventListener('click', () => { now.free = 0; watch(line.start - 0.15); });
    item.append(sentence);
    return item;
  }));
  list.lang = now.lang;
  list.hidden = !lines.length;
  Object.assign(now, { lines, parts: [...list.querySelectorAll('button')].map((sentence) => ({ sentence, words: [] })), line: -1, word: -1 });
  list.scrollTop = 0;
}

/** Marks the word that is spoken at this second and keeps its line in view. */
function follow() {
  const t = film.currentTime, line = now.lines.findLastIndex((l) => l.start <= t + 0.05);
  const word = line < 0 ? -1 : t > now.lines[line].end + 0.15 ? Infinity : now.lines[line].words.findLastIndex(([, at]) => at <= t + 0.05);
  if (line === now.line && word === now.word) return;
  if (line !== now.line) {
    // Only the line that is being spoken is divided into its words.
    now.parts.forEach((part, i) => {
      part.sentence.classList.toggle('said', i < line);
      if (i === line) {
        part.sentence.setAttribute('aria-current', 'true');
        part.words = now.lines[i].words.map(([text]) => Object.assign(document.createElement('span'), { textContent: text }));
        part.sentence.replaceChildren(...part.words.flatMap((span) => [span, ' ']));
      } else if (part.words.length) {
        part.sentence.removeAttribute('aria-current');
        part.words = [];
        part.sentence.textContent = whole(now.lines[i]);
      }
    });
    if (line >= 0 && !list.contains(document.activeElement)) reach(line);
  }
  now.parts[line]?.words.forEach((span, k) => { span.classList.toggle('now', k === word); span.classList.toggle('said', k < word); });
  if (line !== now.line && line >= 0 && performance.now() > now.free) {
    list.scrollTo({ top: now.parts[line].sentence.offsetTop - list.clientHeight * 0.22, behavior: calm ? 'auto' : 'smooth' });
  }
  Object.assign(now, { line, word });
}

/** The sentences are one stop for the Tab key. The arrow keys move inside. */
function reach(i) {
  now.parts.forEach(({ sentence }, k) => { sentence.tabIndex = k === i ? 0 : -1; });
  return now.parts[i].sentence;
}
list.addEventListener('keydown', (event) => {
  const i = now.parts.findIndex(({ sentence }) => sentence === document.activeElement), last = now.parts.length - 1;
  const to = { ArrowDown: Math.min(i + 1, last), ArrowUp: Math.max(i - 1, 0), Home: 0, End: last }[event.key];
  if (i < 0 || to === undefined) return;
  event.preventDefault();
  reach(to).focus();
});

/** The same place in the other recording. Both have the same lines, so the share of a line or of a pause is kept. */
function sameplace(t, from, to) {
  if (from.length !== to.length || !from.length) return 0;
  const marks = (lines) => [0, ...lines.flatMap((l) => [l.start, l.end])], a = marks(from), b = marks(to);
  const i = a.findLastIndex((m) => m <= t);
  return i === a.length - 1 ? b[i] + t - a[i] : b[i] + ((t - a[i]) / (a[i + 1] - a[i] || 1)) * (b[i + 1] - b[i]);
}

function enter(mode) {
  Object.assign(now, { mode, away: false });
  film.controls = mode === 'watch';
  hush.hidden = mode !== 'preview';
  label();
}

/** What the two buttons do at this moment. */
function label() {
  const { seconds, silent } = version(now.slug, now.lang).dataset, going = !film.paused;
  if (now.mode === 'watch') play.innerHTML = going ? `${icon('pause')}Pause` : `${icon('play')}Play`;
  else play.innerHTML = `${icon('play')}Play ${silent === undefined ? 'with sound' : 'silent video'} ${clock(seconds)}`;
  hush.innerHTML = `${icon(going ? 'pause' : 'play')}<span class="visually-hidden">${going ? 'Stop' : 'Run'} the preview without sound</span>`;
}

/** Puts a film onto the stage at once and gives its lines later, or nothing when another choice came in between. */
async function put(slug) {
  const turn = ++now.turn, shown = version(slug, language()), { lang } = shown.dataset, link = shown.querySelector('a');
  const name = shown.querySelector('.name').textContent;
  film.pause();
  Object.assign(now, { slug, lang });
  film.poster = shown.querySelector('img').src;
  if (film.src !== link.href) film.src = link.href;
  film.replaceChildren();
  if (!('silent' in shown.dataset)) film.append(Object.assign(document.createElement('track'), { kind: 'captions', srclang: lang, label: lang === 'de' ? 'German' : 'English', src: `media/${slug}-${lang}.vtt` }));
  film.setAttribute('aria-label', name);
  Object.assign(title, { textContent: name, lang });
  Object.assign(question, { textContent: shown.querySelector('p').textContent, lang });
  for (const other of document.querySelectorAll('.card')) other.hidden = other.id === slug; // it stands on the stage
  write([]);
  enter('wait');
  const lines = await linesOf(slug, lang).catch(() => []); // without them the film plays and no text runs beside it
  if (turn !== now.turn) return undefined;
  write(lines);
  follow();
  return lines;
}

function watch(at) {
  if (now.mode !== 'watch') { film.muted = now.hushed; enter('watch'); }
  if (at !== undefined) film.currentTime = Math.max(0, at);
  return film.play().catch(() => {}); // the browser may refuse, then the button says so
}

// --- the opening passage, which runs without sound until somebody chooses

const passage = () => { const at = (id) => now.lines.find((l) => l.id === id); return [at(screen.dataset.from).start - 0.6, at(screen.dataset.to).end + 0.6]; };

function preview(at = passage()[0]) {
  const { turn } = now;
  enter('preview');
  film.muted = true;
  film.currentTime = at;
  return film.play().catch(() => { if (now.mode === 'preview' && turn === now.turn) { film.currentTime = 0; enter('wait'); } });
}

play.addEventListener('click', () => { if (now.mode !== 'watch') watch(0); else if (film.paused) film.play().catch(() => {}); else film.pause(); });
hush.addEventListener('click', () => { if (film.paused) film.play(); else film.pause(); });
screen.addEventListener('click', (event) => { if (now.mode !== 'watch' && !hush.contains(event.target)) watch(0); });
new IntersectionObserver(([seen]) => {
  if (now.mode !== 'preview') return;
  if (!seen.isIntersecting && !film.paused) { film.pause(); now.away = true; } else if (seen.isIntersecting && now.away) { now.away = false; film.play(); }
}).observe(screen);

// --- what moves the text

function run() {
  if (now.mode === 'preview' && film.currentTime > passage()[1]) film.currentTime = passage()[0];
  follow();
  if (!film.paused) requestAnimationFrame(run);
}
for (const event of ['play', 'pause', 'ended']) film.addEventListener(event, label);
film.addEventListener('play', () => { for (const { video } of Object.values(moments)) video.pause(); run(); });
film.addEventListener('seeked', follow);
film.addEventListener('volumechange', () => { if (now.mode === 'watch') now.hushed = film.muted; });
for (const event of ['wheel', 'touchmove', 'keydown']) list.addEventListener(event, () => { now.free = performance.now() + 5000; }, { passive: true });

// --- the list

for (const link of document.querySelectorAll('.card a')) {
  const box = link.closest('.version'), { id } = link.closest('.card');
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    history.replaceState(null, '', `#${id}`);
    put(id);
    watch();
    play.focus({ preventScroll: true }); // the card has left the list
    stage.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  });
  if (calm || !hovers) continue;
  box.addEventListener('pointerenter', () => {
    const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: link.href.replace('.mp4', '-preview.mp4') });
    video.addEventListener('playing', () => link.querySelector('.length').before(video), { once: true });
    video.play().catch(() => {});
    box.addEventListener('pointerleave', () => { video.pause(); video.remove(); video.removeAttribute('src'); }, { once: true });
  });
}
addEventListener('popstate', () => { const slug = location.hash.slice(1); if (card(slug) && slug !== now.slug) put(slug); });

// --- the moment taken apart

const moment = document.querySelector('.moment'), moments = {}, again = button('dh-btn play');
const tell = () => { again.innerHTML = moments[language()].video.paused ? `${icon('play')}Play this moment` : `${icon('pause')}Pause`; };
for (const score of moment.querySelectorAll('.score')) {
  const { lang, start, end, spoken } = score.dataset, from = Number(start), to = Number(end), video = moment.querySelector(`.screen[data-lang="${lang}"] video`);
  const words = [...score.querySelectorAll('.words a')].map((link) => ({ link, at: Number(link.dataset.at) }));
  const sound = score.querySelector('.sound'), wave = sound.querySelector('.wave'), played = wave.cloneNode(true);
  played.classList.add('played');
  wave.after(played);
  video.controls = false;

  const mark = () => {
    const t = video.currentTime, word = t < spoken ? words.findLast((w) => w.at <= t + 0.03) : undefined;
    for (const w of words) w.link.classList.toggle('spoken', w === word);
    sound.style.setProperty('--played', Math.min(1, Math.max(0, (t - from) / (to - from))));
    if (t >= to) video.pause();
    if (!video.paused) requestAnimationFrame(mark);
  };
  const playFrom = (seconds) => {
    const go = () => { video.currentTime = Math.max(from, seconds); video.play().catch(() => {}); };
    if (video.readyState > 0) return go();
    video.addEventListener('loadedmetadata', go, { once: true });
    video.preload = 'auto'; video.load();
  };
  moments[lang] = { video, toggle: () => { if (video.paused) playFrom(from); else video.pause(); } };
  video.addEventListener('click', () => moments[lang].toggle());
  video.addEventListener('play', () => { tell(); if (!film.paused) film.pause(); mark(); });
  video.addEventListener('pause', tell);
  for (const { link, at } of words) link.addEventListener('click', (event) => { event.preventDefault(); playFrom(at - 0.05); });
  sound.addEventListener('click', (event) => { const box = sound.getBoundingClientRect(); playFrom(from + ((event.clientX - box.left) / box.width) * (to - from)); });
}
again.addEventListener('click', () => moments[language()].toggle());
moment.querySelector('.about').append(again);
tell();

// --- the language, one choice for the whole page

for (const input of main.querySelectorAll('.languages input')) {
  input.addEventListener('change', async () => {
    for (const { video } of Object.values(moments)) video.pause();
    tell();
    const { lines, mode } = now, t = film.currentTime, ran = !film.paused || now.away, next = await put(now.slug);
    if (!next || now.mode !== 'wait') return; // somebody has chosen something else in the meantime
    const at = sameplace(t, lines, next);
    if (mode === 'preview' && next.length) { await preview(at); if (!ran) film.pause(); }
    if (mode === 'watch' && ran) watch(at);
    if (mode === 'watch' && !ran) { film.currentTime = at; film.muted = now.hushed; enter('watch'); }
  });
}

// --- the start

const asked = card(location.hash.slice(1))?.id, early = !film.paused, opened = put(asked ?? screen.dataset.film);
if (early) watch(); // somebody was faster than this script
const lines = await opened;
if (!asked && !calm && !navigator.connection?.saveData && lines?.length && now.mode === 'wait') preview();
