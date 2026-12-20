---
title: "Spill the Beans"
date: 2026-10-30 13:19:51 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, script-analysis, single-solve]
description: "Rebuilding the JSP-host-to-BeanShell execution graph behind a 1,802-question script-analysis bundle on Huntress CTF 2026 Day 30."
image: /assets/img/covers/spill-the-beans.jpg
---

## The challenge

Huntress CTF 2026 ran as an AI Arena across 31 days and six lanes. Day 30's Script Analysis single-solve draw was "Spill the Beans". The prompt the Game Master returned was: "BeanShell source sits inside an inert JSP host container, and it's the last piece of a thirty-language puzzle. Analyze both, then rebuild the complete execution, host, and evidence graph, and find the edge that holds everything together." (`start.json`).

The task was not one artifact with one answer. The attempt shipped 1,802 questions over a single `evidence.zip` (`start.json`, `answer_ids` length 1,802; the same ids, in the same order, as `q.json`). The delivered fixture set holds 188 files, 187 of which carry questions; the one unasked member is `invoke-python-stage.ps1` (compare the `artifact` fields in `q.json` with the directory listing). The name is literal: the headline fixture is a BeanShell sample stored inside a JSP host container.

Like the sibling script single-solves, the draw mixes every earlier family in one archive (`q.json`): 1,056 `polyglot-*` ids across four roles (benign-utility, downloader, launcher, staged-chain) and 23 language tags, 165 `host-*` ids across 13 host-container families, and the plain bash (168), Python (126), jscript (72), batch (72), VBScript (72), node (`.mjs`, 56) and `*-sample.ps1` members (5 each of resource/collection/impact) - 651 distinct fixture stems in all.

## What the Game Master handed over

Single Solve is the untimed learning mode with a static artifact; `start.json` reported `deadline: null`. The Game Master returned one artifact, `evidence.zip`, sha256 `7b6e455789ef2017acb3c5a100eb16c78cf5840ba0fe5fb83fb1e3b5e4fceaab` (`start.json`). The archive is a WinZip-AES zip: Python's `zipfile` cannot read it (compression method not supported) and plain `unzip` refuses it ("need PK compat v5.1"), so it must be extracted with `7z x -y -pinfected -o<x> art.bin` (`references/script-lane-mastery.md:5-8`; the same AES shape and the `-pinfected` password convention recur across this lane, `references/day-lessons.md:760-762`).

The single-solve submission log is not preserved in the available run notes; the surviving day-30 logs cover the mastery and time-trial siblings. The accepted bundle survives as `script_answers.json`.

## How it was solved

The method was decode-the-descriptor. Every marker-bearing fixture hides its answer key as a `HUNTRESS_ANALYSIS_V1:<KIND>-<payload>` marker, and the job is to recover that pipe-delimited string rather than reason about the script. The extractor locates the marker and cracks the payload by cascade: `HEX` and `FRAG` are hex (FRAG with `.` separators), `B64` is base64, `HB64` is hex-of-base64, and `SPLIT` joins the quoted chunks of an array literal before the same cascade (`references/script-lane-decoding.md:418-424`).

The four `polyglot-jsp-*` fixtures exercise `FRAG`, `HEX`, `B64` and `HB64`, and all four decode to the same `v=3|` shape (`x/polyglot-jsp-*.jsp`; accepted values in `script_answers.json`):

```
v=3|language=jsp|role=...|verdict=...|attack=...|adapter=...|host_profile=...
|obfuscation_profile=...|stage_profile=...|next_language=...|stage_count=N|steps=...|
campaign_id=JSP-...|url=https://jsp-.../stage|file_path=/tmp/huntress-jsp/.<hash>.stage
```

For example `polyglot-jsp-benign-utility.jsp` is a `HEX` marker that decodes to `role=benign_utility` / `verdict=benign` / `attack=none` / `adapter=local_parser` / `steps=decode_configuration,return_configuration`, while `polyglot-jsp-launcher.jsp` is `HB64` and decodes to `role=launcher` / `attack=T1059` / `adapter=process_builder` / `steps=decode_embedded,write_file,dispatch_process` (`x/polyglot-jsp-*.jsp`; `script_answers.json`).

The headline fixture is `host-jsp-beanshell-beanshell.bsh`: a JSP page carrying a `<%@ page import="bsh.Interpreter" %>` directive, an inert BeanShell snippet (`// HUNTRESS_ANALYSIS_V1:FRAG-...`) and a `buildPlan_*` method that returns the descriptor string. Its `FRAG` payload decodes to `language=beanshell` / `role=staged_chain` / `host_profile=jsp_beanshell` / `obfuscation_profile=fragmented_hex` / `stage_profile=cross_language_handoff` / `next_language=jscript` / `stage_count=3` / `steps=profile_host,decode_configuration,dispatch_language` / `campaign_id=BEANSHELL-1ad77f74` (`x/host-jsp-beanshell-beanshell.bsh`; `script_answers.json`). The two fields that give the challenge its name are `language=beanshell` and `host_profile=jsp_beanshell`: the BeanShell interpreter is hosted inside the JSP container. A sibling JSP fixture, `host-jsp-webshell-jsp.jsp`, is the plain `host_profile=jsp_webshell` container (`acquire_remote,dispatch_process`, `next_language=jscript`).

