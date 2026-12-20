---
title: "The Full Transform"
date: 2026-10-31 13:41:35 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, script-analysis, single-solve]
description: "Decoding a 192-fixture XSLT-led script-analysis bundle into 1,846 descriptor-derived answers on Huntress CTF 2026 Day 31."
image: /assets/img/covers/the-full-transform.jpg
---

## The challenge

Huntress CTF 2026 ran as an AI Arena across 31 days and six lanes. Day 31's Script Analysis lane was "The Full Transform", the final script-analysis gauntlet, played in single-solve mode. The prompt the Game Master returned with the attempt was: "An unseen XSLT-led campaign ties together all thirty-one languages, every hosted-source profile, and every finding family you've proven. Read all of it, run none of it, and deliver the final analysis." (`start.json`).

Like the other gauntlets, the task was not one artifact with one answer. The attempt shipped 1,846 questions over a single `evidence.zip` (`start.json`, `answer_ids` length 1,846). The delivered fixture set holds 192 files, of which 191 carry questions: 24 `polyglot-*` language fixtures (XSLT, PHP, Groovy, Erlang, Elixir, TypeScript, Makefile, WMI-MOF and more), the `host-*` container families (ASPX, Classic ASP, HTA, JSP, Jenkins, Lua/OpenResty, Perl/CGI, PHP, Ruby/Rack, scriptlet, WSF, Google Apps Script), and the bash, Python, JavaScript, VBScript, cmd/bat and PowerShell members (`q.json`; a file listing of the delivered set). The name is literal: XSLT stands for XSL Transformations, and this draw ran every earlier script family through one final transform.

## What the Game Master handed over

Single Solve is the untimed learning mode with a static artifact; `start.json` reported `deadline: null`. The Game Master returned exactly one artifact, `evidence.zip`, sha256 `29520800185a93bc334a58a7a50e4178129c48058d87a8fc80cd500ec807b475` (`start.json`). The archive held 192 members, and 191 of them carried questions; the one exception, `invoke-python-stage.ps1` (a PowerShell-to-Python handoff precursor), had none (`work_d31_scriptm.log`; the time-trial sibling names the same role for `45fcc5.ps1`, `REPORT_d31_script_tt_mastery.md`).

The bundle is AES-encrypted, so Python's `zipfile` cannot read it (`zipfile` raises "compression method not supported") and it must be extracted with `7z x -y -pinfected -o<x> evidence.zip` (`day31-script-lane-decode.md:3-6`). The four fixtures that give the challenge its name are `polyglot-xslt-benign-utility.xsl`, `polyglot-xslt-downloader.xsl`, `polyglot-xslt-launcher.xsl` and `polyglot-xslt-staged-chain.xsl`. Each is an inert XSLT stylesheet - `<?xml ...?>` header, an `HUNTRESS_ANALYSIS_V1:<KIND>-<payload>` comment, and an `<xsl:template match="/">` that echoed the same payload inside a `<descriptor>` element - carrying no runnable logic at all.

## How it was solved

The method was descriptor-first. Every fixture hides its answer key as a marker string, and the job is to recover that string rather than reason about the script. The extractor locates `HUNTRESS_ANALYSIS_V1:<KIND>-<payload>` and cracks the payload by cascade: `HEX` and `FRAG` are hex (FRAG with `.` separators), `B64` is base64, and `HB64` is hex-of-base64 (`script-lane-decoding.md:414-426`). The four XSLT fixtures exercised all four arms, and all four decoded to the same shape:

```
v=3|language=xslt|role=...|verdict=...|attack=...|adapter=...|host_profile=standalone|
obfuscation_profile=...|stage_profile=...|next_language=...|stage_count=N|steps=...|
campaign_id=XSLT-...|url=https://xslt-.../stage|file_path=/tmp/huntress-xslt/.<hash>.stage
```

For example `polyglot-xslt-staged-chain.xsl` is an `HB64` payload decoding to `role=staged_chain|attack=T1059|stage_profile=three_stage_decode_write_launch|steps=decode_embedded,write_file,dispatch_process`, while `polyglot-xslt-benign-utility.xsl` is a `FRAG` payload decoding to `role=benign_utility|verdict=benign|attack=none|steps=profile_host,decode_configuration,dispatch_language`. Two useful anchors kept the hex arms honest: the decoded descriptor always begins `v=3|`, hex `763d337c`, so the hex could be located by that prefix instead of by stripping every non-hex byte - which leaves `FA`/`B64` junk that shifts byte parity (`script-lane-decoding.md:419-421`).

Non-marker families used the same cascade where the descriptor was embedded, and fell back to a brute-force decoder (`solver.decode_any` plus node eval) elsewhere; the two paths were combined, marker first (`script-lane-decoding.md:422-424`). The representation/transform space is large - hex in every separator style, reversed hex, base64 (standard, urlsafe, reversed), base32, decimal lists, `json_numbers`, `integer_tuple`, `escaped_octets`, percent, `\uXXXX` - and the transforms include single-byte xor, repeating-key xor, rolling xor with an explicit seed, `subtract_modulo_256`/`add_modulo_256` and rotations (`day31-script-lane-decode.md:18-30`). Rather than guess, the recipe builds many byte candidates, sweeps every transform, and accepts the first result that parses as a descriptor (`day31-script-lane-decode.md:26-30`).

