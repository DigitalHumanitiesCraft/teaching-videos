---
title: Design of the page
project:
  name: teaching-videos
  repository: https://github.com/DigitalHumanitiesCraft/teaching-videos
method:
  name: Promptotyping
  url: https://dhcraft.org/Promptotyping/
status: active
created: 2026-12-28
updated: 2026-12-28
language: en
authors: [Christopher Pollin]
generated-with: Claude Code (Claude Opus 5.6)
template:
  name: design
  url: https://dhcraft.org/Promptotyping/templates/design.md
---

# Design of the page

This document holds the plan of the page, the reasons for its form and the feedback of the operator. Colours, type and shared parts follow `web/design.md` in the repository `brand-assets`.

## Plan

One page without subpages, because everything is taken in within a few minutes. Readers are people who teach. They choose and watch a film, see how such a film works, and take the skill away. The question of the first view is „What is this, and what can I watch here?“

| Part, in order | Purpose | Main element |
|---|---|---|
| Stage | watch a film and read along | one large picture, beside it title, question, the button and the spoken text, in which the word being heard is marked |
| List of the other films | compare and choose | pictures with length, title and question. The film on the stage is not repeated here |
| How it works | understand that the picture follows the voice | the moment, beside it two sentences and its button, below both the words at their times above the sound of the voice |
| Make your own video | take the skill away and begin | five steps, beside them the download with what the computer needs |
| Licence and credits | reuse correctly | the footer, the only place where they stand |

- Main figure: the film on the stage. The site is a showcase and no method site, so the fixed order of seven parts in the shared design document does not apply.
- Budget: at most two sentences before the main element of a part.
- Rows at 1280 px: header, title with sentence, stage, list. The stage begins within 260 px, and the pictures of the list lie in the first screen.
- Phone: the same order in one column. Nothing is left out. The explanation of the moment and its button stand above its picture, and the download below the steps, which mention it.
- Shown to people: title, question, length, language, spoken text, and that a film is silent. Kept out: file names, series numbers, dates, state of acceptance.
- States: a film without a voice says „silent video“ on its play button. A film in one language says „English only“ in the list. With reduced motion nothing moves by itself. Without JavaScript the player of the browser, the choice of the language and the links to the moment work.
- Profile of the density check: `page`, fixed for the first version, which met it. The version with the stage exceeds it in text styles and text elements, because the spoken text stands in the first screen and its words have three states. It meets the profile `work`. Whether that profile fits is a question for the operator, not a passed check.

## Decisions

- One stage with the text beside the picture replaces a player at the place of every film. The first version had rejected a stage because it shows one question at a time. The questions now stand in the list directly below it. The gain is that a visitor sees within seconds what is special about these films, because word and picture move together.
- The stage opens with the beginning of the first film, muted and in motion, with a button that stops it. The large button starts the film from the beginning with sound, and pauses it later.
- A click on a sentence jumps to it. A change of the language keeps the place in the film, because both versions have the same lines.
- Only the line being spoken is divided into its words. The times come from the recognition of the recording, those of a silent film are reckoned.
- After the start the player of the browser takes over, with full screen, captions and keyboard. Only one film plays at a time. The moment has only its own button, because the controls of the browser would cover the labels it is about.
- The moment is played from the film itself, in both languages. A word jumps to its place and lights up when it is spoken. Orange lines in the sound show where the three words begin.
- The moment is „year, month and day“ from `tei-letter`, because three labels answer to three words. An earlier version also showed the code of the scene. It is gone, because the section was too dense and readers without programming skipped it.
- One choice of the language stands above the stage and holds for the whole page. An earlier version repeated it at the moment.
- The page is light only and has no switch for a dark scheme, because the pictures of the films are light. The stage alone is dark, so that the picture stands out.
- Every part has the same two columns, two thirds and one third, so that what stands on the right begins on the same line down the page. Buttons stand beside the picture and never on it, except the small one that stops the preview.
- More space between the parts and no statement twice came from the operator's wish for a page that is less dense. Three reviewers then read page, code and use, and their findings shaped this version.
- The agent installs the skill and its programs. The steps first named the folder for skills, and a reader without programming would have stopped there.
- The needs stand beside the steps, so that nobody downloads first and learns afterwards that the computer is not suited. A reader who saw the page for the first time pointed this out, and that the page has to say what an AI agent is, who installs what, and what TEI stands for.
