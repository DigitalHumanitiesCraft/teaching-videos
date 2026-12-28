# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Build skill and website from the films, and check what would go out.

    python build.py                everything
    python build.py --check        only the check

films.json lists the films. The finished MP4 files, the times of their spoken lines and the skill come from the workshop
in which the films are made (--films), which is private. Nothing there is changed. Without the workshop the list of the
films in the page is written again from films.json and everything else stays as it is.

  skill/teaching-video/       the package of tools/pack_skill.py, never edited by hand
  site/media/                 films for the web, their silent previews, poster frames, captions, the times of the spoken
                              words, the skill as a zip. Films, previews and zip are not in Git
  site/index.html             the parts between <!-- films --> and <!-- /films --> and so on, the rest is written by hand
  films.json                  the measured length of each film, as "seconds"

A film is encoded again only when its source is newer than the copy. Delete the copy after changing WEB_VIDEO.
Needs Python 3.11 and, together with the workshop, ffmpeg and ffprobe.
"""

import argparse
import array
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE, MEDIA, SKILL = ROOT / "site", ROOT / "site" / "media", ROOT / "skill" / "teaching-video"
LANGUAGES = {"en": "English", "de": "German"}
# 1600 pixels keep the small code in the pictures sharp in full screen, at about half the bytes of the source.
WEB_VIDEO = ["-vf", "scale=1600:900:flags=lanczos,fps=30", "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-pix_fmt", "yuv420p", "-g", "60", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"]  # fmt: skip

# A few seconds without sound that play on the card of a film while the pointer rests on it.
PREVIEW = 8.0
PREVIEW_VIDEO = ["-vf", "scale=640:360:flags=lanczos,fps=30", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]  # fmt: skip

# The moment that the page takes apart, and the words the labels of the picture wait for.
MOMENT = {
    "slug": "tei-letter",
    "line": "normal",
    "words": {"en": ["year", "month", "day"], "de": ["Jahr", "Monat", "Tag"]},
    "lead": 0.3,  # seconds between the jump to a word and the word
    "after": 0.7,  # seconds that the picture stays after the sentence
}

# What the page uses of the shared design. The mark and the fonts keep their licences beside them.
SHARED = re.compile(
    r"dhcraft-(tokens|components)\.css|dhcraft-copy\.js|dhcraft-mark-watercolor-128\.png|LICENSE\.md|fonts/.+"
)

BINARY = {".mp4", ".jpg", ".png", ".webp", ".woff2"}
TEXT = {".html", ".css", ".js", ".mjs", ".json", ".md", ".txt", ".py", ".vtt", ".svg", ".yml", ".toml", ""}
# What must not leave this computer, wherever it stands. The names of private projects are known to the workshop only, see
# private_names, because this file is public itself.
SECRET = re.compile(
    r"\b[a-z]:[\\/]+[\w .-]+[\\/]|[\\/]users[\\/]|obsidian|scratchpad|[\w.+-]+@[\w-]+\.[a-z]{2,}", re.IGNORECASE
)
# Notes to ourselves, which have no place in what readers get.
NOTE = re.compile(r"<!-- /?own|\boperator\b|\bTODO\b|\bFIXME\b|not judged|knowledge/", re.IGNORECASE)


def run(*command: str | Path) -> str:
    done = subprocess.run([str(c) for c in command], capture_output=True, text=True, encoding="utf-8")
    if done.returncode:
        sys.exit(f"{Path(command[0]).name} failed:\n{done.stderr.strip()[-1500:]}")
    return done.stdout


def clock(seconds: float) -> str:
    return f"{int(seconds) // 60}:{int(seconds) % 60:02d}"  # cut off, as the players of the browsers do


def film_of(data: dict, slug: str) -> dict:
    return next(film for film in data["films"] if film["slug"] == slug)


def media_names(film: dict, lang: str) -> dict[str, str]:
    stem = f"{film['slug']}-{lang}"
    return {
        "film": f"{stem}.mp4",
        "preview": f"{stem}-preview.mp4",
        "poster": f"{stem}.jpg",
        "words": f"{stem}.json",
    } | ({} if film["versions"][lang]["silent"] else {"captions": f"{stem}.vtt"})


# --- films


def workshop_folder(films: Path, slug: str, lang: str) -> Path:
    return films / "out" / (slug if lang == "en" else f"{slug}-{lang}")


def find_film(films: Path, slug: str, lang: str, name: str) -> Path:
    """The newest finished film of this name. Only out/fertig counts, a render in the folder of the film may be a draft.
    Older ones carry the number of the series in their name, "Understanding TEI 2, ..."."""
    folder = films / "out" / "fertig"
    found = [p for p in folder.glob("*.mp4") if re.sub(r" \d+,", ",", p.name) == name]
    if not found:
        sys.exit(f"{slug} ({lang}): no film {name} in {folder}")
    return max(found, key=lambda p: p.stat().st_mtime)


def spoken_lines(films: Path, slug: str, lang: str, seconds: float) -> list[dict]:
    """The lines with their times, if they belong to this very film. Another recording has another length."""
    path = workshop_folder(films, slug, lang) / "events.json"
    if not path.exists():
        return []
    events = json.loads(path.read_text(encoding="utf-8"))
    return events["lines"] if abs(events["end"] - seconds) < 0.5 else []


def plain(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFC", text).lower() if c.isalnum())


def word_times(line: dict, take: dict | None) -> list[tuple[str, float]]:
    """Every written word of a line with the second in which it is spoken.

    The recognition may hear "That's" as two words and "T E I" as three, so a written word begins with the heard word in
    which its first letter lies. A line without a recording shares its time by letters.
    """
    written = line["text"].split()
    heard = [(plain(w), a - take["start"] + line["start"]) for w, a, _ in take["words"]] if take else []
    letters = sum(len(plain(w)) for w in written) or 1
    if not heard:
        length, n, times = line["end"] - line["start"], 0, []
        for word in written:
            times.append(line["start"] + n / letters * length)
            n += len(plain(word))
        return list(zip(written, times, strict=True))
    if len(heard) == len(written):
        return [(word, at) for word, (_, at) in zip(written, heard, strict=True)]
    # Numbers are written with other letters than they are heard, so the places are compared as shares of the line.
    total, starts, n = sum(len(w) for w, _ in heard) or 1, [], 0
    for word, at in heard:
        starts.append((n / total, at))
        n += len(word)
    result, n = [], 0
    for word in written:
        share = n / letters
        result.append((word, min(starts, key=lambda s: abs(s[0] - share))[1]))
        n += len(plain(word))
    return result


def recorded(films: Path, slug: str, lang: str, lines: list[dict]) -> dict:
    """The takes of the recording these lines come from."""
    path = workshop_folder(films, slug, lang) / "takes.json"
    takes = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    for line in lines:
        take = takes.get(line["id"])
        if takes and (
            not take
            or take["text"] != line["text"]
            or abs((take["end"] - take["start"]) - (line["end"] - line["start"])) > 0.01
        ):
            sys.exit(f"{slug} ({lang}): takes.json and events.json belong to different recordings")
    return takes


def words_json(lines: list[dict], takes: dict) -> str:
    data = [
        {
            "id": line["id"],
            "start": round(line["start"], 2),
            "end": round(line["end"], 2),
            "words": [[word, round(at, 2)] for word, at in word_times(line, takes.get(line["id"]))],
        }
        for line in lines
    ]
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"


def captions(lines: list[dict], width: int = 80) -> str:
    """WebVTT. A long line is cut after a comma or full stop where there is one, and shares its time by letters."""

    def stamp(t: float) -> str:
        return f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{t % 60:06.3f}"

    cues = ["WEBVTT"]
    for line in lines:
        parts, rest = [], line["text"]
        while len(rest) > width:
            cut = max(rest.rfind(mark, width // 3, width) for mark in (", ", ". ", "? "))
            cut = cut + 1 if cut > 0 else rest.rfind(" ", 0, width)
            parts.append(rest[:cut])
            rest = rest[cut:].lstrip()
        parts.append(rest)
        at, pace = line["start"], (line["end"] - line["start"]) / sum(map(len, parts))
        for part in parts:
            cues.append(f"{stamp(at)} --> {stamp(at + len(part) * pace)}\n{html.escape(part, quote=False)}")
            at += len(part) * pace
    return "\n\n".join(cues) + "\n"


def make_media(data: dict, films: Path) -> None:
    MEDIA.mkdir(parents=True, exist_ok=True)
    for film in data["films"]:
        for lang, version in film["versions"].items():
            source = find_film(films, film["slug"], lang, version["file"])
            names = media_names(film, lang)
            target = MEDIA / names["film"]
            renewed = not target.exists() or target.stat().st_mtime < source.stat().st_mtime
            if renewed:
                print(f"encoding {target.name}")
                half = target.with_suffix(".part.mp4")
                title = f"{film['series'][lang]}: {version['title']}"
                run("ffmpeg", "-v", "error", "-y", "-i", source, *WEB_VIDEO, "-map_metadata", "-1", "-metadata", f"title={title}", "-metadata", "copyright=CC BY 4.0, Christopher Pollin, Digital Humanities Craft", half)  # fmt: skip
                half.replace(target)
            seconds = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", target))
            version["seconds"] = round(seconds, 1)
            lines = spoken_lines(films, film["slug"], lang, seconds)
            if not lines and not renewed and all((MEDIA / name).exists() for name in names.values()):
                print(
                    f"{target.name}: the workshop holds the times of another recording, poster and captions stay as they are"
                )
                continue
            poster = version["poster"]
            if isinstance(poster, str):
                ends = {line["id"]: line["end"] for line in lines}
                if poster not in ends:
                    sys.exit(
                        f"{film['slug']} ({lang}): no time for the line {poster!r} in this film. Give the poster in seconds"
                    )
                poster = ends[poster]
            run("ffmpeg", "-v", "error", "-y", "-ss", str(poster), "-i", target, "-frames:v", "1", "-vf", "scale=1280:-2", "-q:v", "4", "-map_metadata", "-1", MEDIA / names["poster"])  # fmt: skip
            if not lines:
                sys.exit(
                    f"{film['slug']} ({lang}): no times of the spoken lines for this film, so its text cannot follow"
                )
            starts = {line["id"]: line["start"] for line in lines}
            preview = MEDIA / names["preview"]
            if not preview.exists() or preview.stat().st_mtime < target.stat().st_mtime:
                run("ffmpeg", "-v", "error", "-y", "-ss", str(starts[film["preview"]] - 0.3), "-t", str(PREVIEW), "-i", target, *PREVIEW_VIDEO, "-map_metadata", "-1", preview)  # fmt: skip
            takes = {} if version["silent"] else recorded(films, film["slug"], lang, lines)
            (MEDIA / names["words"]).write_text(words_json(lines, takes), encoding="utf-8", newline="\n")
            if "captions" in names:
                (MEDIA / names["captions"]).write_text(captions(lines), encoding="utf-8", newline="\n")


# --- skill


def copy_tree(source: Path, target: Path, only: re.Pattern[str] | None = None) -> None:
    """Make target hold the same files, or those whose name fits. Single files are removed, never a folder."""
    wanted = {p.relative_to(source) for p in source.rglob("*") if p.is_file()}
    wanted = {p for p in wanted if not only or only.fullmatch(p.as_posix())}
    for old in [p for p in target.rglob("*") if p.is_file() and p.relative_to(target) not in wanted]:
        old.unlink()
    for name in wanted:
        (target / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / name, target / name)


def make_skill(films: Path) -> None:
    with tempfile.TemporaryDirectory() as folder:
        print(run(sys.executable, "-X", "utf8", films / "tools" / "pack_skill.py", folder).strip().split(" -> ")[0])
        copy_tree(Path(folder) / "teaching-video", SKILL)
    make_zip()


def make_zip() -> None:
    """The download is always the skill of this repository, so it need not be kept anywhere else."""
    MEDIA.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(MEDIA / "teaching-video.zip", "w", zipfile.ZIP_DEFLATED) as packed:
        for path in sorted(p for p in SKILL.rglob("*") if p.is_file()):
            packed.write(path, "teaching-video/" + path.relative_to(SKILL).as_posix())


# --- page


def card_html(film: dict) -> str:
    """One film in the list. Both languages stand in the page and the choice on the stage shows one of them, without a script
    as well. The link leads to the film itself, the script opens it on the stage instead."""
    only = "" if len(film["versions"]) > 1 else " only"
    parts = [f'<li class="card{only}" id="{film["slug"]}">']
    for lang, version in film["versions"].items():
        names, notes = media_names(film, lang), [clock(version["seconds"])]
        notes += ["silent"] if version["silent"] else []
        notes += [f"{LANGUAGES[lang]} only"] if only else []
        parts.append(
            f"""  <div class="version" data-lang="{lang}" data-seconds="{version["seconds"]}"{" data-silent" if version["silent"] else ""}>
    <a href="media/{names["film"]}" lang="{lang}"><span class="thumb"><img src="media/{names["poster"]}" alt="" width="1280" height="720" loading="lazy"><span class="length" lang="en">{", ".join(notes)}</span></span><span class="name">{html.escape(version["title"])}</span></a>
    <p lang="{lang}">{html.escape(version["question"])}</p>
  </div>"""
        )
    return "\n".join([*parts, "</li>"])


def stage_html(film: dict) -> str:
    """The first film of the list on the stage. What plays by itself is the passage named by "opening"."""
    lang = next(iter(film["versions"]))
    names, version = media_names(film, lang), film["versions"][lang]
    title = html.escape(version["title"])
    track = (
        f'<track kind="captions" src="media/{names["captions"]}" srclang="{lang}" label="{LANGUAGES[lang]}">'
        if "captions" in names
        else ""
    )
    first, last = film["opening"]
    return f"""<div class="screen" data-film="{film["slug"]}" data-from="{first}" data-to="{last}">
  <video controls playsinline preload="metadata" width="1600" height="900" poster="media/{names["poster"]}" src="media/{names["film"]}" aria-label="{title}">{track}</video>
