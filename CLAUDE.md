# Project instructions for teaching-videos

This repository shows the teaching videos of Digital Humanities Craft and gives away the skill that makes them. It is meant to be public, so nothing private is written into it.

Read [knowledge/INDEX.md](knowledge/INDEX.md) first, then the section Open of [knowledge/journal.md](knowledge/journal.md).

## Rules

- `skill/teaching-video/`, `site/assets/dhcraft/`, `site/media/` and the parts of `site/index.html` between `<!-- name -->` and `<!-- /name -->` are written by `build.py`. Change their source, never them.
- Films, texts and the skill are changed in the workshop, not here. A film is added by one entry in `films.json` and one build.
- Which films are shown is decided by the operator.
- Text on the page stays short and claims nothing about learning success, because no learner has been tested.
- `knowledge/design.md` holds the design decisions. His feedback in his own words stands in the workshop, `knowledge/specification.md`. Read both before changing the page, and measure the page again afterwards.
- Publishing, releases and creating the remote repository lie with the operator.

## Checks

```sh
python test_build.py
python build.py --check
node --check site/site.js
python serve.py   # then look at http://localhost:8790/
```
