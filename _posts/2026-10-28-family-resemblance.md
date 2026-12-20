---
title: "Family Resemblance"
date: 2026-10-28 13:20:06 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, binary-reverse-engineering, single-solve]
description: "Clustering a 28-day binary catalogue into one real family by decoding the shared HCFG config record while excluding the look-alike false friend, and re-proving it on a re-seeded time-trial draw."
image: /assets/img/covers/family-resemblance.jpg
---

## The challenge

The prompt was vague: "These binaries might be related - or they might just look alike. Cluster them by behavior, watch out for false friends, and sort the family from the strangers." The lane was binary-reverse-engineering, the mode single_solve, and the artifact a single `evidence.zip` of `d01--` through `d28--` members - a 28-day catalogue of executables in mixed container formats.

The scored bundle was 392 questions, exactly 14 per day. Day 28 was the point of the exercise. It shipped three members - `family-a.elf`, `family-b.elf` and `false-friend.elf` - asking each one's container classification and ELF `e_machine`, plus a shared configuration: four fields (`campaign`, `domain`, `mutex`, `url`) to be read from the *common* family value, with an explicit instruction to decode `family-a.elf` and `family-b.elf`, require their config objects to be byte-for-byte equal, and not to use `false-friend.elf`. A separate field pulled the false friend's own `campaign`. The job reduced to proving which two members are one family and which is the stranger.

## What the Game Master handed over

A single downloaded artifact (`evidence.zip`) and a 392-object question list, which is the real specification. The container vocabulary was fixed (`elf`, `pe`, `pe_cli`, `jar`, `wasm`, `neko_bytecode`), the machine field was the raw unsigned base-10 ELF `e_machine`, and `d28_artifact_sha256_*` required SHA-256 over the exact bytes of `d28--` members taken 1-based in ZIP central-directory order. The config fields spelled out the HCFG record layout used throughout: magic, version, one-byte XOR key, little-endian payload length and CRC32, and payload from byte 12.

## How it was solved

For day 28 the rule was to scan *backward* from the end of the member for literal `HCFG` magic and accept the first CRC32-valid decoded JSON record, then read `campaign` / `domain` / `mutex` / `url` from it. Running that reader over `family-a.elf` and `family-b.elf` produced two byte-identical config objects; the false friend's record validated the same way but carried a different `campaign`, exactly what "stranger" should look like.

Everything else was re-derived from the delivered bytes: `build(z, x) = mast27.build(z, x) + add_d28_extra(z, x)`, i.e. 312 container-aware fields plus 54 role-pair fields plus the 14 new day-28 fields, for 392 (BIN_MAST_REPORT.md:13-19). An independent verifier was written with its own ELF / PE / CLR / JAR / WASM / HCFG / PK19 / RS20 parsers, using `sha256sum` and `readelf` as a second opinion and importing none of the deriver's code (BIN_MAST_REPORT.md:65-70). Symbol counts were cross-checked with `readelf -sW` parsed in Python - `L.split(None, 7)` over the `.symtab` block - not an awk filter, because readelf's columns shift per row (day-lessons.md:710-713). The run asserted `checked == len(bundle)` and `unchecked == 0`, so a field that skipped every check could not masquerade as a pass (day-lessons.md:694-698).

## The insight that made it tractable

A time-trial draw keeps an artifact's *structure* and re-seeds only its values, so an accepted single-solve deriver stays valid - but that has to be proven. Run the deriver against the time-trial bytes and require zero assertion failures, and *separately* re-derive the single artifact and require 392/392 agreement with the accepted `bin_answers.json`; that regression, not the time-trial run itself, licenses reuse of the deriver (day-lessons.md:683-687).

The cheap corroboration is to count candidates rather than values: every HCFG candidate per member - literal, base64-carried, JAR constant-pool, and PK19/RS20 overlay hits - came out identical in both draws. A differing candidate *count* (never a value) means a pick heuristic must be re-derived; `d22` keeps exactly two literal records with the same CRC32, so the first-wins pick is unambiguous, and `d19`'s config is reachable only through the PK19 payload (day-lessons.md:688-693).

The second insight is scope: the unqualified `dNN_analysis_config_*` fields of a family group are its *shared* config. For day 28 the group is three members, and unioning the config records over all three pulls in the false friend's `FF28-*` campaign and fails a correct bundle, so the check must be scoped to family-a / family-b with their payloads asserted byte-identical (day-lessons.md:699-703).

## Handling the re-seeded draw

The time-trial variant re-seeded the values across all 392 fields while keeping the layout, and the id set (392) was identical between the single and time-trial draws. The values moved:

