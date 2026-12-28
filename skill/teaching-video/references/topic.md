# A new topic

A new topic changes the example, the text and often the kind of film. The kit, the look, the tone and the checks stay. This page leads from a topic to a brief from which the text can be written.

## The brief

Write it at the top of `<film>/text.md`, a sentence or two for each point.

- **Viewers.** Who sees the film, in which courses or settings, and what they already know. Name every group, also those the film may be used for later.
- **Question.** The one thing they do not understand or cannot do yet, in words they would use themselves.
- **Afterwards.** What they can explain, decide or do that they could not before. A question at the end, if there is one, asks for this.
- **Kind.** One row of the table below.
- **Example.** What the question is shown on, and why this one.
- **Content.** The user's slides, speaker notes and scripts on this topic. The film says what they say there, and a text written without them is a draft for them to correct.
- **Evidence.** Where the statements come from, and what has to be measured, run or tried.
- **Left out.** What belongs to another film.

Settle with the user what only they can know, the viewers and the use. Propose the rest.

## The kind of film

| Kind | Example of a question | What the viewer watches | What has to be real | Model |
|---|---|---|---|---|
| Something becomes something else | How does a letter become marked-up text? How does text become a web page? | one thing changing step by step, before and after side by side | the thing itself and a valid result | `tei-letter`, `html-page` |
| How something works inside | How does an LLM continue a text? | one case running through the parts, slowly once, then as a whole | values from a real run | `llm-next-token` |
| Reading data or a figure | What does this chart show, and what does it hide? | the data turning into the figure, one reading at a time | the data set and the calculation | none yet |
| Deciding between ways | When is a table enough, when do I need a database? | one case treated in both ways, with the consequence of each | both ways carried out | none yet |

A kind without a model starts with a probe of 15 to 20 seconds. If the topic fits no row, ask what changes in front of the viewer's eyes. When nothing does, a text or a figure may teach it better than a film, and the user should hear that.

## Choosing the example

Write down two or three candidates and hold each against these questions. The best one answers all with yes.

1. Does the question arise from it by itself, or does it have to be explained why this example is used?
2. Do all groups named in the brief understand it without a further sentence? An example from one field makes the others learn that field first. A film for one field takes its example from there, a film for several takes an everyday one.
3. Is everything in it needed for the question? Names, places and history that are not needed distract and tie the film to one course.
4. Does it make the effect visible, in the size of a phone and within a few steps?
5. Can it be shown? A real source needs a licence and a statement of where it comes from. An example written for the film is allowed when the credits say so. An invented source, result or person presented as real is not.
6. Does it work in each language, or does one language have to be translated on the screen? Each language may have an example of its own with its own values.

An example does not pass from one film to the next because the picture already exists. A series that explains one object from several sides is a decision of its own, and then the object is the subject.

When a program computes what the film shows, measure the candidates before choosing. Small changes of the wording can make the effect clear or hide it. If a run was chosen among several, write that down in the evidence and do not call it typical.

## What can be reused

Look for building blocks before drawing new ones, and copy the module into the folder of the new film, so a finished film never changes.

| Block | From |
|---|---|
| A scan on a table, a sheet with code beside it, a line of the source that turns into a line of code | `tei-letter` |
| An editor and a browser window side by side, code that is typed and its result | `html-page` |
| A window with a message, text in pieces, a list with values that change, a strip on which a draw falls, a chat | `llm-next-token/parts.js`, `scene.js` |

What two films needed in the same form moves into `studio/`, and the main session does this.

## Learning from each film

A correction by the user is worth more than a rule from this text. Write it down in their words, and decide how far it reaches.

- It concerns this film. Change the film.
- It concerns this kind of film or this look. Change the model and the table above.
- It concerns every film. Change the text, scene or voice page of this skill, and look through the finished films for the same fault.

A film that is finished and accepted becomes a model when it shows a kind that had none.
