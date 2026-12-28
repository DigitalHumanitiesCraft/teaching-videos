# Teaching videos from code

A skill for AI harnesses such as Claude Code, with which an agent makes short teaching videos, on any topic, and three finished films as examples. The films are drawn by code. Each movement hangs on a spoken word, so a changed sentence or a new recording moves the pictures along.

## Start

1. Put the folder `teaching-video` where your harness looks for skills. In Claude Code this is `.claude/skills/` in your home folder or in a project.
2. Tell the agent what you want to explain and to whom, for example „Make a teaching video for first-year nursing students that explains why a mean can mislead“.
3. The agent proposes the kind of film and an example, writes the text and waits for your yes. Then it draws, checks and renders.

You need Node.js 20.11 or newer, `ffmpeg`, and Python with `numpy` and `scipy`. The agent asks before it fetches Playwright, its browser and three.js. For your own voice you also need `uv` and a recording. The recording can be read aloud or generated with a clone of your voice in ElevenLabs, whose plugin for Claude Code the agent can use after you have signed in.

It was developed on Windows with an NVIDIA card. The kit also has a path for computers without one and for macOS and Linux, which nobody has tried yet.

## Examples

| Folder | Film | Shows |
|---|---|---|
| `kit/tei-letter/` | A Letter in TEI | A letter by Stefan Zweig becomes TEI XML, from a photograph to a searchable set of letters |
| `kit/html-page/` | A Page in HTML | A short text becomes a web page |
| `kit/llm-next-token/` | Predicting the Next Token | An everyday message shows how an LLM continues a text, with measured values |

All three exist in English and German (`--lang=de`). They come without the recorded voice, so they show captions, and because a caption stays longer than the sentence takes to say, they run three to four minutes instead of two to three. To render the first one yourself, copy `kit/` out of the skill into a folder of your own and run there:

```sh
npm install
npx playwright install chromium
node studio/run.mjs film tei-letter
```

## Licences

- Code: MIT, see `LICENSE`. The text of the skill, the texts of the films and the films themselves: CC BY 4.0, Christopher Pollin, Digital Humanities Craft. The music in the published films was made with Suno, is excluded and not part of this package.
- Photographs in `kit/tei-letter/images/`: letters by Stefan Zweig to Anna Meingast, SZ-SAM/B7, Literaturarchiv Salzburg, Stefan Zweig Digital, https://stefanzweig.digital, CC BY 4.0. `letter.jpg` is the published photograph, the other sheets were cut out and made smaller.
- Fonts in `kit/studio/fonts/`: SIL Open Font License 1.1, texts beside them.
- `kit/studio/eu-ai-label.svg`: icon of the European Commission for labelling AI content, unchanged.
- The logo and the voice of Christopher Pollin are not part of this package.

Made with Claude Opus 5.6 in Claude Code.
