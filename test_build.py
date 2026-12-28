"""Checks of build.py that need no film: python test_build.py"""

import copy
import json
import re

import build

FILMS = json.loads((build.ROOT / "films.json").read_text(encoding="utf-8"))
FILM = next(f for f in FILMS["films"] if f["slug"] == "html-page")


def test_silent_film_says_so_and_has_no_track() -> None:
    film = copy.deepcopy(FILM)
    film["versions"]["en"]["silent"] = True
    page = build.stage_html({**film, "opening": ["a", "b"]})
    assert ", silent" in build.card_html(film) and "html-page-en.vtt" not in page
    assert "html-page-en.vtt" not in build.expected_media({"films": [film]})


def test_one_language_offers_no_choice() -> None:
    film = copy.deepcopy(FILM)
    del film["versions"]["de"]
    page = build.card_html(film)
    assert 'class="card only"' in page and "English only" in page


def test_shared_link_needs_an_address() -> None:
    assert build.share_html({"address": None, "films": [FILM]}) == ""
    assert "https://example.org/x/media/html-page-en.jpg" in build.share_html(
        {"address": "https://example.org/x", "films": [FILM]}
    )


def test_only_the_needed_shared_files_are_served() -> None:
    assert build.SHARED.fullmatch("fonts/OFL-Sora.txt") and not build.SHARED.fullmatch("specimen.html")


def test_private_things_are_found() -> None:
    for text in ("C:/Users/me/film", r"D:\films\one.mp4", "someone@example.org"):
        assert build.find_leaks("x", text, False), text
    assert build.find_leaks("x", "The Secret Project", False, re.compile("secret project", re.IGNORECASE))
    assert build.find_leaks("x", "the operator has not judged it", True)
    assert not build.find_leaks("x", r"https://dhcraft.org/imprint/ and 16:9 and I:\s+(-?[\d.]+)/", True)


def test_words_get_the_time_at_which_they_are_heard() -> None:
    line = {"id": "a", "text": "That's TEI, we normalise it.", "start": 10.0, "end": 13.0}
    heard = [["that", 1.0, 1.2], ["s", 1.2, 1.3], ["t", 1.4, 1.5], ["e", 1.5, 1.6], ["i", 1.6, 1.8], ["we", 2.0, 2.2], ["normalise", 2.2, 2.9], ["it", 2.9, 3.0]]  # fmt: skip
    times = build.word_times(line, {"start": 1.0, "words": heard})
    assert [w for w, _ in times] == line["text"].split()
    assert [round(t, 2) for _, t in times] == [10.0, 10.4, 11.0, 11.2, 11.9]
    silent = [t for _, t in build.word_times(line, None)]
    assert silent[0] == 10.0 and silent == sorted(silent) and silent[-1] < 13.0


def test_captions_keep_words_and_order() -> None:
    text = "If we want to find all the letters he wrote in Nice, we first have to record in the text which word is a place and which is a date <b>."
    cues = build.captions([{"text": text, "start": 14.1, "end": 21.4}])
    words = " ".join(row for row in cues.split("\n") if row and "-->" not in row and row != "WEBVTT")
    assert words == text.replace("<", "&lt;").replace(">", "&gt;")
    assert "00:00:14.100 -->" in cues and "--> 00:00:21.400" in cues


if __name__ == "__main__":
    for name, test in list(globals().items()):
        if name.startswith("test_"):
            test()
            print("ok  ", name)
