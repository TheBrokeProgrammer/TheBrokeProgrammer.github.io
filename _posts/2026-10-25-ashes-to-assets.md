---
title: "Ashes to Assets"
date: 2026-10-25 19:51:45 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, script-analysis, single-solve]
description: "Decoding an Elixir-led, Phoenix-hosted script-analysis bundle into 1,571 descriptor-derived answers on Huntress CTF 2026 Day 25."
image: /assets/img/covers/ashes-to-assets.jpg
---

## The challenge

Huntress CTF 2026 ran as an AI Arena across 31 days and six lanes. Day 25's Script Analysis lane was "Ashes to Assets", played in single-solve mode. The prompt the Game Master returned with the attempt was: "Configuration starts out in Elixir source and has changed shape by the time an inert Phoenix-hosted stage picks it up. Follow every transformation, reconcile each one with earlier campaign artifacts, and find the setting that didn't survive the rebirth." (`start.json`).

As with the other single-solve gauntlets, the task was not one artifact with one answer: the attempt shipped 1,571 questions over a single `evidence.zip` (`start.json`). Of those, 1,516 reuse the day-24 bank id-for-id — same question text, same `answer_format` (0 diffs) — and 55 are new: four `polyglot-elixir-*` roles (44 ids) and one `host-elixir-phoenix-elixir-*` family (11 ids) (`script-lane-decoding.md:175-185`). The Elixir draw gives the challenge its title: configuration starts in `.exs` source and is re-shaped into an inert, Phoenix-hosted stage.

## What the Game Master handed over

Single Solve is the untimed learning mode with a static artifact; `start.json` reported `deadline: null`. The Game Master returned exactly one artifact, `evidence.zip`, sha256 `16a0930e89b42ac708a641e48a27754158f937a7a6ae3336ab518eb0617020dc` (`start.json`). The delivered fixture set held 166 distinct artifacts (`labels.txt:3`), their answer keys split across five flat label prefixes — `HEX` (21 files), `B64` (22), `HB64` (22), `SPLIT` (5), `FRAG` (20) (`labels.txt:1`) — with the bash, Python, jscript, batch, VBScript and PowerShell families carrying runnable code instead. One delivered fixture, `invoke-python-stage.ps1`, was referenced by no question (`labels.txt:5`).

The fixtures that give the challenge its name are the Elixir family — `polyglot-elixir-{benign-utility,downloader,launcher,staged-chain}.exs` and the Phoenix-hosted `host-elixir-phoenix-elixir.exs`. Each is an inert marker-string specimen; the Phoenix one uses the `HB64` arm (hex-of-base64) and closes with an inert `defmodule`/`def show` controller stub (`x/host-elixir-phoenix-elixir.exs:1-7`).

## How it was solved

The method was descriptor-first. Every `HUNTRESS_ANALYSIS_V1:<KIND>-<payload>` fixture hides its answer key as a marker string to be recovered, not reasoned about from the script. The extractor cracks the payload by cascade: `HEX` and `FRAG` are hex (FRAG with `.` separators), `B64` is base64, and `HB64` is hex-of-base64 (`script-lane-decoding.md:182-185`). The Phoenix specimen decoded to a plain pipe descriptor:

```
v=3|language=elixir|role=staged_chain|verdict=suspicious|attack=T1059|adapter=operation_graph|
host_profile=elixir_phoenix|obfuscation_profile=hex_base64|stage_profile=three_stage_decode_write_launch|
next_language=jscript|stage_count=3|steps=decode_embedded,write_file,dispatch_process|
campaign_id=ELIXIR-9d74742f|url=https://elixir-9d74742f8e.example.invalid/stage|
file_path=/tmp/huntress-elixir/.9d74742f8e788afb.stage
```

The descriptor is the answer key: `role`, `attack`, `adapter`, `campaign_id`, `url`, `stage_count`, `steps`, `host_profile`, `obfuscation_profile`, `stage_profile` and `next_language` are echoed verbatim as the 11 `host-elixir-phoenix-elixir-*` values (`script_answers.json`). `attack` must not be re-derived from the `steps` graph when the descriptor states it — it already says `attack=T1059`, and re-deriving it from `decode_embedded>write_file>dispatch_process` is a reliable way to lose a chunk (`script-lane-decoding.md:122-158`). `host_profile` is `elixir_phoenix` for the Phoenix fixture and `standalone` for the four polyglot ones, a difference visible only in the descriptor (`script-lane-decoding.md:184-185`).

Because 1,516 of the 1,571 ids reproduce the prior bank exactly, the draw reduces to a retarget: reuse the proved day-24 pipeline, re-derive the Elixir fixtures and the Phoenix container, and require the shared part byte-exact before trusting the new 55. The run notes record 1,571/1,571 against the accepted bundle (`README_day25_tt_polyglot.md:5-6`); the reference pins the required regression at 1,516/1,516 (`script-lane-decoding.md:177-182`). Two structural self-checks kept the decode honest: the flat label prefix must agree with the descriptor's own `obfuscation_profile` (`HEX`→`plain_hex`, `HB64`→`hex_base64`, `B64`→`base64`, `FRAG`→`fragmented_hex`; 85/85, a correlation a mis-read label cannot fake), and the batch `HUNTRESS-CODEC` must decode the `HUNTRESS-MATERIAL` blob to the same plaintext as the authoritative `set "itemN=…"` reassembly, brute-forced against known plaintext rather than guessed (`script-lane-decoding.md:187-196`).

## Dead ends and wrong turns

