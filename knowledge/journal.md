---
title: Journal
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
  name: journal
  url: https://dhcraft.org/Promptotyping/templates/journal.md
---

# Journal

## Open

For the operator:

- Which further films are shown, once they have the new German voice.
- Whether captions that can be switched on fit his wish for a picture without captions.

For the next session:

- Replace the four English films in the release `films` by the new ones, whose titles have no number and whose credits name the music. The operator releases them. The German ones follow with the new voice.
- Safari, Firefox, a real phone and a screen reader have not been tried.
- No learner has been tested.
- Nobody has installed the skill on a computer without its programs.
- No whole film has been spoken through the ElevenLabs plugin yet, only one sentence.

## Entries

### 2026-12-28 Kit slimmed

- Trigger: the operator asked what is overbuilt or doubled and wants it removed.
- Found: half of the engine served a second kind of film with two styles, which no film uses.
- Changed: one look in `look.js` takes the place of `styles.js` and `types.js`, the fields `type` and `style` of a film are gone, and the titles have no number. The faster drawing of pictures in many strips is in the package now. A film made with the older kit works on, because the two fields are ignored.
- Evidence: in the workshop, pictures of all films had the same checksums before and after. The package alone, in a folder of its own, ran `check` for its three films in both languages without a fault.

### 2026-12-28 The voice through the ElevenLabs plugin

- Trigger: the operator installed and signed in to the plugin and wants it documented as part of the workflow.
- Found: one accepted sentence was generated, fetched and recognised word for word. A version costs about half a credit per character. The plugin has no setting for the strength of a professional clone and does not take recordings for a new one.
- Changed: voice.md of the skill describes the plugin beside the two older ways, README of repository and skill name it. The package also takes over the newer kit, which names the music in the credits, stops a render that stands still for a minute, and joins a new sound only with pictures of the same times.
- Evidence: the package unpacked in an empty folder, `check tei-letter` in both languages without a fault.

### 2026-12-28 Published

- Changed: repository public, films attached to the release `films`, page published by the workflow. The first run failed, because the push came before the release, and the second one published the page.
- Corrected: the music in title and credits had not been named. It is now named and excluded from CC BY 4.0, see [project](project.md#licence). The credits inside the films do not name it yet.
- Evidence: all checks of the page in Chrome repeated on the public address, the zip unpacked, and CLAUDE.md, AGENTS.md and knowledge/ answer with 404 there.

### 2026-12-28 Skill tried on another topic

- Trigger: before the release an agent made a film with the packed skill alone, a silent one of 85 seconds on why a mean can mislead, for nursing students.
- Found: it worked from the brief to the finished file. The skill promised more of `check` than it does for a drawn scene, asked for the loudness of a voice in a silent film, and named no model for a figure and no command for looking at the finished frames.
- Changed: skill, references, brand.js and README of the skill, in the workshop.
- Open: the installation was not tried, because the programs were already on the computer. Nor were a recording, macOS and Linux.

### 2026-12-28 Release of page and repository decided

- Trigger: the operator agreed to publish page, repository and the four films.
- Decided: the photograph of the letter is shown under CC BY 4.0, Literaturarchiv Salzburg, as its publication on Stefan Zweig Digital states. The metadata inside the image file say „© Fotohof Archiv“, and the operator agreed to follow the published licence.
- Decided: the public history begins with one clean commit. The versions before it were working states on one computer.

### 2026-12-28 Page thinned out after three reviews

- Trigger: the operator finds the page good and still too dense, and wants doubled things removed and page, code and repository reviewed.
- Found: three reviewers named buttons over the picture, the code block that readers skip, two choices of the language, steps that assume knowledge of agents, and faults in the script, for example a play button that was forgotten while the text was loading.
- Decided: one grid, one choice of the language, buttons beside the picture, no code, five steps that begin with the agent. Reasons in design.md.
- Changed: site/, build.py with a check for unknown kinds of files and for the content of the zip, only the needed shared files, the workflow packs the zip itself and no longer starts from a release, because it would then have published the state of the tag.
- Open: the density profile `page` is still exceeded in text styles and text elements. Safari, Firefox, a real phone and a screen reader have not been tried.
- Evidence: test_build.py, build.py, and a run through the page in Chrome with slow and missing files, pointer, keyboard, reduced motion, without JavaScript and at widths from 320 to 1920 px.

### 2026-12-28 Page rebuilt around a stage

- Trigger: the operator likes the page and wants it visually better.
- Decided: one stage with the spoken text running beside the film, a list with moving previews below it, the moment with words above the real sound in both languages, four illustrated steps. Reasons in design.md.
- Found: a first reader saw the button covering the labels of the moment. It now stands clear of them, and rows of the code are tied to the sound by colour. The same reader stumbled over TEI, LLM, HTML and the names of the programs, which stay, because the first three are the subjects of the films and the others are needed for the installation.
- Open: the density profile `page` is exceeded, see design.md.
- Evidence: test_build.py, and a run through the page in Chrome with pointer, keyboard, reduced motion and without JavaScript at widths from 320 to 1920 px.

### 2026-12-28 Repository and page built

- Trigger: the operator's wish for a repository of its own with a website around the sample films.
- Built: skill from the package of the workshop, page, build with check, local server that can jump within a film. Two readers saw the page for the first time, and what the first one misread was changed before the second. Nothing committed, nothing published.
- Rejected: films in Git ([project](project.md#decisions)), a cut-out clip for the moment, a stage with a list of films ([design](design.md#decisions)).
