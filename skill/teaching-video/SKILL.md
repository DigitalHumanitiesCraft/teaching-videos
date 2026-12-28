---
name: teaching-video
description: Makes short teaching videos from code on any topic, two to three minutes each, in which one question is explained on one example and every movement follows the spoken word. Leads from topic and audience to the kind of film, the example, the text and the scene, and covers the spoken text in one or more languages, the drawn scene, silent films with captions, recording with a cloned voice, checks, the finished MP4 and work on several films with subagents. Use for "teaching video", "explainer video", "Lernvideo", "Lehrvideo", "Lehrfilm", "Erklärvideo", "Unterrichtsvideo", "Anleitungsvideo", "Tutorial-Video", for a series of such videos, for adapting one to another topic or audience, and for changing the text, look or voice of an existing one. Not for music videos.
---

# Teaching videos from code

A film is a folder with a spoken text and a scene that draws the picture for any moment `t`. The kit reads when each word is spoken and hands these times to the scene. A changed sentence or a new recording therefore moves the pictures along without a change to the scene.

The procedure is the same for every topic. What differs is decided at the beginning, who watches, which question is answered, what kind of film this makes and on which example it is shown. No film inherits its example from another one.

## Reads

- [references/topic.md](references/topic.md) at the start of every film. It holds the brief, the kinds of films, the choice of the example and what can be reused.
- [references/text.md](references/text.md) before writing or changing the spoken text.
- [references/scene.md](references/scene.md) before drawing. It holds the contract of `film.js` and the tools of the kit.
- [references/voice.md](references/voice.md) before a recording is made or cut.
- [references/several-films.md](references/several-films.md) when more than one film is made or subagents take part.
- The model film for the chosen kind, named in [references/topic.md](references/topic.md). Read its text and scene in full before writing a new scene. Where that table names none, read `llm-next-token`, which draws everything itself.

## Procedure

1. Set up once. Copy `kit/` into a project folder of the user and work there, never inside the skill. It needs Node.js 20.11 or newer, `ffmpeg`, and Python with `numpy` and `scipy`. `npm install` and `npx playwright install chromium` fetch the rest, so ask before running them. Try the setup with `node studio/run.mjs check tei-letter`. Fill in `studio/brand.js` with the user's name, address and logo before the first film of their own.
2. Write the brief as [references/topic.md](references/topic.md) describes, viewers, question, what they can do afterwards, kind of film, example, evidence and what is left out. Show it to the user in a few lines and settle what only they can know. Choose the example after the question and hold two or three candidates against the list there.
3. Collect the content and the evidence. The user's own slides, speaker notes and scripts on the topic come first, with their examples and values. Then read the sources of the statements, run the program whose values are shown and keep its output beside the film, try every step of a tool.
4. Write the text and show it whole as plain paragraphs. Wait for the user to accept it, unless they have left the texts to you. Text is cheap to change, a scene and a recording are not. A voice is generated only after the user has also seen the silent version.
5. Write `<film>/film.js` and `<film>/scene.js`. For the first film of a look, begin with the one change the film is about, for example raw text becoming marked-up text, build 15 to 20 seconds around it and show this probe before drawing the rest. A further film of an accepted look is drawn as a whole.
6. Check and look. `node studio/run.mjs check <film>` must report no fault, in every language. `stills <film>` writes a contact sheet with the last moment of every line, `stills <film> 12.5 13 13.5` any other moments. Open the sheet and go through the list below. Correct and repeat.
7. Render with `node studio/run.mjs film <film>`. Without a recording the film shows captions and has a quiet ground of sound, which is a complete silent version.
8. Add the voice as [references/voice.md](references/voice.md) describes, check and look again, and render.
9. Take the user's corrections back into the procedure. [references/topic.md](references/topic.md#learning-from-each-film) says how far one reaches.

## What to look for on the sheet

- The thing the voice names is visible, large enough for a phone and marked at the moment of the word.
- Nothing is cut off at the edges, covered by the AI label in the lower right corner, or standing on top of other text. `check` does not see overlaps.
- Two lines in a row do not show the same picture unless the voice stays with it.
- One colour means one thing in the whole film.
- The moments between two lines are clean as well. Moves cross there, and a sheet of line ends does not show it. After rendering, one frame every four seconds shows the rest, for a film of up to 96 seconds with `ffmpeg -i <film>.mp4 -vf "fps=1/4,scale=640:-1,tile=4x6" -frames:v 1 frames.jpg`. A longer film needs more rows in `tile`.
- A claim on the screen is true for the example shown. Code, dates and names are compared with the source.
- In a second language every word in the picture is translated, and longer words still fit.

For a film that others will learn from, give the text and a silent sheet to a fresh agent in the role of a beginner before the voice is recorded. Let it write down what it learned, how it would use this on a case of its own and where it hesitated. Change what it misread, because after the recording every change costs a new voice. Its answer shows where the film is unclear and is no proof that people learn from it.

## Boundaries

- A film with generated animation or voice says so. The kit shows the AI icon of the European Union from the first to the last frame and names the makers in the credits. Keep both.
- Only the user's own voice is cloned, or a voice whose owner has agreed to this use.
- Every picture has a source and a licence that allow its use, and the credits name both.
- Signing in, paying, uploading and publishing stay with the user. Generating a voice costs credits, so generate only a settled text and say beforehand what it costs.
- One film is rendered at a time. `film` already uses two pages, and more have nearly frozen a computer.

## Verification

- `node studio/run.mjs check <film>` without a fault, in every language.
- `ffmpeg -v error -i <film>.mp4 -f null -` decodes without a message, picture and sound have the same length, and with a voice the loudness lies near -16 LUFS (`-af loudnorm=print_format=summary`). A silent film has only its quiet ground and is much softer.
- The frames of the finished file have been looked at from beginning to end.

## Output

The finished MP4 in `out/<film>/`, the spoken text, and a short report that says what was checked, what was only seen on stills, and that nobody but a person has listened to the sound.