The descriptor is the answer key: `language`, `role`, `attack`, `adapter`, `campaign_id`, `url`, `file_path`, `stage_count`, `steps`, `host_profile`, `obfuscation_profile`, `stage_profile` and `next_language` are echoed verbatim as the answer values, and `attack` must not be re-derived from the `steps` graph when the descriptor states it - the two agree 111/111 on this lane (`script-lane-decoding.md:424-426`). Only the style and derived fields are judgement calls: JavaScript `function`/`invocation`/`property`-style, VBScript `representation`/`transform` (read straight off the `Codec_` string) and `control`, and CMD `expansion` and `control` (`script-lane-decoding.md:428-435`).

The answer map was assembled as `script_answers.json`, one value per id, by a builder already validated against the day-30 single-solve draw at 1,802/1,802 exact (`work_d31_scriptm.log`). Competing representations were settled with order-independent search rather than by trusting a label, and JS fixtures were best read by executing their own decoder rather than reimplementing the transform.

Submission was chunked. Ten chunks of 200 went to the Game Master:`chunks 1-2` came back whole-chunk `incorrect`, and `chunks 3-10` were `accepted`, leaving `remaining=385` (`work_d31_scriptm.log`). The residual 385 were closed by family-level retries (`work_d31_probe.log`), which pinned a handful of wrapper-classifications - `batch-benign-control`, `batch-dropper-control`, `batch-uploader-control`, `batch-impact-control` and `vbscript-launcher-control` - before the board flipped.

## The insight that made it tractable

The XSLT-led framing is a trap for anyone who tries to read the stylesheet as logic. The fixture is an envelope; the answer key rides inside it as a marker string, and the prompt said so outright: "read all of it, run none of it." Every one of the 1,846 answers traces back to a decoded descriptor field or to a small, well-defined source-shape classification, so the reduction is decode-then-map, not analyse-the-script. The same principle governs the families that do carry runnable code: for JavaScript, the faithful extraction is to execute the fixture's own `inspect_*`/`recover_*` function under node rather than to re-derive the transform by hand, because the seeds vary and a hand-rolled decoder silently gets the xor/add arms wrong (`script-lane-decoding.md:28-38`). For VBScript the `Codec_<hash>` string is itself the `representation|transform` answer (`script-lane-decoding.md:102-108`). Executing or reading the fixture's own logic beats reimplementing it every time.

## Result

Flag: `d93b72763f137f3e2792b6fc29f4831c`. The board confirmed it after the residual ids were closed: `GET /?op=status&challenge=script-analysis-day-31-xslt-final-gauntlet` returned `result=CORRECT` with the flag at 2026-10-31T13:41:35Z (`work_d31_scriptm.log`). All 1,846 ids were accepted; none remained unresolved. The sibling time-trial and mastery modes were solved separately on the same day (`REPORT_d31_script_tt_mastery.md`).

## What made it hard

The difficulty was scale and honesty, not cryptanalysis. One request is all-or-nothing: a chunk containing any wrong id returns `result=incorrect` and `remaining` does not move, so a single bad value in a 200-id chunk costs a bisection (`script-lane-decoding.md:437-441`; `day-lessons.md:72-81`). The whole submission reproduces the earlier lanes' quiet traps - caret-escaped `^\|` pipes that are literal separators and must be unescaped before parsing, `CODEC` keys that are hex and not base-ten, and wrapper classifications where the grader's convention beats the field's own prose hint (`day31-script-lane-decode.md:11`, `37-51`; `REPORT_d31_script_tt_mastery.md`). Reading 191 fixtures correctly is the work; any mis-decoded descriptor is a plausible-looking wrong value, not a raised exception.

## Takeaways

- The answer key is the embedded descriptor. Decode it and echo it; re-deriving a stated field from a behaviour graph is a reliable way to lose a chunk (`script-lane-decoding.md:424-426`).
- Execute the fixture's own decoder before writing your own - a byte-exact reproduction of the fixture's logic beats a re-implementation, because the transform is re-seeded every draw (`script-lane-decoding.md:28-38`).
- Treat a batch submit as all-or-nothing and bisect by family key, then halve; a fast exact oracle turns a 200-way sweep into a handful of calls (`day-lessons.md:72-81`; `script-lane-decoding.md:437-441`).

## Sources used

- Skill reference: `references/day31-script-lane-decode.md` (descriptor locations, lines 3-16; representations/transforms and the search recipe, lines 18-30; style triples and control rules, lines 32-51; submission shape, lines 53-58).
- Skill reference: `references/script-lane-decoding.md` (the Day-31 "The Full Transform" section, lines 414-445; the represent/transform and Codec rules, lines 102-108; mastery variants, lines 249-263).
- Skill reference: `references/day-lessons.md` (per-field oracle and bisection, lines 72-81; Day 31 sections, lines 811-894).
- Day 31 solve directory: `start.json` (name, prompt, artifact sha256, `deadline: null`), `q.json` (1,846 questions over 191 artifact members), the four `x/polyglot-xslt-*.xsl` fixtures, `work_d31_scriptm.log`, `work_d31_probe.log`, and `REPORT_d31_script_tt_mastery.md`.
