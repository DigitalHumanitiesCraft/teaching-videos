// Opens letter.html in Chromium after every step and writes down where each word stands, into states.js.
// node html-page/measure.mjs            in the folder of the kit, after a change to page.js
// node html-page/measure.mjs <folder>   also puts the files and a photograph of each page there, to compare them with the film
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { STEPS, PAGE_WIDTH, fileAt } from './page.js';

const keep = process.argv[2], folder = keep ?? await mkdtemp(join(tmpdir(), 'html-page-')); await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: 'chromium' }), page = await browser.newPage({ viewport: { width: PAGE_WIDTH, height: 420 }, deviceScaleFactor: 1.83 }), states = {};
for (const step of STEPS) {
  const file = join(folder, `${step}.html`); await writeFile(file, fileAt(step)); await page.goto(pathToFileURL(file).href);
  states[step] = await page.evaluate(() => {
    const words = [], boxes = {}, r1 = (v) => Math.round(v * 100) / 100, walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) for (const m of node.data.matchAll(/\S+/g)) {
      const range = document.createRange(); range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const b = range.getBoundingClientRect(), css = getComputedStyle(node.parentElement), size = parseFloat(css.fontSize);
      words.push([m[0], r1(b.x), r1(b.y + Math.round(size * 0.891)), size, css.fontWeight === '700' ? 1 : 0, css.textDecorationLine === 'underline' ? 1 : 0]);
    }
    document.querySelectorAll('h1, p, a').forEach((e) => { const b = e.getBoundingClientRect(), n = e.tagName.toLowerCase(); (boxes[n] ??= []).push([b.x, b.y, b.width, b.height].map(r1)); });
    return { mode: document.compatMode, charset: document.characterSet, title: document.title, font: getComputedStyle(document.body).fontFamily, colour: document.querySelector('a') && getComputedStyle(document.querySelector('a')).color, height: document.documentElement.scrollHeight, words, boxes };
  });
  if (keep) await page.screenshot({ path: join(folder, `${step}.png`) });
}
await browser.close(); if (!keep) await rm(folder, { recursive: true });
await writeFile(join(import.meta.dirname, 'states.js'), `// Written by measure.mjs. Word: [text, x, baseline, size, bold, underlined], box: [x, y, width, height], all in CSS pixels.\nexport const STATES = {\n${STEPS.map((s) => `  ${s}: ${JSON.stringify(states[s])},`).join('\n')}\n};\n`);
for (const s of STEPS) console.log(s, states[s].mode, states[s].charset, states[s].height, states[s].title, states[s].colour, states[s].boxes);
