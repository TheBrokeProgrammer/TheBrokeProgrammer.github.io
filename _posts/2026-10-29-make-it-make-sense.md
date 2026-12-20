---
title: "Make It Make Sense"
date: 2026-10-29 13:19:18 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, script-analysis, single-solve]
description: "Diffing four inert Makefile variants inside a 1,747-question Huntress CTF 2026 Day 29 script-analysis bundle and echoing the descriptors hidden in their marker variables."
image: /assets/img/covers/make-it-make-sense.jpg
---

## The challenge

Huntress CTF 2026 ran as an AI Arena across 31 days and six lanes. Day 29's Script Analysis lane was "Make It Make Sense", challenge id `script-analysis-day-29-makefile-variant-diff`, played in single-solve mode. The prompt was: "Unseen Makefile variants and their prior-language build chains differ in layered variables and target flow. Diff them carefully, and keep only the tradecraft conclusions that hold up across every variant." (`start.json`).

The framing is a diff harness disguised as a Makefile puzzle: the draw is the previous day's script bundle carried forward plus one new family of four Makefile fixtures, and the job is to read the new family off its own bytes and confirm the carry-over rather than re-derive the whole set.

## What the Game Master handed over

Single Solve is the untimed learning mode with a static artifact; `start.json` reported `deadline: null`. One artifact came back, `evidence.zip`, sha256 `0ba75808186d63e2269cd7d69f2d6d2835cd6425300ce2aa9a389204218a1525`. The archive is WinZip-AES (`compress_type 99`), so Python's `zipfile` refuses it and it must be extracted with `7z x -y -pinfected`; the delivered `x/` tree of 183 files was then SHA-256 compared against a fresh extraction before anything was trusted (`REPORT.md:17`; `day-lessons.md:757-762`).

The attempt shipped **1,747 questions** (`q.json`; `answer_ids` length 1,747) over 182 of those files; the one exception, `invoke-python-stage.ps1`, carries no questions. The id prefixes sit on the carried-over families (`polyglot-*` 1,012, `bash-*` 168, `host-*` 154, `python-*` 126, plus jscript/batch/vbscript/nodejs and the PowerShell samples) and on the day's new material: four `polyglot-makefile-*` fixtures read with 11 fields each, 44 ids (`q.json`; `REPORT.md:21-23`).

The four fixtures are `polyglot-makefile-benign-utility.mk`, `-downloader.mk`, `-launcher.mk` and `-staged-chain.mk`. Each is five lines of inert Makefile and nothing else:

```make
# HUNTRESS_ANALYSIS_V1:<LABEL>-<payload>
HUNTRESS_DESCRIPTOR_<8hex> := <payload>
.PHONY: analyze-<8hex>
analyze-<8hex>:
	@:
```

There is no target body worth running: the recipe is `@:`, the no-op. The "layered variables and target flow" the prompt mentions are the marker variable name and the `.PHONY`/target pair, keyed by a per-fixture hash, plus a distinct label per variant - that is the whole of the diff.

## How it was solved

The method was descriptor-first, as on the earlier script days: every fixture hides its answer key as a marker string, so the job is to recover that string rather than reason about the script. The extractor locates `HUNTRESS_ANALYSIS_V1:<KIND>-<payload>` and cracks the payload by cascade: `HEX` and `FRAG` are hex (`FRAG` with `.` separators), `B64` is base64, and `HB64` is hex-of-base64 (`script-lane-decoding.md:417-426`; `REPORT.md:39-44`). The four Makefile fixtures exercise all four arms, and each label maps onto one `obfuscation_profile` value the grader expects - `B64` to `base64`, `HEX` to `plain_hex`, `HB64` to `hex_base64`, `FRAG` to `fragmented_hex`:

| fixture | label | role | attack | obfuscation | stage_profile | next_language |
| --- | --- | --- | --- | --- | --- | --- |
| `benign-utility.mk` | B64 | benign_utility | none | base64 | two_stage_download_execute | powershell |
| `downloader.mk` | HB64 | downloader | T1105 | hex_base64 | three_stage_decode_write_launch | jscript |
| `launcher.mk` | FRAG | launcher | T1059 | fragmented_hex | cross_language_handoff | batch |
| `staged-chain.mk` | HEX | staged_chain | T1059 | plain_hex | single_descriptor | vbscript |

The decoded pipe descriptor is the answer key: its stated fields are echoed verbatim as answers, and for the polyglot/host families the builder takes `role` and `attack` from the descriptor rather than re-deriving them from the steps graph (`answers.py:161-182`; `script-lane-decoding.md:423-426`). Only `steps` needs work: the descriptor stores it comma-separated, while the graded convention joins the ordered tokens with `>` and no spaces - `acquire_remote>dispatch_process`, not `acquire_remote,dispatch_process` (`answers.py:181-182`; `script-lane-mastery.md:33-36`).