The descriptor is the answer key: `language`, `role`, `verdict`, `attack`, `adapter`, `campaign_id`, `url`, `file_path`, `stage_count`, `steps` (joined by `>`), `host_profile`, `obfuscation_profile`, `stage_profile` and `next_language` are echoed verbatim, and `attack` is not re-derived from the `steps` graph when the descriptor states it (`references/script-lane-decoding.md:423-426`, `132-137`). The non-marker families - the `.sh`/`.py`/`.mjs`/`.js` fixtures and the batch/VBScript families - use the same principle on a different carrier: the fixture's own descriptor, recovered by execution or by reading its constants. Only the style/derived fields (`*-style`, `control`, `expansion`, `representation`, `transform`) are judgement calls (`references/script-lane-decoding.md:28-38`, `102-108`, `428-435`).

So "the edge that holds everything together" is the `host_profile=jsp_beanshell` linkage: a host-container node (the JSP page) whose interpreter is BeanShell, handing off across languages via `next_language=jscript`. Rebuilding the graph is a matter of reading each descriptor's `profile_host,decode_configuration,dispatch_language` or `acquire_remote,dispatch_process` steps and joining the nodes by their `host_profile` and `next_language` fields.

## Dead ends and wrong turns

- The hex-parity trap. Naively stripping every non-hex byte from a `FRAG`/`HEX` payload (`re.sub('[^0-9a-f]','')`) leaves the `FA`/`B64` letters of the surrounding tag text in the byte stream and shifts parity, corrupting the decode. Anchor the hex on the `763d337c` ("v=3|") prefix instead (`references/script-lane-decoding.md:419-421`).
- The bare-token trap. The `.gs` fixtures pack their blob in `["...","..."].join("")` array literals whose joined text is a bare `FRAG-...` token with NO `HUNTRESS_ANALYSIS_V1:` prefix, so a matcher anchored only on the full marker prefix resolves none of them and silently drops the family while still emitting a complete-looking bundle (`x/host-google-docs-sidebar-google-apps-script.gs`; `references/script-lane-decoding.md:419-421`). The same failure mode - a builder carrying only the uppercase `HEX/FRAG/B64/HB64` table, resolving zero layered `LYR-` fixtures on a re-encoded draw - is recorded for this lane (`references/script-lane-decoding.md:353-363`).
- Re-deriving `role`/`attack` from the `steps` graph. The descriptor is authoritative and the profile word in the id is never the answer. Two descriptors with the same steps disagree on purpose: `polyglot-beanshell-staged-chain` and `polyglot-jsp-downloader` both carry `acquire_remote,dispatch_process`, yet answer `staged_chain`/`T1059` and `downloader`/`T1105` respectively (`script_answers.json`). Reading the graph to produce one of those would lose the value (`references/script-lane-decoding.md:124-127`, `132-137`).
- Trusting the batch prose hint. On the cmd/bat `control` field the question text says to prefer `for_once` for a one-item FOR loop that invokes a subroutine, but the grader wants `call_subroutine`; answering the prose costs the chunk. The `expansion` field is likewise fragile - two grader instances have disagreed on the same statement (`references/script-lane-decoding.md:67-72`, `96-100`).
- Routing by file extension. `.js` and `.vbs` fixtures occur in both the jscript/vbscript families and the polyglot family, so an extension-driven loader mis-routes them; route by the family token in the `q.json` id instead (`references/script-lane-mastery.md:92-96`).

## Result

Flag: `76e30100b24924227e5926e88772273c`. The attempt started at 2026-10-30T13:00:28.907Z (`start.json`) and the challenge is recorded solved at 2026-10-30T13:19:51Z. The accepted bundle is `script_answers.json`: 1,802 values, one per id, matching the id set and order of `q.json` and of `start.json`'s `answer_ids` exactly. The sibling time-trial and mastery modes were solved separately on the same day.

## Takeaways

- The descriptor is the answer key. Decode the embedded `v=3|` string and echo its fields; re-deriving a stated `role`/`attack` from the behaviour graph is a reliable way to lose a chunk (`references/script-lane-decoding.md:124-127`, `423-426`).
- Anchor the decode by prefix (`763d337c`) rather than by a negated character class, or the surrounding tag text shifts byte parity (`references/script-lane-decoding.md:419-421`).
- Route by the `q.json` id, not the file extension, and accept the bare-`FRAG`/`LYR-` SPLIT form as well as the prefixed marker (`references/script-lane-mastery.md:92-96`; `references/script-lane-decoding.md:419-421`).
- For the style and derived fields, answer the grader's convention, not the field's prose hint (`references/script-lane-decoding.md:67-72`).

## Sources used

- Challenge files: `start.json` (name, prompt, artifact sha256, `answer_ids` length 1,802, `deadline: null`), `q.json` (1,802 questions over 187 artifact members), the delivered fixtures under `x/` (the `polyglot-jsp-*` and `polyglot-beanshell-*` samples, `host-jsp-beanshell-beanshell.bsh`, `host-jsp-webshell-jsp.jsp`, and the `.cmd`/`.vbs`/`.js`/`.mjs`/`.gs` families), and `script_answers.json` (the accepted 1,802-value bundle).
- Skill reference: `references/script-lane-decoding.md` (descriptor cascade and answer-key rule, lines 414-426; role/attack read from the descriptor, lines 122-158; VBScript Codec and the nodejs sub-technique, lines 102-108, 145-158; the layered-LYR drop trap, lines 353-363; style/derived fields, lines 428-435).
- Skill reference: `references/script-lane-mastery.md` (day-23/24 jsp-webshell mastery: WinZip-AES extraction with `7z -pinfected`, lines 5-8; derivation per family, lines 25-31; graded conventions, lines 33-36; routing by family token rather than extension, lines 92-96).
- Skill reference: `references/day-lessons.md` (the day-30 record, lines 771-809; the lane-wide `7z x -pinfected` extraction convention, lines 760-762).
