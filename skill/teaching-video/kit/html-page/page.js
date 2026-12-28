// The file letter.html as it grows in the film. A row is a line of the file, a part is a piece of it that is written at one step.
// The scene draws the file from these rows, and measure.mjs opens the same rows in a real browser, so both sides always agree.
export const STEPS = ['plain', 'h1', 'h1end', 'p1', 'p2', 'p3', 'a', 'href', 'doctype', 'html', 'head', 'charset', 'title', 'body', 'blank'];
export const LINK = 'https://stefanzweig.digital', TITLE = 'Stefan Zweig an Anna Meingast';
/** Width of the page in the browser in CSS pixels. */
export const PAGE_WIDTH = 456;
const text = (s) => [s, 'plain'];
/** `el` is what a line belongs to, `inside` the step from which it is indented by two spaces. */
export const ROWS = [
  { el: 'doctype', parts: [['<!DOCTYPE html>', 'doctype']] },
  { el: 'html', parts: [['<html', 'html'], [' lang="de"', 'html', 'attr'], ['>', 'html']] },
  { el: 'head', parts: [['<head>', 'head']] },
  { el: 'charset', inside: 'head', parts: [['<meta charset="utf-8">', 'charset']] },
  { el: 'title', inside: 'head', parts: [['<title>', 'title'], [TITLE, 'title', 'text'], ['</title>', 'title']] },
  { el: 'head', parts: [['</head>', 'head']] },
  { el: 'body', parts: [['<body>', 'body']] },
  { el: 'h1', inside: 'body', parts: [['<h1>', 'h1'], text(TITLE), ['</h1>', 'h1end']] },
  { el: 'p1', inside: 'body', parts: [['<p>', 'p1'], text('Liebe Frau Meingast!'), ['</p>', 'p1']] },
  { el: 'p2', inside: 'body', parts: [['<p>', 'p2'], text('Vor allem erinnere ich daran,')] },
  { el: 'p2', inside: 'body', parts: [text('dass ich am 10. mit dem Conte di Savoia')] },
  { el: 'p2', inside: 'body', parts: [text('nach New York fahre.')] },
  { el: 'blank', parts: [['', 'blank']] },
  { el: 'p2', inside: 'body', parts: [text('Drüben ist meine Adresse selbstverständlich')] },
  { el: 'p2', inside: 'body', parts: [text('die Viking Press, New York, 18 East,')] },
  { el: 'p2', inside: 'body', parts: [text('48th Street.'), ['</p>', 'p2']] },
  { el: 'p3', inside: 'body', parts: [['<p>', 'p3'], text('Quelle:')] },
  // When the address is written, the words of the link move to a line of their own.
  { el: 'p3', inside: 'body', opens: 'href', parts: [['<a', 'a'], [` href="${LINK}"`, 'href', 'attr'], ['>', 'a']] },
  { el: 'p3', inside: 'body', parts: [text('Stefan Zweig Digital'), ['</a>', 'a'], ['</p>', 'p3']] },
  { el: 'body', parts: [['</body>', 'body']] },
  { el: 'html', parts: [['</html>', 'html']] },
];
export const has = (step, now) => STEPS.indexOf(step) <= STEPS.indexOf(now);
/** The whole file as it stands after a step. */
export function fileAt(now) {
  let all = '', joined = false;
  for (const { parts, opens, inside } of ROWS) {
    const written = parts.filter(([, step]) => has(step, now)); if (!written.length) continue;
    all += (inside && has(inside, now) && !joined ? '  ' : '') + written.map(([s]) => s).join(''); joined = opens && !has(opens, now); if (!joined) all += '\n';
  }
  return all;
}
