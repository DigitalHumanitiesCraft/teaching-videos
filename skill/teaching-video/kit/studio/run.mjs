// node studio/run.mjs check  <film>            the rules of the type, also with a slower and a faster voice
// node studio/run.mjs stills <film> [t ...]    contact sheet into out/<film>/, without times one still for each line
// node studio/run.mjs film   <film>            the film with sound
// node studio/run.mjs sound  <film>            sound.wav mixed again, and laid into the finished film if its pictures still have the same times
// Options: --lang=<language> (reads speech.<language>.txt)  --style=<style>  --stretch=<factor>  --captions=0|1  --silent (as if no voice had been recorded)  --keep (stills in full size, each kept as a file)
import { createServer } from 'node:http';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..');
/** An installed package, or the copy a neighbouring repository already holds. */
const find = (what, ...places) => places.map((p) => resolve(root, p)).find((p) => existsSync(p)) ?? (console.error(`${what} is missing. Run npm install in ${root}`), process.exit(2));
const { chromium } = await import(pathToFileURL(find('playwright', 'node_modules/playwright/index.mjs')));
const three = resolve(find('three', 'node_modules/three/build/three.module.js'), '..'), brand = root, FPS = 60;
const [mode, film, ...rest] = process.argv.slice(2), options = rest.filter((a) => a.startsWith('--')).map((a) => (a === '--silent' ? 'silent=1' : a === '--keep' ? 'keep=1' : a.slice(2))), times = rest.filter((a) => !a.startsWith('--')).map(Number);
if (!['check', 'stills', 'film', 'sound'].includes(mode) || !film || !existsSync(join(root, film, 'film.js'))) { console.log('check|stills|film|sound <film> [--style=] [--stretch=] [--captions=]'); process.exit(2); }
const given = (name) => options.find((o) => o.startsWith(`${name}=`))?.slice(name.length + 1), style = given('style'), version = given('lang') ? `${film}-${given('lang')}` : film;
const out = join(root, 'out', version), label = style ? `${version}-${style}` : version;
await mkdir(out, { recursive: true });
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), heardAs = ['-ar', '48000', '-c:a', 'aac', '-b:a', '192k'];
const kinds = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer(async (q, a) => {
  const path = decodeURIComponent(q.url.split('?')[0]), base = path.startsWith('/three/') ? three : path.startsWith('/brand/') ? brand : root, file = resolve(base, `.${path.replace(/^\/(three|brand)(?=\/)/, '')}`);
  if (!file.startsWith(base + sep) || !kinds[extname(file)] || !existsSync(file)) { a.writeHead(path.endsWith('takes.json') || path === '/favicon.ico' ? 204 : 404).end(); return; } // no takes: no voice yet
  a.writeHead(200, { 'content-type': kinds[extname(file)] }).end(await readFile(file));
}).listen(0, '127.0.0.1');
await once(server, 'listening');
const windows = process.platform === 'win32';
const browser = await chromium.launch({ channel: 'chromium', args: [...(windows ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist'] });
async function open(w, extra = []) {
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 500)));
  await page.goto(`http://127.0.0.1:${server.address().port}/studio/index.html?${[`film=${film}`, `w=${w}`, ...options, ...extra].join('&')}`);
  await page.waitForFunction('window.ready===true', null, { timeout: 40000 }).catch(() => { throw new Error(errors.join('\n') || 'the page did not become ready'); });
  return page;
}
const frame = async (page, t) => Buffer.from(await page.evaluate((t) => window.frame(t), t), 'base64');
/** A page or an encoder that stands still for a minute ends the run and names the place, or it would block every film behind it. */
const within = (work, where) => { let bell; return Promise.race([work, new Promise((_, no) => { bell = setTimeout(() => no(new Error(`nothing moved for a minute at ${where}`)), 60000); })]).finally(() => clearTimeout(bell)); };
const stop = async (code = 0) => { await browser.close(); server.close(); process.exitCode = code; };
const plan = async (page) => JSON.stringify({ end: await page.evaluate('END'), voiced: await page.evaluate('voiced'), events: await page.evaluate('events'), lines: await page.evaluate('lines') });
const mix = () => spawn(python, ['-X', 'utf8', join(root, 'studio', 'sound.py'), version, film], { stdio: 'inherit' }), PLAN = join(out, 'events.json');

if (mode === 'check') {
  const found = await Promise.all([0.8, 1, 1.5].map(async (f) => { const p = await open(320, [`stretch=${f}`]); return { f, end: await p.evaluate('END'), bad: await p.evaluate('check()') }; }));
  for (const { f, end, bad } of found) console.log(`pace ${f}: ${end.toFixed(1)} s, ${bad.length ? `\n  ${bad.join('\n  ')}` : 'no fault'}`);
  await stop(found.some((x) => x.bad.length) ? 1 : 0);
} else if (mode === 'stills') {
  const keep = given('keep'), page = await open(keep ? 1920 : 1280), list = times.length ? times : (await page.evaluate('lines')).map((l) => l.end - 0.15), files = [];
  for (const [i, t] of list.entries()) { files.push(join(out, `s${String(i).padStart(2, '0')}.jpg`)); await writeFile(files.at(-1), await frame(page, t)); }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(out, 's%02d.jpg'), '-vf', `scale=960:-1,tile=2x${Math.ceil(list.length / 2)}:padding=6`, '-frames:v', '1', join(out, `${label}-sheet.jpg`)]);
  if (!keep) await Promise.all(files.map((f) => rm(f))); console.log(`${list.map((t) => t.toFixed(1)).join(' ')} -> out/${version}/${label}-sheet.jpg`); await stop();
} else if (mode === 'sound') {
  // After a new recording the times are others than those of the pictures, and the two must not be joined.
  const now = await plan(await open(320)), same = existsSync(PLAN) && (await readFile(PLAN, 'utf8')) === now, done = join(out, `${label}.mp4`), fresh = join(out, `${label}.new.mp4`);
  await writeFile(PLAN, now); if ((await once(mix(), 'close'))[0]) throw new Error('no sound');
  if (same && existsSync(done)) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', done, '-i', join(out, 'sound.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...heardAs, '-shortest', '-movflags', '+faststart', fresh]);
    await rename(fresh, done); console.log(`new sound -> ${done}`);
  } else console.log(`${join(out, 'sound.wav')}. The pictures are missing or have other times, so render the film.`);
  await stop();
} else {
  // The encoder of an NVIDIA card is faster. Without one the processor does the same work.
  const nvidia = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=s=640x360:d=0.1', '-c:v', 'h264_nvenc', '-f', 'null', '-']).status === 0;
  const encoder = nvidia ? ['h264_nvenc', '-preset', 'p6', '-rc', 'vbr', '-cq', '21', '-b:v', '0'] : ['libx264', '-preset', 'medium', '-crf', '19'];
  const started = Date.now(), first = await open(1920), end = await first.evaluate('END'), bad = await first.evaluate('check()'); if (bad.length) { console.log(bad.join('\n')); await stop(1); process.exit(1); }
  const voiced = await first.evaluate('voiced'), total = Math.round(end * FPS), half = Math.ceil(total / 2), parts = [0, 1].map((n) => join(out, `${label}.part${n}.mp4`));
  await writeFile(PLAN, await plan(first));
  const part = async (page, n, from, to) => {
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-c:v', ...encoder, '-g', '120', parts[n]].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = from; i < to; i++) { const at = `${(i / FPS).toFixed(2)} s`; if (!ff.stdin.write(await within(frame(page, i / FPS), at))) await within(once(ff.stdin, 'drain'), `${at}, encoder`); }
    ff.stdin.end(); const [code] = await once(ff, 'close'); if (code) throw new Error(`ffmpeg ${code}`);
  };
  const heard = once(mix(), 'close');
  await Promise.all([part(first, 0, 0, half), part(await open(1920), 1, half, total)]); if ((await heard)[0]) throw new Error('no sound');
  const list = join(out, `${label}.txt`); await writeFile(list, parts.map((p) => `file '${p.replaceAll('\\', '/')}'\n`).join(''));
  const done = join(out, `${label}.mp4`), fresh = join(out, `${label}.new.mp4`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', join(out, 'sound.wav'), '-c:v', 'copy', ...heardAs, '-t', String(end), '-movflags', '+faststart', fresh]);
  await rename(fresh, done); await Promise.all([...parts, list].map((f) => rm(f))); console.log(`${total} frames, ${end.toFixed(1)} s of film in ${((Date.now() - started) / 1000).toFixed(0)} s -> ${done}`); await stop();
}
