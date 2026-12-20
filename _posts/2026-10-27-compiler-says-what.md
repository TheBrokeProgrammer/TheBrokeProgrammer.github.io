---
title: "Compiler Says What"
date: 2026-10-27 13:19:34 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, binary-reverse-engineering, single-solve]
description: "Attributing a two-member weaponized ELF pair to its compilers and recovering a shared HCFG config, answered as a 324-field bundle on Huntress CTF 2026 Day 27."
image: /assets/img/covers/compiler-says-what.jpg
---

## The challenge

Huntress CTF 2026 ran as an AI Arena across 31 days and six lanes. Day 27's Binary lane was "Compiler Says What", played in single-solve mode. The prompt the Game Master returned with the attempt was: "Every compiler signs its work. Compare the runtime and linker fingerprints across builds and name the toolchain - attribute this binary to its maker." (day-27 compiler-attribution single-solve `start.json`).

The mean-looking part was that the task was not one artifact with one answer. The attempt shipped a 324-question bundle over a single `evidence.zip` (`start.json`; `burst_single_solve.json`, `nq` 324, 35,900,240 bytes). The archive held 37 members named `d01--` through `d27--`, and each day group contributed exactly twelve questions - a `Counter` over the question ids returns 12 for every one of `d01`..`d27` (`q.json`). The genuine new reverse-engineering content for day 27 lived in the single `d27` group; the other 26 groups were carried-over material.

## What the Game Master handed over

Single Solve is the untimed learning mode with a static artifact. The Game Master returned exactly one artifact, `evidence.zip`, with sha256 `1e70c3609f6e77d406f0b23f55dd68b9a9ca09b5950fc1e8ec3478037327fbb0` (`start.json`).

The run notes describe the `d27` block as "a two-member compiler-attribution pair" - `d27--sample-gcc.elf` and `d27--sample-tcc.elf`, both ELF64 x86-64 with `e_machine` 62 (skill reference `references/day-lessons.md:637-638`). The twelve `d27` fields are defined by their question text: two artifact hashes (`d27_artifact_sha256_1`, `_2`), a per-role format token and machine value for each role (`d27_analysis_gcc_format`, `gcc_machine`, `tcc_format`, `tcc_machine`), four common config properties (`config_campaign`, `config_domain`, `config_mutex`, `config_url`), and two gcc-scoped config properties (`gcc_config_campaign`, `gcc_config_domain`) (`q.json`).

Crucially, the pair is not a vulnerable/corrected duo. The unqualified `d27_analysis_config_*` fields are a shared COMMON config object: both role members must be decoded and their config payloads required to be byte-for-byte equal before the common value is used and answered once. Per-role fields are only a format enum and the machine value (`day-lessons.md:638-642`).

## How it was solved

The delivery was the previous day's bundle plus one new day group. All 36 members `d01..d26` and all 312 `d01..d26` question objects were byte-identical to day 26's, so the method was to run the accepted day-26 deriver whole and require a 0-diff, 312/312 agreement with the accepted day-26 bundle BEFORE deriving anything new. That single regression - not the day number - is the reuse evidence (`day-lessons.md:633-636`).

Tools were Python plus the usual binary tooling. `evidence.zip` was extracted with `7z x` because the archive member is AES-encrypted (zip `compress_type` 99) and Python's `zipfile` cannot read it; `zipfile.infolist()` was still used to obtain the central-directory order that the `artifact_sha256_N` questions mean. The on-disk directory listing order differs from the archive order - notably `d27` lists gcc before tcc - so a wrong extractor silently renumbers every hash field (`day-lessons.md:650-654`). Hashes were taken over the exact member bytes, and the format/machine answers were read from the ELF header: the question asks for the unsigned base-10 `e_machine` value and explicitly says not to substitute an architecture label (`q.json`), which is 62 for both roles.

The config recovery used the family's literal-HCFG carrier rule: scan BACKWARD from the end of the member and take the first CRC32-valid decoded JSON record - iterate `b.find(b'HCFG')` hits in reverse and accept the first that validates, rather than the first forward hit (`day-lessons.md:643-646`). Each member carried exactly one record (version 1, key 193, payload length 367, CRC `0x577e10d4`) (`day-lessons.md:646`). The decoded `mutex` was copied verbatim, `Global\HuntressBR27_000` (one literal backslash in the payload; `repr()` and JSON echo it doubled, so the character count was checked before believing "two" - `day-lessons.md:647-649`).

## The insight that made it tractable

The 324 fields are not 324 problems. They decompose into 27 independent twelve-field day groups, and only one group is new. Once the reused 312 were shown to reproduce the accepted day-26 bundle with zero diffs, the day reduced to a handful of questions about a two-member ELF pair, and even those collapse further: the four `config_*` answers are the shared values, so the pair is answered once, not twice (`day-lessons.md:633-642`).

