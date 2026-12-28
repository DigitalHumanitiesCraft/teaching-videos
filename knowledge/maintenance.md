---
title: Maintenance of page and films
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

# Maintenance of page and films

This document says how the page is shown, changed and published. Purpose and decisions stand in [project](project.md), the form of the page in [design](design.md).

## Show the page on your computer

```sh
gh release download films --dir site/media
python build.py --zip
python serve.py
```

Then open http://localhost:8790/. Without the first command the page shows pictures and texts, and the films do not play. The second packs the skill for the download.

## Add a film

The films are made in another repository, the workshop, which is private because it holds drafts. Whoever has it beside this one adds an entry to `films.json` and runs `python build.py`.

```json
{
  "slug": "html-page",
  "series": { "en": "Web Development" },
  "preview": "alles",
  "versions": {
    "en": {
      "title": "A Page in HTML",
      "question": "How does the text of a letter become a web page?",
      "file": "Web Development, A Page in HTML.mp4",
      "poster": "blau",
      "silent": false
    }
  }
}
```

`poster` is the name of a spoken line, whose last moment becomes the picture before the film starts, or a number of seconds. `preview` names the line at which the short moving picture in the list begins, and `opening`, only in the first film, the first and last line that the page plays by itself without sound. `silent` marks a film without a voice, whose captions are part of the picture. The build takes only finished films, from `out/fertig/` of the workshop. It measures the length and writes it into the entry as `seconds`.

Without the workshop, `python build.py` writes the list of the films in the page again from `films.json`, for example after a changed question. To show films of your own, put `<slug>-<language>.mp4`, a picture `.jpg`, captions `.vtt` and the words with their times `.json` of the same name and a short `<slug>-<language>-preview.mp4` into `site/media/` and add the entry with `seconds`.

## Publish

The order matters, because the workflow needs the films before its first run.

1. The repository is public, and under Settings, Pages the source is „GitHub Actions“.
2. The address of the repository stands in `films.json` as `repository`, that of the page as `address`. The footer then links the source, and a link to the page shows a picture in other programs.
3. A release with the tag `films` holds the MP4 files of `site/media/` and nothing else. The zip is packed from `skill/` when the page is published. Pictures, captions and times are in Git already, and `gh release download` stops at a file that exists.
4. The workflow „Deploy Pages“ is started by hand on `main`, later by every push to `main`. After replacing a film in the release it is started by hand again.
