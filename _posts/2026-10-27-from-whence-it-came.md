---
title: "FROM Whence It Came"
date: 2026-10-27 13:19:28 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, script-analysis, single-solve]
description: "Attributing a 1,659-question, 174-fixture script-analysis bundle - a Dockerfile family and twenty polyglot language families - from embedded descriptors on Huntress CTF 2026 Day 27."
image: /assets/img/covers/from-whence-it-came.jpg
---

## The challenge

Huntress CTF 2026 ran as an AI Arena across 31 days and six lanes. Day 27's Script Analysis lane was "FROM Whence It Came", played in single-solve mode. The prompt the Game Master returned with the attempt was: "A Dockerfile and several earlier specimens share strings, but sharing strings doesn't mean sharing parents. Attribute each specimen using build-stage, semantic, and static-handoff evidence, and expose the resemblance that's only skin-deep." (`start.json`).

As with the other script gauntlets, the task was not one artifact with one answer. The attempt shipped 1,659 questions over a single `evidence.zip` (`start.json`, `answer_ids` length 1,659; `q.json`). The delivered fixture set holds 174 artifacts that carry questions: 84 `polyglot-*` specimens across twenty language families (each with the four role fixtures - benign-utility, downloader, launcher and staged-chain - and PHP with eight roles), 14 `host-*` container families, the bash, Python, Node.js, JScript, batch and VBScript members, and the three PowerShell `*-sample.ps1` fixtures (`q.json`). The Dockerfile the prompt names is the four-file `polyglot-dockerfile-*` family; "parents" is the pun - a Dockerfile's parent is its base image, and the challenge asks which specimen each fixture really descends from rather than which strings it happens to share.

## What the Game Master handed over

Single Solve is the untimed learning mode with a static artifact; `start.json` reported `deadline: null`. The Game Master returned exactly one artifact, `evidence.zip`, sha256 `58ac2b361a86d5404d074c52cb37d82c349b254080a4e734726f0d86480a529e`, on an attempt started at 2026-10-27T13:00:43Z (`start.json`). The lane's archives are delivered WinZip-AES (`compress_type 99`), which Python's `zipfile` and a plain `unzip` both refuse, so the members come out with `7z x -y -pinfected` rather than a plain open (`script-lane-decoding.md:24-26`; `day-lessons.md:650-654`).

The members are inert static-analysis fixtures - read, never run. The Dockerfile family is the plainest example: each is a four-line file that opens `FROM scratch AS analysis_<hash>`, sets `ARG HUNTRESS_DESCRIPTOR="<blob>"`, and emits `LABEL huntress.analysis.descriptor=$HUNTRESS_DESCRIPTOR` (`x/polyglot-dockerfile-benign-utility.dockerfile`). `FROM scratch` names no parent image, and the blob is the entire payload.

## How it was solved

The method was descriptor-first, as on the other polyglot draws: every fixture hides its answer key as a marker string, and the job is to recover that string rather than reason about the script. The extractor locates `HUNTRESS_ANALYSIS_V1:<KIND>-<payload>` and cracks the payload by cascade - `HEX` and `FRAG` (hex, `FRAG` with `.` separators), `B64` (base64), `HB64` (hex-of-base64) (`script-lane-decoding.md:255-258`, `414-426`). The four Dockerfile fixtures exercise all four arms at once: benign-utility is `FRAG`, downloader is `HEX`, launcher is `B64`, staged-chain is `HB64`. Each decodes to the same pipe-delimited descriptor:

```
v=3|language=dockerfile|role=...|...|stage_profile=...|next_language=...|
stage_count=N|steps=...|campaign_id=DOCKERFILE-...|url=...|file_path=...
```

The launcher, for example, is a `B64` payload decoding to `role=launcher|attack=T1059|adapter=process_builder|obfuscation_profile=base64|stage_profile=two_stage_download_execute|next_language=batch|stage_count=2|steps=acquire_remote,dispatch_process|campaign_id=DOCKERFILE-2792f284`, while the benign utility is a `FRAG` payload decoding to `role=benign_utility|verdict=benign|attack=none|adapter=local_parser|obfuscation_profile=fragmented_hex|stage_profile=cross_language_handoff|next_language=powershell|stage_count=3|steps=profile_host,decode_configuration,dispatch_language`.

The descriptor is the answer key, and the eleven polyglot fields are echoed verbatim (`script-lane-decoding.md:424-426`). `role`, `attack`, `adapter`, `campaign_id`, `host_profile`, `obfuscation_profile`, `stage_profile`, `next_language` and `stage_count` come straight off the descriptor; the url-bearing roles take `url` and the benign role takes `file_path`; and `steps` is the descriptor's comma list joined by `>` (`script-lane-decoding.md:431-435`). The campaign identifier is the descriptor `campaign_id` verbatim - `DOCKERFILE-23b1b5d4`, `DOCKERFILE-b78f0a1d`, `DOCKERFILE-2792f284`, `DOCKERFILE-98b1a2e7` for the four Dockerfile roles. The single-solve bundle was assembled as `script_answers.json`, one value for each of the 1,659 ids.