| field | single_solve | time_trial |
| --- | --- | --- |
| `config_campaign` | `BR28-000` | `BR28-72134514` |
| `config_domain` | `node-000.day28.example.invalid` | `edge-ce32f2c9.day28.example.invalid` |
| `config_mutex` | `Global\HuntressBR28_000` | `Global\Huntress8687B6F1C7B7` |
| `config_url` | `https://node-000.day28.example.invalid/api/BR28-000` | `https://relay-ba712640.day28.example.invalid/stage/34946185f6` |
| `false_friend_config_campaign` | `FF28-000` | `FF28-6835EFEA` |

The structural fields did not move: the three `_format` values stayed `elf` and the three `machine` values stayed `62` (x86-64) in both draws. The same deriver re-derived the time-trial draw and agreed 392/392 with the accepted `bin_tt_ans.json` (BIN_MAST_REPORT.md:26). At mastery scale it ran on 12 independent re-seeded draws - 12 x 392 = 4,704 fields - each grading 392 checked with 0 failures (BIN_MAST_REPORT.md:3-4, 39-54). The notes separately record a re-encoded *script-lane* draw for the same calendar day, in which every script fixture was folded into a layered `LYR-` form a builder carrying only the uppercase `HEX`/`FRAG`/`B64`/`HB64` table could not read (day-lessons.md:715-720); that is a different lane, not this binary challenge.

## Result

The family resolved to `family-a.elf` and `family-b.elf` with a byte-identical config, and `false-friend.elf` excluded. The challenge flag was:

```
4ce756c7a3475beb46a26fac73ee8752
```

solved 2026-10-28T13:20:06Z.

## What made it hard

- **The false friend is hard to spot by eye.** It parses as ELF and reports the same `e_machine` (62) and format as the real family members; only the decoded config separates it, and unioning config across all three is the trap.
- **`d10_analysis_section_count` was new and container-dependent.** It was worded for ELF `e_shnum`, but only `d02`, `d04` and `d10` change container across draws, and `d10` ships as PE32+ in 7 of the 12 mastery draws (BIN_MAST_REPORT.md:56-58). It had to be answered as the container's own section-table entry count - ELF `e_shnum` (27) or PE `NumberOfSections` (9) - not the literal wording (BIN_MAST_REPORT.md:72-82; day-lessons.md:733-735).
- **Identical fields between draws need a reason.** Only structural fields and answers derived from static delivery support or from *names* rather than bytes may legitimately match across a re-seed; `d18`/`d26` digest ELF-symbol and classfile-method name sets, which the generator does not re-seed. Any other identical config or hash field is a derivation bug, not a coincidence (day-lessons.md:704-709).
- **Two mastery draws ship a stripped `d01`** with no `.symtab`, so `has_symtab=false`, `recover_code=none`, and the symbol/disassembly answers are legitimately empty (BIN_MAST_REPORT.md:60-62).
- **The readelf trap**: an `NF>=8` awk pipeline over-reported symbol counts (747 vs the true 771) because readelf's columns differ per row; only the Python split agreed (day-lessons.md:710-713).

## Takeaways

- Prove structure-preservation before reusing a deriver across a re-seeded draw: re-run it, require zero assertion failures, and reproduce the accepted single-solve bundle before trusting a time-trial value.
- Count candidates, not values, to detect heuristic drift - two draws can share a value while their record counts diverge.
- A family group's shared config must exclude the false friend; unioning over the group silently corrupts a correct answer.
- Write independent parsers as a second opinion and assert coverage, not just absence of failures.
- When a field is container-rollable, answer the container's own rule; a literal reading will be wrong on some draws.

## Sources used

- `references/day-lessons.md` - 681-693 (binary time-trial draw: structure re-seeded, candidate-count corroboration); 694-698 (independent re-derivation, coverage assertions); 699-703 (shared family config, false-friend exclusion); 704-709 (legitimate identical fields across a re-seed); 710-713 (readelf symbol-count pitfall); 715-720 (the separate re-encoded script-lane draw)
- `the day's solve directory/BIN_MAST_REPORT.md` - 3-4, 15 (4,704-field bundle and the 392-field build formula); 25-27 (single 392/392 and time-trial 392/392 regressions); 43-58 (per-set container table; only d02/d04/d10 roll); 60-62 (stripped d01); 65-70 (independent verifier); 72-82 (the `d10_analysis_section_count` decision)
- `the day's solve directory/q.json` - field definitions, HCFG record layout, container vocabulary
- `the day's solve directory/bin_answers.json`, `bin_tt_ans.json`, `bin_mast_ans.json`, `burst_single_solve.json` - accepted single/time-trial/mastery bundles and the 392-field try