</div>
<div class="follow">
  <h2 id="now">{title}</h2>
  <p id="question">{html.escape(version["question"])}</p>
  <ol class="lines" aria-label="Spoken text, choose a sentence to hear it" hidden></ol>
</div>"""


def levels(path: Path, start: float, end: float, bars: int) -> list[float]:
    """The loudest point of the voice in each of the bars, from 0 to 1."""
    rate = 8000
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", str(start), "-t", str(end - start), "-i", str(path), "-vn", "-ac", "1", "-ar", str(rate), "-f", "s16le", "-"],
        capture_output=True,
        check=True,
    ).stdout  # fmt: skip
    sound = array.array("h", raw[: len(raw) // 2 * 2])
    step = len(sound) / bars
    peaks = [max((abs(v) for v in sound[int(i * step) : int((i + 1) * step)]), default=0) for i in range(bars)]
    return [peak / (max(peaks) or 1) for peak in peaks]


def wave_html(peaks: list[float]) -> str:
    path = "".join(f"M{i} {50 - max(1.5, 46 * p):.1f}V{50 + max(1.5, 46 * p):.1f}" for i, p in enumerate(peaks))
    return f'<svg class="wave" viewBox="-0.5 0 {len(peaks)} 100" preserveAspectRatio="none" aria-hidden="true"><path d="{path}"/></svg>'


def moment_html(films: Path, seconds: dict[str, float]) -> str | None:
    """One sentence taken apart: the picture, and the words above the sound of the voice, all from the files of the film.
    None when the workshop holds the times of another recording."""
    slug, line = MOMENT["slug"], MOMENT["line"]
    pictures, scores = [], []
    for lang, cues in MOMENT["words"].items():
        lines = spoken_lines(films, slug, lang, seconds[lang])
        if not lines:
            return None
        event = next(e for e in lines if e["id"] == line)
        takes = recorded(films, slug, lang, lines)
        start, end = event["start"], event["end"] + MOMENT["after"]
        film, poster = f"media/{slug}-{lang}.mp4", f"{slug}-moment-{lang}.jpg"
        run("ffmpeg", "-v", "error", "-y", "-ss", str(event["end"]), "-i", SITE / film, "-frames:v", "1", "-vf", "scale=1280:-2", "-q:v", "4", "-map_metadata", "-1", MEDIA / poster)  # fmt: skip
        words, marks, filled = [], [], 0.0
        for word, at in word_times(event, takes[line]):
            share = (at - start) / (end - start)
            # The words that the program waits for have the upper row. Another word that follows too fast stands a little
            # further right, reckoned with the width of a letter where the line is narrowest.
            cue = word.strip(".,") in cues
            row, place = int(cue), share if cue else max(share, filled)
            marks += [f'<i style="--at: {share:.4f}"></i>'] if cue else []
            filled = filled if cue else place + 0.0078 * len(word) + 0.007
            link = f'style="--at: {place:.4f}; --row: {row}" data-at="{at:.2f}" href="{film}#t={max(start, at - MOMENT["lead"]):.2f},{end:.2f}"'
            words.append(f'<a class="{"cue" if cue else "word"}" {link}>{html.escape(word, quote=False)}</a>')
        if len(marks) != len(cues):
            sys.exit(f"{cues} are not all in the line {line} ({lang})")
        pictures.append(
            f"""    <div class="version screen" data-lang="{lang}">
      <video controls playsinline preload="none" width="1600" height="900" poster="media/{poster}" src="{film}#t={start:.2f},{end:.2f}" aria-label="The moment in the video, {LANGUAGES[lang]}"></video>
    </div>"""
        )
        scores.append(
            f"""  <div class="version score" data-lang="{lang}" data-start="{start:.2f}" data-end="{end:.2f}" data-spoken="{event["end"]:.2f}">
    <p class="words" lang="{lang}">{" ".join(words)}</p>
    <div class="sound">{wave_html(levels(SITE / film, start, end, 300))}{"".join(marks)}</div>
  </div>"""
        )
    return "\n".join(['  <div class="picture">', *pictures, "  </div>", *scores])


def make_shared(brand: Path) -> None:
    copy_tree(brand / "web", SITE / "assets" / "dhcraft", SHARED)
    for icon in ("favicon-32.png", "apple-touch-icon.png"):
        shutil.copyfile(brand / "favicon" / icon, SITE / "assets" / icon)


def share_html(data: dict) -> str:
    """What a link to the page shows in other programs. It needs the full address, so it stays empty until there is one."""
    if not data["address"]:
        return ""
    address, first = data["address"].rstrip("/") + "/", data["films"][0]
    poster = address + "media/" + media_names(first, next(iter(first["versions"])))["poster"]
    return f"""  <link rel="canonical" href="{address}">
  <meta property="og:url" content="{address}">
  <meta property="og:image" content="{poster}">
  <meta name="twitter:card" content="summary_large_image">"""


def fill(page: str, name: str, content: str) -> str:
    new, count = re.subn(
        rf"(<!-- {name} -->).*?(<!-- /{name} -->)", lambda m: f"{m[1]}\n{content}\n{m[2]}", page, flags=re.DOTALL
    )
    if count != 1:
        sys.exit(f"site/index.html: expected the part {name} once, found it {count} times")
    return new


def make_page(data: dict, films: Path | None) -> None:
    path = SITE / "index.html"
    page = fill(path.read_text(encoding="utf-8"), "films", "\n".join(map(card_html, data["films"])))
    page = fill(page, "stage", stage_html(data["films"][0]))
    if films:
        moment = moment_html(
            films, {lang: v["seconds"] for lang, v in film_of(data, MOMENT["slug"])["versions"].items()}
        )
        if moment:
            page = fill(page, "moment", moment)
        megabytes = (MEDIA / "teaching-video.zip").stat().st_size / 1e6
        page = fill(
            page,
            "download",
            f'<a class="dh-btn dh-btn--primary" href="media/teaching-video.zip" download>Download the skill</a>\n        <p>Zip, {megabytes:.1f} MB. A Letter in TEI, A Page in HTML and Predicting the Next Token are included as examples.</p>',
        )
    source = f'<li><a href="{html.escape(data["repository"])}">GitHub</a></li>' if data["repository"] else ""
    page = fill(page, "source", source)
    page = fill(page, "share", share_html(data))
    path.write_text(page, encoding="utf-8", newline="\n")


# --- check


def expected_media(data: dict) -> set[str]:
    names = {name for film in data["films"] for lang in film["versions"] for name in media_names(film, lang).values()}
    return names | {f"{MOMENT['slug']}-moment-{lang}.jpg" for lang in MOMENT["words"]} | {"teaching-video.zip"}


def private_names(films: Path) -> re.Pattern[str] | None:
    """The pattern with which the workshop checks its own package."""
    if not films.exists():
        return None
    found = re.search(
        r'^FORBIDDEN = re\.compile\(r"(.+)", re\.IGNORECASE\)',
        (films / "tools" / "pack_skill.py").read_text(encoding="utf-8"),
        re.MULTILINE,
    )
    if not found:
        sys.exit("tools/pack_skill.py of the workshop no longer names what is private, so nothing can be checked")
    return re.compile(found[1], re.IGNORECASE)


def find_leaks(name: str, text: str, for_readers: bool, private: re.Pattern[str] | None = None) -> list[str]:
    found = [f"{name}: {m[0]!r}" for pattern in (SECRET, private) if pattern for m in pattern.finditer(text)]
    if for_readers:
        found += [f"{name}: note {m[0]!r}" for m in NOTE.finditer(text)]
    return found


def zip_leaks(path: Path) -> list[str]:
    """The zip must hold the skill of this repository, file by file, which is checked where it lies unpacked."""
    with zipfile.ZipFile(path) as packed:
        inside = {name.split("/", 1)[1]: packed.read(name) for name in packed.namelist() if not name.endswith("/")}
    here = {p.relative_to(SKILL).as_posix(): p.read_bytes() for p in SKILL.rglob("*") if p.is_file()}
    return [
        f"{path.name}: {name} is not the file of the skill"
        for name in sorted(inside.keys() | here.keys())
        if inside.get(name) != here.get(name)
    ]


def check(data: dict, private: re.Pattern[str] | None) -> list[str]:
    found = []
    for path in sorted(
        p for p in ROOT.rglob("*") if p.is_file() and not {".git", ".ruff_cache", "__pycache__"} & set(p.parts)
    ):
        name, for_readers = path.relative_to(ROOT).as_posix(), path.is_relative_to(SITE) or path.is_relative_to(SKILL)
        if path.name in {"build.py", "test_build.py"}:  # they name what they look for
            continue
        if path.is_relative_to(SITE / "assets" / "dhcraft"):  # copied unchanged, only the secrets matter there
            for_readers = False
        if path.suffix in TEXT:
            found += find_leaks(name, path.read_text(encoding="utf-8"), for_readers, private)
        elif path.suffix in BINARY:
            found += [f"{name}: {m[0]!r}" for m in re.finditer(rb"[\\/]Users[\\/]", path.read_bytes())]
        elif path.suffix == ".zip":
            found += zip_leaks(path)
        else:
            found.append(f"{name}: a kind of file that nothing here checks")
        if path.suffix in {".mp3", ".wav", ".m4a", ".ogg", ".flac"}:
            found.append(f"{name}: a recording of sound")
        if path.is_relative_to(SKILL) and (path.suffix in {".png", ".mp4"} or "logo" in path.name):
            found.append(f"{name}: no logo and no film belongs into the skill")
    media = {p.name for p in MEDIA.glob("*")} if MEDIA.exists() else set()
    found += [f"site/media/{name}: belongs to no film that is shown" for name in sorted(media - expected_media(data))]
    found += [f"site/media/{name}: missing" for name in sorted(expected_media(data) - media)]
    page = "".join((SITE / name).read_text(encoding="utf-8") for name in ("index.html", "site.css", "site.js"))
    found += [
        f"site/assets/{p.name}: used nowhere" for p in (SITE / "assets").iterdir() if p.is_file() and p.name not in page
    ]
    return found


def main() -> None:
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument(
        "--films",
        type=Path,
        default=ROOT.parent / "projekt-videos",
        help="folder of the repository in which the films are made",
    )
    options.add_argument(
        "--brand",
        type=Path,
        default=ROOT.parent / "brand-assets",
        help="folder of the repository with fonts, colours and mark",
    )
    options.add_argument("--check", action="store_true", help="build nothing")
    options.add_argument("--zip", action="store_true", help="only pack the skill for the download, then check")
    args = options.parse_args()
    path = ROOT / "films.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    if args.zip:
        make_zip()
    elif args.films.exists() and not args.check:
        make_skill(args.films)
        make_media(data, args.films)
        for old in [p for p in MEDIA.iterdir() if p.name not in expected_media(data)]:
            print(f"removing {old.name}, which belongs to no film that is shown")
            old.unlink()
        make_shared(args.brand)
        make_page(data, args.films)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    elif not args.check:
        print(f"{args.films} is not here, so only the list of the films in the page is written again")
        make_page(data, None)
    private = private_names(args.films)
    found = check(data, private)
    if found:
        sys.exit("This must not go out:\n  " + "\n  ".join(found))
    size = sum(p.stat().st_size for p in MEDIA.iterdir()) / 1e6
    print(
        f"{len(data['films'])} films shown, site/media holds {size:.0f} MB, nothing found that must stay here{'' if private else ' (names of private projects not checked, the workshop is missing)'}"
    )


if __name__ == "__main__":
    main()
