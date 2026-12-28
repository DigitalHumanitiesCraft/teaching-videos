# The scene

## film.js

```js
import { LEAD_IN, CREDITS, AI, MARK, MAKERS, title, credits } from '/studio/dhcraft.js';
import { scene } from './scene.js';

export const film = {
  type: 'tutorial', style: 'dhcraft', recorded: false, lead: LEAD_IN, ai: AI,
  build: ({ L, total }) => {
    const end = total + CREDITS, { images, prepare, draw } = scene({ L, total });
    return { end, images: { ...images, mark: MARK }, prepare, credits: total - 0.6, scenes: [{ from: 0, to: end, draw(t, kit) {
      draw(t, kit);
      title(t, kit, { series: 'Name of the series', text: 'Title of the film' });
      credits(t, kit, total - 0.6, [['Source', 'What is shown', 'Holder, licence'], ...MAKERS]);
    } }] };
  },
};
```

- `L.<name>.start`, `.end` and `.pause` are the times of a line. `L.<name>.at('word')` is the moment that word is spoken, `at('word', 1)` its second occurrence. Upper and lower case and punctuation do not matter. A word that is not in the line stops the film with a message.
- `total` is the end of the last line. `lead` leaves 4.5 seconds for the title before the voice begins, and `CREDITS` adds 8 seconds at the end.
- `images` maps names to paths such as `/my-film/images/letter.jpg`. They arrive decoded.
- `prepare(images, { W, H, look })` computes once what a scene needs for every frame. Its result arrives as `made`.
- `title()` sets one line in one size. A longer title is drawn smaller or in two calls, the second with `y` and without the logo. `html-page/film.js` shows the plain case.
- Longer scenes are split into modules in the folder of the film, imported with a relative path.

## draw(t, kit)

The picture is 1920 x 1080 units, whatever size is rendered. `kit` holds

- `g`, the canvas context, `images`, `made`, and `look` with the colours and fonts of the style,
- `ease(t, a, b)`, which runs softly from 0 at `a` to 1 at `b` and is the base of every movement,
- `shown(t, a, b, fade)`, 1 between `a` and `b` with soft edges,
- `alpha(value, fn)`, which draws `fn` with this opacity and skips it at 0,
- `clamp(x, a, b)` and `voiced`, which says whether a recording exists.

`studio/dhcraft.js` adds `marker` (a highlighter drawn from left to right), `levels` (a large picture that stays calm while the view moves) and `HUES`, four colours with a darker shade each for text. `studio/paper.js` draws a scan as paper under moving light.

## Rules

- A picture depends on `t` alone. No memory of the frame before, no clock, no `Math.random()`. The film is rendered in two halves at once, and only then do they fit.
- Hang every movement on a word, usually 0.2 to 0.5 seconds before it, so that the picture is there when the word falls. Fixed seconds break as soon as the voice changes.
- Name the moments once at the top of the scene (`const tags = L.date.at('element') - 0.2`) and use the names below.
- Let things change into each other. A line of typed text becomes the same line of code, a date moves into the attribute. The viewer then sees that it is the same thing.
- One camera `[x, y, width]` looks at the whole scene. Move it only when the voice turns to something else, and let it rest while something is explained.
- What is explained keeps its full strength, the rest steps back to about a third.
- Text the viewer has to read is at least 36 units high, and it stands still while it is read. With captions the picture shrinks to 85 percent, and many watch on a phone.
- Leave a margin of 90 units, and keep the lower right corner from x 1800 and y 950 free for the AI label. While the title and the credits stand, words are written to its left, so keep that row free from x 1300 there.
- Words on the screen name the thing at its place. The spoken sentence is not repeated.

## Two languages in one scene

The scene waits for the words of `speech.txt`. In the other text the mark `{cue}` stands before the word that takes its place. Words in the picture go through `tr('start tag', 'Start-Tag')`. Measure text with `g.measureText` where its length decides the layout, because German words are often longer.

## Looking at it

- `stills <film>` shows the end of each line, `stills <film> 12.5 13` single moments. Look at the moments between two lines as well, since moves cross there.
- When details matter, ask for few moments, so that each picture on the sheet stays large. A new sheet of moments replaces the one before.
- In a drawn scene `check` reports a missing cue word and a caption that is too long or too short. Everything else has to be seen on the sheet, small text, two texts that overlap, a line through a number, or a closing question whose answer is still in the picture. Highlighted places, camera moves and clicks are checked only in a film that hands them to the engine as `rings`, `camera` and `pointer`, as films of a tool's screen do.

## Other looks

`studio/styles.js` holds the styles. A new one is a further entry with the same fields. A style with `full: true` fills the picture.
