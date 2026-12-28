---
title: Showcase of the teaching videos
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
  name: project
  url: https://dhcraft.org/Promptotyping/templates/project.md
---

# Showcase of the teaching videos

This repository shows how and where teaching videos from code can be made, and its website has the best sample films as its core.

## For whom

People who teach and want to see such films, and people who want to make one themselves with an AI agent.

## Requirements

1. The films stand on the first screen and play there. Each names its question, length and languages.
2. One moment of a film is taken apart into picture, words and sound, from the real files.
3. A visitor can take the skill away and has a first prompt.
4. Another film needs one entry in `films.json` and one build.
5. Nothing private goes out. The build stops at paths of a computer, addresses, names of private projects, internal notes, recordings of the voice outside the films, a logo in the skill, a kind of file it does not know, and files that belong to no film.
6. The page claims nothing about learning success. No learner has been tested.

## Where each part comes from

| Part | Source | Written by |
|---|---|---|
| Skill with kit and example films | the workshop, `tools/pack_skill.py` | `build.py` |
| Films, posters, captions, lengths | finished MP4 files and times of the spoken lines in the workshop | `build.py` |
| Colours, fonts, mark, footer | `brand-assets/web/`, copied unchanged as far as the page uses it | `build.py` |
| Texts of the page, layout | `site/index.html`, `site/site.css`, `site/site.js` | by hand |

## Decisions

- **The films do not lie in Git.** Together they are about 100 MB, and a new recording or a changed title means a new file each time. Git would keep every version for good, and everybody who only wants the skill would download all of them. They are attached to a release named `films`, where a file can be replaced, and `.github/workflows/pages.yml` puts them into the website when it is published, so the page loads them from its own address. Posters and captions are small and stay in Git.
- **The web copies have 1600 x 900 pixels and 30 pictures a second.** Small code in the picture stayed sharp in a comparison of single frames, at about half the size of the finished files.
- **Captions can be switched on in the player and are off at the start.** The operator wants the picture free of captions once there is a voice. Deaf viewers and people without sound still get the spoken text. The times come from the recording.
- **Titles without the number of the series.** The pictures of some films still show a number. Whether the numbers stay is open in the workshop.
- **No page of its own for each film.** Every film has an address on the page, for example `#html-page`.

## Licence

Films, texts and the text of the skill are under CC BY 4.0, code under MIT. The mark of Digital Humanities Craft is excluded and appears on the website and in the films only. The music in the films was made with Suno and is excluded as well, because the terms of Suno (effective 3 September 2026) allow its use in public videos after an official download of a paid plan, and say nothing about passing it on under an open licence. Third-party material keeps its terms, listed in the [README](../README.md#licence-and-credits).
