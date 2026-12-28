# The spoken text

`speech.txt` holds one line per sentence or pair of short sentences.

```
# name | pause after it in seconds | text
date | 0.4 | Let's take the date. For this we use the element date.
```

The name is how the scene refers to the line. Lines that begin with `#` are ignored.

## The file for planning

For more than a sketch, write `<film>/text.md` first. It holds the question the film answers, the lines in every language, for each line one sentence on what is seen and at which word it changes, and for each statement that could be wrong the source that was read. A statement without a source is dropped. `speech.txt` is copied from it, and both stay equal.

## Length

| Kind | Words | Result |
|---|---|---|
| with a voice, English | 350 to 500 | two to three minutes |
| with a voice, German | 350 to 480 | two and a half to a little over three minutes |
| silent with captions | about 300 | two and a half minutes |
| silent with captions, short | about 165 | one and a half minutes |

A caption is shown for longer than the sentence would be spoken, so the same text makes a longer silent film. Title and credits take 12.5 seconds of each. A second question is a second film.

## Order

1. The question of this film, seen on the example. A person wants to do something or does not understand something („We want to turn this letter into a web page.“). No two films of a series open in the same way.
2. The problem that stands in the way.
3. One sentence on what the film shows.
4. The explanation, one new term at a time. The viewer sees the thing first, then hears its name, then sees it in use.
5. The whole once more, now that every part is known.
6. What has been gained, tied back to the problem from the beginning.
7. An end that stays with the case of the film. It may be a question the viewer can answer with what was shown, on a detail of the same case, and the film does not answer it. It may as well be the last statement. An invitation to think of one's own work is no ending.

Where the example comes from is said only when the question needs it, and then at that point. A viewer may see the film alone or after others, in this course or another one, and all should find it starts at once.

## Tone

- Write what a teacher says to a class while pointing at something. „We“ is the shared way, „I“ is for decisions of the speaker.
- Short main clauses, ordinary words, one thought each. Read every sentence aloud.
- Every technical term is explained in the sentence in which it first appears, by what it does here.
- A reason stands with what it explains („That's why we normalise it“).
- Say what is on the screen. A sentence without a picture is a candidate for deletion.
- Leave out greetings, announcements of what comes later, praise of the topic, rhetorical questions, rows of three for the rhythm, and sentences that sum up what was just said.
- Things do not know, want or tell anything. A person writes, reads, marks or decides.

## A second language

`speech.de.txt` holds the same lines under the same names in German. One scene serves both, because a word can stand for the word the scene waits for. With `{date}Datum` in the German line, `L.date.at('date')` answers when „Datum“ is spoken. The marks are not spoken and not shown. Every line needs a mark for each word that `scene.js` asks for, and `check <film> --lang=de` names a missing one.

Write the second text anew for its listeners. Only the order of the lines and what each one shows stay the same. A word that comes late in one language may come early in the other, so check the order of the cues within a line. Words in the picture go through `tr('start tag', 'Start-Tag')` from `/studio/lang.js`. Element names, code and quoted sources stay as they are, and a quotation the listeners cannot read gets a translation beside it.

All commands take `--lang=de`, the results go to `out/<film>-de/`, and the Python tools take the name `<film>-de`.

## Check

- Is each statement true for the example shown, and for the standard or tool in general?
- Could a beginner follow it who knows only what the film has said so far?
- Does each line contain the word at which its picture changes? The scene can only hang on words that are spoken.
- Captions longer than two rows are shown in parts, split at the end of a sentence. `check` reports a part that is too long or too short to be read.
