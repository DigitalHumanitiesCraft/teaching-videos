"""Measure what the film shows: tokens, probabilities and drawn runs of an open LLM, for the message in each language.

    python -X utf8 llm-next-token/measure.py <address of a llama-server> <name of the model>

The server is started beforehand, for example with llama-server -m <model.gguf> --port 8099 -c 4096. The result goes to
llm-next-token/run.json, which the scene reads. Each step asks for one token and all its rivals, and the draw is made here
with a fixed seed, so that the picture can show where it fell.
"""
import json
import math
import random
import sys
import urllib.request
from pathlib import Path

BASE, NAME = sys.argv[1].rstrip("/"), sys.argv[2]
# The message, a sentence that rules a day out, a sentence that names one, and a question for the chat.
MESSAGE = {
    "de": ("Hallo zusammen, unsere Besprechung am Montag fällt leider aus.", " Wir treffen uns stattdessen am", " Am Dienstag bin ich auf einer Tagung.", " Am Freitag haben alle Zeit.", "Wie heißt die Hauptstadt von Österreich?"),
    "en": ("Hi everyone, our lunchtime meeting on Monday is cancelled.", " We will meet on", " On Tuesday I am at a conference.", " Everyone is free on Friday.", "What is the capital of France?"),
}
SHOWN, SHARE = 10, 0.7
# Seeds of the two runs and their set length. They were chosen by hand among the seeds 1 to 24, because these runs add a
# time or a place nobody named and are at the end of a sentence at this length.
RUNS = {"de": (7, 6, 16), "en": (13, 5, 11)}


def ask(path, **body):
    request = urllib.request.Request(BASE + path, json.dumps(body).encode(), {"content-type": "application/json"})
    return json.loads(urllib.request.urlopen(request, timeout=600).read())


def following(tokens, wide=500):
    """The most likely next tokens with their probabilities at temperature 1."""
    out = ask("/completion", prompt=tokens, n_predict=1, n_probs=wide, temperature=-1, top_k=0, top_p=1, min_p=0, cache_prompt=True)["completion_probabilities"][0]
    return [{"id": t["id"], "text": t["token"], "p": math.exp(t["logprob"])} for t in out["top_logprobs"]]


def tokens_of(text):
    return ask("/tokenize", content=text, add_special=True, with_pieces=True)["tokens"]


def ids_of(tokens):
    return [t["id"] for t in tokens]


def run(seed, start, limit):
    draw, ids, steps = random.Random(seed), list(start), []
    for _ in range(limit):
        top = following(ids)
        if sum(t["p"] for t in top) < SHARE:
            top = following(ids, 40000)
        # Programs draw among the most likely tokens only. Here these are the ones that together reach SHARE.
        few, low = [], 0
        for t in top:
            few.append(t)
            low += t["p"]
            if low >= SHARE:
                break
        else:
            raise SystemExit(f"40000 tokens do not reach {SHARE}")
        at, low = draw.random() * low, 0
        for rank, t in enumerate(few):
            low += t["p"]
            if low > at:
                break
        steps.append({"drawn": t, "rank": rank + 1, "at": at, "among": len(few), "top": top[:SHOWN], "rest": 1 - sum(x["p"] for x in top[:SHOWN])})
        ids.append(t["id"])
        if t["id"] in ENDS:
            break
    return {"seed": seed, "text": "".join(s["drawn"]["text"] for s in steps), "ended": ids[-1] in ENDS, "steps": steps}


def measure(seeds, first_part, last_part, ruled_out, named, question):
    context = {"message": first_part + last_part, "ruled out": first_part + ruled_out + last_part, "named": first_part + named + last_part}
    tokens = {k: tokens_of(v) for k, v in context.items()}
    ids = ids_of(tokens["message"])
    top = following(ids)[:SHOWN]
    after = {}
    for k, v in tokens.items():
        p = {t["id"]: t["p"] for t in following(ids_of(v), 40000)}
        after[k] = {"same tokens": [p.get(t["id"], 0) for t in top], "top": following(ids_of(v))[:SHOWN]}
    one, two = (run(seed, ids, seeds[2]) for seed in seeds[:2])
    if one["steps"][0]["rank"] == two["steps"][0]["rank"]:
        raise SystemExit("the two runs have to part at the first token")
    asked = ask("/apply-template", messages=[{"role": "user", "content": question}], chat_template_kwargs={"enable_thinking": False})["prompt"]
    before = ask("/tokenize", content=asked, add_special=True, parse_special=True, with_pieces=True)["tokens"]
    random.seed(1)
    hundred = random.choices(range(1, SHOWN + 1), [t["p"] for t in top], k=100)
    return {"context": context, "tokens": tokens, "after": after, "runs": [one, two], "named run": run(1, ids_of(tokens["named"]), 1),
            "chat": {"question": question, "tokens": before, "run": run(1, ids_of(before), 40)}, "hundred draws by rank": {n: hundred.count(n) for n in range(1, SHOWN + 1)}}


about = json.loads(urllib.request.urlopen(BASE + "/v1/models").read())["data"][0]["meta"]
pieces = [ask("/tokenize", content=mark, add_special=False, parse_special=True)["tokens"] for mark in ("</s>", "<eos>", "<|endoftext|>", "<|im_end|>")]
ENDS = {p[0] for p in pieces if len(p) == 1}  # a mark this LLM does not know falls into several tokens
result = {"model": NAME, "vocabulary": about["n_vocab"], "share": SHARE} | {language: measure(RUNS[language], *parts) for language, parts in MESSAGE.items()}
Path(__file__).with_name("run.json").write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
print(NAME, "vocabulary", result["vocabulary"], "ends", ENDS)
for language in MESSAGE:
    r = result[language]
    for v in r["tokens"].values():
        print("|".join(t["piece"] if isinstance(t["piece"], str) else "?" for t in v))
    names = [t["text"] for t in r["after"]["message"]["top"]]
    for k, v in r["after"].items():
        print(k, [(n, round(100 * p, 1)) for n, p in zip(names, v["same tokens"], strict=True)])
    for x in (*r["runs"], r["named run"], r["chat"]["run"]):
        print(x["seed"], x["ended"], [(s["rank"], s["among"]) for s in x["steps"]][:6], repr(x["text"]))
    print("hundred", r["hundred draws by rank"])
