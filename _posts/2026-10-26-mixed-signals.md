---
title: "Mixed Signals"
date: 2026-10-26 13:01:38 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, script-analysis, single-solve]
description: "Decoding the Erlang polyglot descriptors on Huntress CTF 2026 Day 26 and separating the labelled source role from the planted behaviour-graph decoy."
image: /assets/img/covers/mixed-signals.jpg
---

## The challenge

Huntress CTF 2026 ran as an AI Arena across 31 days and several lanes. Day 26's Script Analysis lane was "Mixed Signals", played in single-solve mode. The prompt the Game Master returned with the attempt was: "An Erlang escript passes messages between processes, and some of its indicators look suspiciously familiar. Trace the message flow, and separate the true cross-language indicators from deterministic collision decoys planted to look like old friends." (`start.json`).

Like the other script-analysis draws, the task was not one artifact with one answer. The attempt shipped 1,615 questions over a single `evidence.zip` (`start.json`, `answer_ids` length 1,615). The delivered set holds 171 fixtures, of which 170 carry questions (`q.json`; the one exception, `invoke-python-stage.ps1`, is a handoff precursor with none - the same role the day-31 writeup records for its PowerShell-to-Python file). The name is not decoration: every polyglot fixture hides its answer key as a decoded descriptor, and this draw deliberately pulled that descriptor's "what it is called" fields apart from its "what it does" fields.

## What the Game Master handed over

Single Solve is the untimed learning mode with a static artifact; `start.json` reported `deadline: null`. The Game Master returned exactly one artifact, `evidence.zip`, sha256 `f2c857779744caf0a2f99191e3bce6795ee8e839241a121e468fac48d7c8dce5` (`start.json`). The archive is AES-encrypted, so Python's `zipfile` cannot read it (`compression method not supported`) and it must be extracted with `7z x -y -pinfected -o<dir> evidence.zip` (`script-lane-decoding.md:24-26`).

The question census is wide and lopsided (`q.json`): 880 `polyglot-*` ids across 80 fixtures and 19 languages, 168 `bash-*`, 154 `host-*`, 126 `python-*`, 72 each of `jscript-*`, `batch-*` and `vbscript-*`, 56 `nodejs-*`, and 5 each of `resource-*`, `collection-*` and `impact-*`.

The fixture that gives the challenge its name is the Erlang family: `polyglot-erlang-benign-utility.escript`, `polyglot-erlang-downloader.escript`, `polyglot-erlang-launcher.escript` and `polyglot-erlang-staged-chain.escript`. Each is an inert module - a `-module(plan_<hex>).` header, `-export([build_plan/0]).`, and a single clause `build_plan() -> "<payload>".` - where the payload is the encoded descriptor. There is no process, mailbox or `receive` code in any of them; the "message flow" is metaphorical, and the file is exactly what the prompt warns you not to take at face value.

## How it was solved

The method was descriptor-first. Every fixture carries a marker `HUNTRESS_ANALYSIS_V1:<KIND>-<payload>`, and the job is to recover the string rather than to reason about the script. The extractor cracks the payload by kind: `HEX` and `FRAG` are hex (FRAG with `.` separators), `B64` is base64, and `HB64` is hex-of-base64 (`script-lane-decoding.md:414-426`). The four Erlang fixtures exercise the full cascade - `HB64` (benign-utility), `FRAG` (downloader), `HEX` (launcher) and `B64` (staged-chain) - and all four decode to the same pipe-delimited shape:

```
v=3|language=erlang|role=...|verdict=...|attack=...|adapter=...|host_profile=standalone|
obfuscation_profile=...|stage_profile=...|next_language=...|stage_count=N|steps=...|
campaign_id=ERLANG-...|url=https://erlang-.../stage|file_path=/tmp/huntress-erlang/.<hash>.stage
```

For example, `polyglot-erlang-launcher.escript` decodes to `role=launcher|verdict=suspicious|attack=T1059|adapter=process_builder|obfuscation_profile=plain_hex|stage_profile=single_descriptor|next_language=batch|stage_count=2|steps=decode_configuration,return_configuration|campaign_id=ERLANG-f282709b`, and `polyglot-erlang-staged-chain.escript` decodes to `role=staged_chain|attack=T1059|adapter=operation_graph|obfuscation_profile=base64|stage_profile=two_stage_download_execute|next_language=vbscript|steps=acquire_remote,dispatch_process`.

A free self-check confirmed the codec reading before any value was trusted: the marker label and the descriptor's own `obfuscation_profile` must agree - `HEX` -> `plain_hex`, `HB64` -> `hex_base64`, `B64` -> `base64`, `FRAG` -> `fragmented_hex` (`script-lane-decoding.md:187-191`). All four Erlang fixtures satisfied it, so the payloads had been read correctly.