## Scaling it

The mastery mode was a bundle of assigned tasks under one timer: 11 deliveries x 324 = 3,564 fields (`day-lessons.md:656`; the assembled bundle carries 3,564 ids and the mastery `q.json` holds `set1`..`set11` at 324 each). The delivery count must be read from `q.json` (`Counter(q['set'])`), not from a brief or a sibling day - day 26's binary mastery was 10 sets, day 27's is 11, and the id bank repeats per set with the same 324 suffixes (`day-lessons.md:658-660`).

A mastery draw re-rolls the container of `d02`/`d04`/`d10` per set, so the day's own single-draw deriver is not reusable: measured across the 11 sets, the draws are all-PE (sets 1, 5), all-ELF (sets 2, 9) and five mixed combinations, and the accepted `build27.build` chain dies in its ELF section parser on the first PE set (`day-lessons.md:661-666`; `BIN_MAST_REPORT.md:22-43`). The fix was to retarget the mastery-aware 312-field builder and graft the new day's field block on top; the new fields needed no mastery-aware version of their own. Cross-validation came for free on the all-ELF sets: sets 2 and 9 ran through the ELF-only accepted deriver with 0/324 mismatches each (`day-lessons.md:667-670`; `BIN_MAST_REPORT.md:18`).

The download path used the free `status` link refresher, but one set stalled at 14.9 MB of 36 MB and only cleared when curl hit its `--max-time`; a retry with a fresh capability succeeded and the sha256 was re-verified against `start.json` after the retry (`day-lessons.md:671-674`). The day's new pair stayed ELF64/x86-64 (`e_machine` 62) with a byte-identical HCFG payload in all 11 sets, but the config values were re-seeded per set (set 1 `BR27-447869D7`, set 5 `BR27-185D16FE`; 11 distinct `d27` campaigns, 286 distinct campaign tokens across the bundle) (`day-lessons.md:675-679`; `BIN_MAST_REPORT.md:65-74`). The mastery derivation finished 3,564/3,564 with an independent verifier reporting 1,397 checks and 0 failures (`BIN_MAST_REPORT.md:9-20`).

## Result

Single-solve flag: `07b87d0a3e8c048dddc25c6355176448`, solved at 2026-10-27T13:19:34Z (`ctf_cache.json`, day 27). The `d27` answers derived from the bytes were: `gcc_format` `elf`, `gcc_machine` `62`, `tcc_format` `elf`, `tcc_machine` `62`, and the shared config `campaign` `BR27-000`, `domain` `node-000.day27.example.invalid`, `mutex` `Global\HuntressBR27_000`, `url` `https://node-000.day27.example.invalid/api/BR27-000` (`bin_answers.json`). The mastery mode was also solved, flag `d8c8a01253d789a4784aaab143466bde` at 2026-10-27T13:42:52Z (`ctf_cache.json`).

## What made it hard

The difficulty was bookkeeping, not cryptanalysis. A 37-member archive with 324 fields looks intimidating, but 26 of the 27 groups were verbatim reuse; the risk was silently corrupting the reused fields, which is exactly what a wrong extractor would have done by renumbering the hash questions (`day-lessons.md:650-654`). The config step had two quiet traps: taking the first HCFG hit forward instead of the first valid one backward, and collapsing or re-escaping the `mutex` backslash (`day-lessons.md:643-649`). In mastery the trap became structural - counting the deliveries wrong, or trusting a single-draw deriver against PE containers it was never written for (`day-lessons.md:658-666`).

## Takeaways

- Prove reuse with a regression, not a number: run the prior day's deriver and require 0-diff, 312/312 agreement before deriving anything new (`day-lessons.md:633-636`).
- When a family field is unqualified and the roles must agree, treat it as one shared answer, decoded once (`day-lessons.md:638-642`).
- Read identifiers, counts and orders from records - the archive's central directory, `q.json`, the challenge cache - never from memory or a directory listing (`day-lessons.md:627-629`, `650-660`).
- Re-verify artifact hashes after every retry; a byte count is not a hash (`day-lessons.md:671-674`).

## Sources used

- Skill reference: `references/day-lessons.md`, lines 631-681 (day 27 single-solve notes, lines 631-654; mastery notes, lines 656-679).
- Day 27 solve directory: `BIN_MAST_REPORT.md`, `bin_answers.json`, `bin_mast_ans.json`, `burst_single_solve.json`, and the compiler-attribution single-solve `start.json` and `q.json`.
- Challenge cache: `ctf_cache.json`, day 27 entries for `binary-reverse-engineering-day-27-compiler-attribution` and its `/mastery` mode.