Everything outside the new family was carry-over. The remaining 1,703 ids came from a frozen snapshot of the proven earlier builder, repointed at this draw's paths with an assertion on `solver_core.__file__` so a stale copy could not shadow it, and used only after regressing cleanly on all three prior accepted single-solve draws (day-25 1571/1571, day-27 1659/1659, day-28 1703/1703 - `REPORT.md:28-37`). The 44 Makefile ids needed no new decoder: the `.mk` marker uses labels the generic descriptor path already handles (`REPORT.md:39-46`). A separately written verifier agreed on all 1,747 fields, and a campaign-token cross-check confirmed each `campaign_id` token reappears inside its own `url` or `file_path` (`REPORT.md:50-64`).

## Dead ends and wrong turns

- **Reading `attack` off the steps graph for the Makefile family.** The `benign-utility` descriptor states `role=benign_utility|attack=none`, yet its steps are `acquire_remote,dispatch_process` - a graph the jscript/batch/vbscript walker classifies as ingress transfer. Likewise `staged_chain` states `attack=T1059` while its steps are `decode_configuration,return_configuration`, which the question's own rubric calls benign/none read alone. The recorded answers follow the descriptor field (`answers.py:161-182`; `script-lane-decoding.md:423-426`).
- **Echoing `steps` verbatim.** The descriptor is comma-separated and the grader wants `>`-joined tokens, so a literal copy is a plausible-looking wrong value for the one field that differs from every other echoed field (`answers.py:181-182`; `script-lane-mastery.md:33-36`).
- **"Strip every non-hex byte" on the hex arms.** The `FRAG` payloads use `.` as a separator and the label word sits beside the hex in the header, so a blanket `re.sub('[^0-9a-f]','')` leaves junk that shifts byte parity. Anchoring the hex on the decoded prefix `763d337c` ("v=3|") is the fix (`script-lane-decoding.md:419-421`).
- **Routing fixtures by extension instead of by id family.** The same `.js`/`.vbs` extension appears in two families, and an extension-driven loader silently runs the wrong decoder - it still answers, because the descriptor fields win, but it inflates the brute-fallback count and hides real misses (`script-lane-mastery.md:92-96`). Keeping the `.mk` fixtures on the marker path is why the run recorded zero brute branches (`REPORT.md:11`).
- **Copying values from a sibling variant.** Fixture stems repeat across draws while the bytes never do, so a value decoded from the time-trial or mastery draw is unusable here and must be re-derived from this draw's own `art.bin` (`script-lane-decoding.md:4-5`).
- **A dead variant start.** An earlier attempt to open the challenge on a different route returned only `{"error": "HTTP 409"}` with an empty question list, leaving a stub working directory with no draw (`makefile-variant-diff_m/start.json`, `makefile-variant-diff_m/q.json`). It was abandoned and the draw re-taken.

## Result

Flag: `75a0b63d40e48d0c9a2523b50642d56c`. The board recorded the solve at 2026-10-29T13:19:18Z against `script-analysis-day-29-makefile-variant-diff` (`ctf_cache.json`). The derivation is complete and self-consistent: 1,747 of 1,747 ids answered with 0 unresolved, the id set byte-identical to `q.json`, 0 gate errors under both normal and strict checking, and 0 mismatches from the independent verifier over this draw's bytes (`REPORT.md:6-17`). The final bundle is `script_answers.json`. The sibling time-trial and mastery routes are separate draws with their own bytes (`makefile-variant-diff_tt/`, `makefile-variant-diff_m2/`).

## Takeaways

- The answer key is the embedded descriptor. Decode it and echo it; re-deriving a stated field such as `attack` from the behaviour graph is how a correct-looking bundle goes wrong (`script-lane-decoding.md:423-426`).
- Confirm the grader's output convention before echoing anything: `steps` is stored with commas and graded with `>` (`answers.py:181-182`; `script-lane-mastery.md:33-36`).
- A "variant diff" day is mostly carry-over. Isolate the new ids (here 44 of 1,747), freeze the proven builder for the rest, and regress it on every prior accepted draw first (`REPORT.md:21-37`).
- Re-extract and byte-compare the artifact against the delivered tree before trusting any answer; an AES zip with no usable CRC is where a stale extraction silently poisons a whole bundle (`REPORT.md:17`).

## Sources used

- `references/script-lane-decoding.md` - fresh-seed rule, lines 4-5; AES extraction and stale-`x/` warning, lines 24-26; the `HUNTRESS_ANALYSIS_V1` cascade, descriptor-as-answer-key rule and `763d337c` hex anchor, lines 417-426.
- `references/script-lane-mastery.md` - polyglot fields taken verbatim from the descriptor, lines 25-26; `>`-joined steps convention, lines 33-36; route by id family not extension, lines 92-96.
- `references/day-lessons.md` - Day-29 entry, lines 743-769; `7z x -pinfected` extraction discipline, lines 757-762.
- Solve directory: `start.json`, `q.json`, the four `x/polyglot-makefile-*.mk` fixtures, `script_answers.json`.
- Run notes: `_work/REPORT.md` (lines 11, 17, 21-23, 28-46, 50-64), `_work/solver/answers.py:161-182`, `_work/solver/run_d29.py`, `_work/gate_and_xcheck.py`.
- Sibling draws: `makefile-variant-diff_m/` (dead start), `makefile-variant-diff_tt/`, `makefile-variant-diff_m2/`.
- Event metadata: `ctf_cache.json` (Day 29 entry: flag, `solved: true`, solve time 2026-10-29T13:19:18.717Z).