The one place judgement enters is `attack`, and there the descriptor beats the behaviour graph. The benign-utility graph ends in `dispatch_language` and the launcher graph in `dispatch_process`, both of which the graph-precedence rule would read as a language Command-and-Scripting-Interpreter sub-technique; the descriptors state `verdict=benign|attack=none` and `attack=T1059`, and those are the values the grader accepts (`script-lane-decoding.md:122-143`, `424-426`). The general rule held all lane long: when the descriptor states a field, echo it; re-derive only when it is silent.

## Dead ends and wrong turns

- **Reading the Dockerfile as build logic.** The obvious move with a file whose first line is `FROM` is to attribute it by its instructions - base image, build stages, labels. It is a dead end here: the fixture is an envelope, `FROM scratch` pulls no parent, and the `ARG`/`LABEL` pair exists only to carry the blob. The prompt baits exactly this reading ("sharing strings doesn't mean sharing parents"), and the only evidence that decides a specimen's parent is the decoded `campaign_id` and `language`, not the Dockerfile instructions (`x/polyglot-dockerfile-*.dockerfile`; `script-lane-decoding.md:122-127`).

- **Deriving `attack` from the steps graph instead of the descriptor.** A graph-only reader maps the benign-utility terminal `dispatch_language` and the launcher terminal `dispatch_process` to a language sub-technique. The descriptors state `attack=none` and `attack=T1059`, and the skill flags graph re-derivation as a reliable source of wrong answers (`script-lane-decoding.md:122-143`, `424-426`).

- **Sorting `steps`.** The answer field wants the descriptor's ordered token list joined by `>`. Treating the list as unordered and sorting it produces a plausible but wrong value; on this lane `steps` keep recorded order, and a lexicographic sort belongs to the metadata/binary lanes, not here (`script-lane-decoding.md:321-323`).

- **Hex parity from a loose non-hex strip.** Cleaning a payload with `re.sub('[^0-9a-f]','')` leaves `FA`/`B64` junk and shifts byte parity. The hex arms are read safely by anchoring on the decoded `v=3|` prefix, hex `763d337c`, instead (`script-lane-decoding.md:419-421`).

- **Mistaking a shared marker for a shared parent.** Every fixture opens `HUNTRESS_ANALYSIS_V1:` and speaks the identical descriptor vocabulary - the "resemblance" the prompt names. Concluding from that vocabulary that the specimens share a campaign or a parent is the skin-deep error: the `campaign_id` and `language` differ per specimen (`DOCKERFILE-23b1b5d4`, `PHP-c5c6de45`), so the shared strings describe the generator, not the family (`x/polyglot-dockerfile-benign-utility.dockerfile`; `x/polyglot-php-benign-utility.php`).

## Result

Flag: `90d5f85dff7eb06aaccaf2ea2212f7ed`, banked at 2026-10-27T13:19:28Z. The single-solve bundle carries one value for every one of the 1,659 ids (`script_answers.json`), and the sibling modes were answered separately on the same lane: the time trial as `script_tt_ans.json` (the same 1,659-id bank) and the mastery as `script_mast_ans.json` plus `script_mast_tail.json` (11 deliveries x 1,659 = 18,249 ids, with a 2,449-key tail covering set 10 and set 11). Variants re-seed the bytes while the fixture names repeat (`script-lane-decoding.md:4-6`), so the Dockerfile family is not a one-off: the mastery draw carries it again as `set1.polyglot-dockerfile-*` through `set10.polyglot-dockerfile-*` with fresh values.

## Takeaways

- The answer key is the embedded descriptor. Decode it and echo it; re-deriving a field the descriptor already states - `attack` above all - is a reliable way to lose the id (`script-lane-decoding.md:424-426`).
- Name the parent from the decoded fields, not the wrapper. A file can be full of `FROM`/`ARG`/`LABEL` and still say nothing about its own lineage; the `campaign_id` and `language` are the lineage (`script-lane-decoding.md:122-143`).
- Anchor hex on the decoded prefix byte string (`763d337c`, `v=3|`) rather than stripping every non-hex byte, or junk shifts parity (`script-lane-decoding.md:419-421`).
- Reuse an already-graded sibling bundle as the regression oracle before touching a new draw. A byte-exact agreement against an accepted bundle is the cheapest proof that the deriver still means the same thing (`day-lessons.md:98-110`).

## Sources used

- Skill reference: `references/script-lane-decoding.md` (fresh-seed variants, lines 4-6; AES archive extraction, lines 24-26; marker cascade and descriptor answer key, lines 255-258 and 414-426; role/attack rules, lines 122-143; steps ordering, lines 321-323; hex-anchor trap, lines 419-421; style/derived fields, lines 431-435).
- Skill reference: `references/script-lane-mastery.md` (polyglot field set and descriptor-verbatim role/attack, lines 25-36; `setN.` prefix shape, lines 9-21).
- Skill reference: `references/day-lessons.md` (per-field oracle and bisection, lines 72-85; grader beats question prose, lines 98-110; AES `7z` extraction, lines 650-654).
- Day 27 solve directory: `start.json` (name, prompt, artifact sha256, mode, `deadline: null`), `q.json` (1,659 questions over 174 artifact members), the four `x/polyglot-dockerfile-*.dockerfile` fixtures and `x/polyglot-php-benign-utility.php`, `script_answers.json` (1,659 accepted single-solve values), `script_tt_ans.json`, `script_mast_ans.json` and `script_mast_tail.json`.