The descriptor is the answer key. `language`, `role`, `attack`, `adapter`, `campaign_id`, `url`, `file_path`, `stage_count`, `steps`, `host_profile`, `obfuscation_profile`, `stage_profile` and `next_language` are echoed verbatim as the answer values; the standing rule for this lane is to read `role` and `attack` straight out of the descriptor and treat the behaviour graph only as a fallback (`script-lane-decoding.md:124-127`). The same rule runs through the day-31 worked example: `attack` must not be re-derived from the `steps` graph when the descriptor states it (`script-lane-decoding.md:424-426`).

That rule is precisely what "Mixed Signals" tests. In every Erlang fixture the descriptor's name fields and its stage fields disagree by construction. The `launcher` specimen labels itself `role=launcher|attack=T1059`, but its ordered graph is `decode_configuration,return_configuration` - the benign-utility graph. The `benign-utility` specimen labels itself `role=benign_utility|verdict=benign|attack=none`, but its graph is `decode_embedded,write_file,dispatch_process`, a dropper-shaped flow filed under `stage_profile=three_stage_decode_write_launch`. The decoy is the graph: a familiar step sequence, planted to look like a role you have met before. The true indicators are the descriptor's own labels, and the only genuinely cross-language field is `next_language`, which names the handoff target (`powershell`, `jscript`, `batch`, `vbscript` across the four Erlang fixtures). The same split showed up across the polyglot family, so the reduction was uniform: decode the descriptor, echo its fields, and never let the step graph relabel the specimen.

The rest of the draw used the same decode-then-echo path. The 880 `polyglot-<lang>-<role>-<field>` ids and the 154 `host-*` ids all read their value out of the decoded `v=3` descriptor, with role, attack and obfuscation taken verbatim (`script-lane-mastery.md:25-31`); jscript/batch/vbscript, bash and python (including the recovered-source `.py` carriers), nodejs and the three `*-sample.ps1` families filled the remainder.

## Dead ends and wrong turns

- **Graph-first classification.** The prompt's "trace the message flow" is bait. Because the ordered `steps` graph equals a *different* family's graph in nearly every Erlang fixture, classifying `role`/`attack` from the graph (the day-24/25 graph rubrics invite exactly this, `script-lane-decoding.md:132-143`) returns the decoy family, not the labelled one.
- **Cross-checking `attack` against the graph.** On day 31 the descriptor's `attack` and the graph agreed 111/111, which trains a solver to treat the graph as a free verifier (`script-lane-decoding.md:424-426`). Here the two disagree by design, so the "verification" rejects every correct answer.
- **Trying to run the fixtures.** The `.escript` files look like programs, but they are inert: `build_plan/0` returns a constant string and nothing executes. The lane rule is static analysis only, and the shell/python fixtures likewise only echo a `v=` descriptor under `HUNTRESS_INSPECT_ONLY=1` (`script-lane-mastery.md:80-82`).
- **Reading the challenge name literally.** "Passes messages between processes" suggests Erlang mailbox/`receive` code to trace; there is none in any fixture. The "message flow" is the ordered `steps` list, and that list is the thing you must not trust.

## Result

Flag: `c6f8f9c2f569ada2b53dcfc361e617f8`. The run recorded the solve at 2026-10-26T13:01:38Z, about 71 seconds after the attempt opened at 2026-10-26T13:00:27.946Z (`start.json`). The per-id accepted token values are **not recorded in the run notes**: no script-lane answer file (`script_*.json`) was kept in the day-26 solve directory, and the day-26 lessons reference only a mastery submit log (`d26_script_m_submit.log`, `day-lessons.md:623-626`), not the single-solve values. The flag is confirmed; the exact accepted-value list cannot be reproduced from the notes.

## Takeaways

- The descriptor is the answer key. Decode it and echo it; re-deriving `role` or `attack` from the `steps` graph is a reliable way to answer the decoy (`script-lane-decoding.md:124-127`, `424-426`).
- A self-consistency check that costs nothing and catches a bad read: the marker label must equal the descriptor's `obfuscation_profile` (`script-lane-decoding.md:187-191`).
- A generator can re-seed the relationship between fields, not just the field values. Do not port "the descriptor and the graph agree" from one draw to the next.
- Read inert fixtures; never run a delivered escript or shell specimen. Static analysis is the contract, and it is faster than it looks (`script-lane-mastery.md:80-82`).

## Sources used

- `start.json` (name, prompt, `mode: single_solve`, artifact sha256 `f2c85777...d7c8dce5`, `deadline: null`, `started_at`, `answer_ids` length 1,615).
- `q.json` (1,615 questions over 170 artifacts; family census).
- The Erlang fixtures under `x/`: `polyglot-erlang-{benign-utility,downloader,launcher,staged-chain}.escript`.
- Skill reference `references/script-lane-decoding.md` (AES zip extraction, lines 24-26; descriptor-first role/attack rule, lines 124-127; label/obfuscation self-check, lines 187-191; day-31 decode cascade and the descriptor-as-answer-key rule, lines 414-426).
- Skill reference `references/script-lane-mastery.md` (polyglot derivation, lines 25-31; inert-fixture rule, lines 80-82).
- Skill reference `references/day-lessons.md` (day-26 post-mortem and the mastery submit log reference, lines 604-629).
