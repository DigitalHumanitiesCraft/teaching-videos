# Teaching videos from code

Short teaching videos in English and German that answer one question with one example. An AI agent wrote the programs that draw them, and the pictures move with the spoken words. This repository holds the skill with which an agent makes such videos, three of the films as examples with text and code, and the website that shows the films.

Watch the films at https://dhcraft.org/teaching-videos/.

## Make a video

1. Download this repository (green button „Code“, „Download ZIP“) and unpack it.
2. Start your AI agent in the unpacked folder, for example [Claude Code](https://claude.com/claude-code), and ask it to install the skill `skill/teaching-video/` and the programs it needs. By hand, copy that folder to `.claude/skills/` in your home folder.
3. Tell the agent what you want to explain and to whom, for example „Make a teaching video for first-year nursing students that explains why a mean can mislead“.
4. The agent proposes the spoken text. Correct it, then it draws the film and shows it with captions. A voice is optional. You read the text aloud, or the agent has it spoken by a clone of your voice in ElevenLabs, directly through the ElevenLabs plugin for Claude Code. The steps stand in [voice.md](skill/teaching-video/references/voice.md).

**What you need.** An AI agent that can run programs on your computer, Node.js 20.11 or newer, `ffmpeg`, and Python with `numpy` and `scipy`. The agent installs what is missing and asks before it downloads anything. Agent and voice service have prices of their own.

**Where it has run.** Only on Windows with an NVIDIA graphics card. There is a path for other computers, which nobody has tried yet.

## What lies where

| Path | Content |
|---|---|
| `skill/teaching-video/` | The skill with procedure, programs and three example films ([README](skill/teaching-video/README.md)) |
| `site/` | The website. The films are too large for Git and are attached to the release `films` |
| `films.json`, `build.py`, `test_build.py`, `serve.py` | The list of the films, and the programs that build, check and show the website |
| `knowledge/` | Purpose, design and [maintenance](knowledge/maintenance.md) of this repository |

## Licence and credits

| Content | Terms |
|---|---|
| Code | MIT, see [LICENSE](LICENSE) |
| Films with their pictures, captions and texts, text of the skill, of the website and of this repository | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), Christopher Pollin, Digital Humanities Craft |
| Letters by Stefan Zweig to Anna Meingast | CC BY 4.0, Literaturarchiv Salzburg, [Stefan Zweig Digital](https://stefanzweig.digital). `letter.jpg` is the published photograph, the other sheets were cut out and made smaller |
| Fonts Sora, Instrument Sans and IBM Plex Mono | SIL Open Font License 1.1, texts beside the files |
| Round AI sign | [icon of the European Commission](https://digital-strategy.ec.europa.eu/en/policies/eu-icons-labelling-ai-generated-content) for labelling AI content, unchanged |
| Logo of Digital Humanities Craft | excluded. It stands on the website and in the films and is not part of the skill |
| Music in title and credits of the films | made with Suno, excluded from CC BY 4.0. It is part of the films only and not of the skill |
| Voice in the films | an AI clone of Christopher Pollin’s voice, made with ElevenLabs. The films may be reused, the clone itself is not given away |

Each film names its further sources in its credits. Films, skill and website were made with Claude Opus 5.6 in Claude Code.
