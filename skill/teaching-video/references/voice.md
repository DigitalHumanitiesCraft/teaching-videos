# The voice

A film is finished without a voice first. The recording then replaces the estimated times by those of the spoken words.

## Getting a recording

The voice is the user's own, read aloud or generated with a clone, for example in ElevenLabs. Either way it is one recording of the whole text in the order of `speech.txt`, as MP3 or WAV.

For ElevenLabs these settings worked with the model Eleven v4: stability 50, similarity 75, the text pasted in one piece with an empty line between paragraphs. One credit per character was charged and two versions came back. Compare both before generating again. A clone made from English speech also read German well. Prices and models change, so read the page before stating a cost.

The text to paste is written by a tool, which spells terms as they are spoken and takes out quotation marks, because a voice may stop at them.

```sh
python -X utf8 tools/voice_text.py <film> <names of the lines that begin a paragraph>
```

The spellings stand in `tools/spoken.json`, for every language and for single ones, for example „pers name“ for `persName`. The result is `<film>/elevenlabs.txt`, for German `elevenlabs.de.txt`. `speech.txt` keeps the correct spelling.

There are three ways to the recording, and the cut is the same for all of them. The user reads the text or generates it on their own, the agent calls the plugin of ElevenLabs, or it works in the user's browser.

### With the plugin of ElevenLabs

The plugin gives an agent in Claude Code the tools of ElevenLabs. It is optional. The user runs these commands or agrees to them, and confirms the sign-in in the browser. The last command needs a real terminal.

```sh
claude plugin marketplace add elevenlabs/plugin
claude plugin install elevenlabs@elevenlabs
claude mcp login plugin:elevenlabs:elevenlabs
```

Tell the user before the sign-in that it asks for more than speech, among other things for the members of the workspace and for advertisements. A film needs only these steps.

1. `voices_list_mine` names the user's own voices with their `voice_id`, and `account_get_usage` the credits that are left. Take only a voice the user has chosen.
2. `creative_generate_speech` with the accepted text of `elevenlabs.txt`, `model_id` `eleven_v4` and `estimate_only` true returns the price. Tell the user the price and wait for a yes. One version cost about half a credit per character. The estimate already creates a flow, so pass its `flow_id` on.
3. The same call without `estimate_only` generates. It makes two versions unless `generations_count` says otherwise. Never call it again because an answer is missing, since every call is charged.
4. `creative_get_flow_run_status` says when the versions are ready, and `creative_get_generations` returns an address for each file. Save them beside the other recordings, outside Git, and never write the addresses down, because they give access to the file.
5. Compare and cut them as below.

One sentence has been spoken, fetched and recognised word for word in this way, and no whole film yet. The file had 128 kbit/s, while the page gave 192. For Eleven v4 the plugin offers stability and similarity. The setting Clone strength of a professional clone is not among them, so a voice that needs it is generated on the page. A new clone is made on the page as well, by the user.

### In the browser

If the session can use the user's browser and the user has asked for it, it may paste the accepted text, generate and download there. Signing in and buying credits stay with the user. Leave the page alone until both versions can be downloaded. Text typed during the generation cut a recording off, and two downloads in quick succession gave the same version twice. A version can also stop in the middle without any message, so compare the length of the files with the text. When the beginning is right, generate only the missing paragraphs and add them with `--lines`.

## Cutting it

```sh
uv run --no-project --with faster-whisper --with numpy python -X utf8 tools/recording.py <film> <recording.mp3> --language=en
```

For German add `-de` to the name of the film and use `--language=de`. The tool listens to the recording, cuts it into the lines of `speech.txt` and writes `out/<film>/takes.json` with the time of every word. The speech recognition has about 1.6 GB and comes from Hugging Face. It is only fetched with the environment variable `DOWNLOAD=1`, so ask first.

With two versions, compare first and take the calmer one with every word right. This changes nothing in the film.

```sh
... tools/recording.py <film> <version 1> <version 2> --language=en --compare
```

Read what it prints.

- The score of a line is 1.00 when every word was recognised. Below that the differing words are listed.
- A term the recognition writes differently or splits goes into `tools/aliases.json`, `same` for another spelling, `join` for words that belong together. Then run the tool again. Without this the cut can lose the second half of a term.
- A word that was really spoken wrongly needs a new recording of the text.
- The recognition also makes mistakes of its own, such as a word heard twice. Listen or look at the length of the sound at this place before generating again.
- A changed `speech.txt` no longer fits the old recording, and the film refuses to start until it is cut again.

## The pace

About 190 to 200 words a minute was accepted in English and about 180 in German. `--compare` prints the pace of each line. A version that is right but too fast can be slowed by up to a tenth before it is cut, which costs nothing. The user should hear this one with particular care.

```sh
ffmpeg -i <recording.mp3> -af "rubberband=tempo=0.91:formant=preserved:pitchq=quality" <slower.wav>
```

## Speaking single lines again

When only a few sentences change, generate these alone, with one or two sentences around them so that the tone fits, and take only their lines from the new recording. The others keep their sound.

```sh
... tools/recording.py <film> <new recording> --language=en --lines letter,question
```

Several films can share one such recording, one paragraph for each. Compare the loudness of the new lines with the rest. About two decibels were no greater than the difference between lines of one recording.

## After the cut

Run `check` and `stills` again, because all times have moved, and render. A faster voice can leave too little time for a movement, and `check` names the place. `--silent` still shows the version without a voice.

No agent can hear whether a voice sounds natural or a word is stressed wrongly. Ask the user to listen to the whole film.