- **Single Solve — the batch codec label cannot be trusted.** Reading `HUNTRESS-CODEC` as a straight map to a decoder (`reversed_text|reverse_xor`, `hex_pairs|add_7`) yields plausible-looking wrong values, and a single wrong id poisons a batch submit. That route was abandoned for brute-forcing the declared codec against the authoritative `set "itemN=…"` reassembly, which reproduced 9/9 (`script-lane-decoding.md:192-196`); an `add_`/`subtract_` label names the encoder, so decode inverts it.
- **Single Solve — one delivered fixture answers nothing.** `invoke-python-stage.ps1` is present in the extraction but named by no question; it was abandoned once the file-set census showed it referenced by zero ids (`labels.txt:5`).
- **Time Trial — the whole fixture set moved to a layered form and the flat table dropped everything.** The sibling time-trial draw re-encoded every flat `HEX`/`B64`/`HB64`/`FRAG` fixture into `HUNTRESS_ANALYSIS_V1:LYR-<chain>-<payload>` chains (and `SPLIT` arrays). A builder carrying only the uppercase table resolves zero `LABEL` fixtures and silently drops whole families while still emitting a complete-looking bundle — measured at 106 of 179 fixtures dropped, 0 `LABEL` against the accepted draw's 97 (`script-lane-decoding.md:353-407`; `README_day25_tt_polyglot.md:8-24`).
- **Mastery — seven reader-vocabulary gaps exposed by a re-roll.** The mastery re-roll kept the question text and fixture stems but re-rolled the bytes; each gap was found by a material-versus-runtime disagreement, not by guessing, then fixed: `reversed_text|<transform>` material that left three batch files reassembly-only; `hex_escape`/`escaped_octets` mismatches that left python and `.mjs` files run-only; `reversed_integer_list`; a VBScript `Load_`-level reversal independent of the `Decode_` transform; a `rolling_xor` false-positive where a `previous` name in a `Dim` list made every `single_byte_xor` body look like a rolling xor; a Python `b"…"` literal the regex missed; and three jscript shapes (a JS hex array, base64 concatenated from several literals, and a `(x ± K) % 256` body with no `+ 256` tail) (`DAY25_S4_6_MASTERY_REPORT.md:35-53`).
- **Mastery — a verifier calibrated against the wrong oracle.** A local verifier cross-checked against a sibling verifier instead of the accepted bundle mislabelled `if_guard|for_indirect` as `direct`, because an `if defined … set` binds the previous statement's window. The settled rule: a local verifier disagreeing with a graded bundle is the verifier's bug, never the value's (`day-lessons.md:449-457`).
- **Mastery — an out-of-scope bundle is rejected wholesale.** A diagnostic bundle carrying extra keys alongside the answer is rejected for every extra id, so builders must filter to exactly the ids `q.json` asks (`day-lessons.md:509-511`).

The single-solve run itself records only the two self-checks above, both clean; the dead ends above live in the time-trial and mastery modes.

## Result

Flag: `affcb1c292034e63a5174a795cafca66`. All 1,571 ids were accepted — the answers map covers exactly the 1,571 `answer_ids`, and the run notes record the bundle as byte-exact against the accepted draw at 1,571/1,571 (`README_day25_tt_polyglot.md:5-6`; `script_answers.json`). The event cache records the challenge solved at 2026-10-25 19:51:45 +0000 (`ctf_cache.json`). The sibling time-trial and mastery modes were solved separately that day.

## Takeaways

- The answer key is the embedded descriptor. Decode it and echo it; re-deriving a stated field from a behaviour graph is a reliable way to lose a batch (`script-lane-decoding.md:122-158`).
- A new day is a retarget, not a new lane. When a draw reuses a prior bank id-for-id, prove the reuse with a 0-diff regression before deriving the handful of new ids (`script-lane-decoding.md:177-182`).
- Structural self-checks catch mis-reads that would pass as plausible wrong values, and counting every resolution branch catches a family dropped in silence (`script-lane-decoding.md:187-196`, `353-407`).

## Sources used

- Day 25 solve directory: `start.json` (name, prompt, `evidence.zip` sha256, `deadline: null`, 1,571 `answer_ids`), `q.json` (1,571 questions; 55 Elixir/Phoenix ids), and the fixtures `x/host-elixir-phoenix-elixir.exs` (HB64 payload and Phoenix controller stub, lines 1-7) and `x/polyglot-elixir-{benign-utility,downloader,launcher,staged-chain}.exs`.
- `script_answers.json` — the 1,571-value answer map, including the 11 `host-elixir-phoenix-elixir-*` fields.
- Sibling bundles: `scripttt_polyglot.json`, `scripttt_other.json`, `scripttt_all.json`, `scriptmast_s1_3.json`, `scriptmast_s4_6.json`.
- Skill reference: `references/script-lane-decoding.md` (the Day-25 Elixir-family section, lines 175-185; the label/codec self-checks, lines 187-196; the descriptor-is-the-key role/attack rules, lines 122-158; the LYR re-roll that drops the flat table, lines 353-407).
- Skill reference: `references/script-lane-mastery.md` (mastery shape and pitfalls, lines 70-116).
- Skill reference: `references/day-lessons.md` (Day 23, lines 204-263; Day 24 including the verifier-calibration lesson, lines 411-470; Day 25 script lane, lines 486-511).
- Run notes for this draw: `README_day25_tt_polyglot.md` (single-solve regression, lines 5-6; TT delta and LYR chains, lines 8-24), `DAY25_S4_6_MASTERY_REPORT.md` (lines 35-53), and `labels.txt` (lines 1-5).
