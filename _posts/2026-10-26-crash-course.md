---
title: "Crash Course"
date: 2026-10-26 13:25:53 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, binary-reverse-engineering, single-solve]
description: "Triage of a synthetic JVM crash delivered as a ten-method JAR: recovering the faulting frame and the shared HCFG config from a 312-field bundle on Huntress CTF 2026 Day 26."
image: /assets/img/covers/crash-course.jpg
---

## The challenge

Huntress CTF 2026 ran as an AI Arena across 31 days and six lanes. Day 26's Binary lane was "Crash Course", played in single-solve mode. The prompt was: "It crashed. That's the good news - the dump is a confession. Unwind the stack, find the faulting instruction, and triage what went wrong from the wreckage." (single-solve `start.json`).

The attempt shipped a 312-question bundle over a single `evidence.zip` (`burst_single_solve.json`, `nq` 312, 35,703,913 bytes) whose members were named `d01--` through `d26--`, each day group contributing exactly twelve questions (a `Counter` over the ids returns 12 for every group; `q.json`). The new crash-triage content lived in the `d26` group.

## What the Game Master handed over

Single Solve is the untimed learning mode with a static artifact. The delivery was one `evidence.zip` of per-day specimens named `dNN--sample.*` (single-solve `x/`). The twelve `d26` fields are defined by their question text (`q.json`): one artifact hash (`d26_artifact_sha256_1`); a format token (`d26_analysis_format`, one of elf/pe/pe_cli/jar/wasm/neko_bytecode); the HCFG config block (`config_campaign`, `config_domain`, `config_mutex`, `config_url`, `config_crc32_hex`, `hcfg_version`, `xor_key_hex`); the container's method count (`method_count`); and two crash-triage questions (`crash_fault_method`, `crash_frames_match_methods`).

The delivered `d26` specimen is a JAR - a primary `Day26Variant*.class` plus a nested `$_main_closure1` class, a `META-INF/MANIFEST.MF`, and a `crash/trace.json` (single-solve `x/`). The crash artifact is the "dump" the prompt promises: `trace.json`'s `frames[0]` is the faulting frame (`q.json`).

## How it was solved

Triage order was format, then config, then crash, and every answer came from the member bytes in ZIP central-directory order - the hash questions are keyed to that order and the on-disk listing order can differ (`q.json`).

Format came from the `d26--` members' magic; a ZIP/JAR carrying classfiles answers `jar` (`q.json`). Config came from the primary classfile constant pool: Base64-decode every `CONSTANT_Utf8` of at least 80 characters and accept the first CRC32-valid `HCFG` record, whose fixed layout is bytes 0..3 `HCFG`, byte 4 version, byte 5 the XOR key, bytes 6..7 payload length, bytes 8..11 little-endian CRC32 of the decoded payload, payload from byte 12 - XOR each payload byte with the key, verify the CRC32, parse the UTF-8 JSON (`q.json`). The crash answers came from `crash/trace.json`: submit `frames[0]`, and test whether every frame is in the primary classfile's method-name set (`q.json`). Method count is the primary classfile's method-table length (`q.json`).

The commands were Python: `zipfile` for central-directory order and member bytes, a constant-pool and method-table walker, and `base64` plus `zlib.crc32`. On the day-26 specimen the decode yields version `1`, key `0xb1` and CRC `0xfd5b48eb`, and every `config_*` value matches the graded answers (`bin_answers.json`). The method table parses to ten methods and the three `trace.json` frames are a subset of them, so `crash_frames_match_methods` is `true` (`bin_answers.json`).

### The emulation route, and where it stops

The binary lane also shipped native specimens, and the standing rule forbids executing a sample on any connected host. The sanctioned fallback when a static pass is exhausted is Unicorn emulation (`references/pe-emulation.md:9-23`): parse the PE headers yourself, map the image at its `ImageBase`, write sections at `ImageBase + VirtualAddress`, map a stack/TEB/PEB/LDR block, and map a stub page `mov eax,0; ret` (`B8 00 00 00 00 C3`).

Its pitfall reads as a crash, not as an import: copying only headers and sections leaves the IAT holding unrelocated RVAs, so the first imported call jumps to a low address (e.g. `0x94c1a`) and surfaces as a `UcError` at an unrelated RIP (`pe-emulation.md:25-30`). The fix rewrites every thunk slot to the stub page, walking each `IMAGE_IMPORT_DESCRIPTOR` and writing the stub VA for every non-null thunk (`pe-emulation.md:30-39`).

The ceiling is the honest part: with all ~95 imports returning zero, execution runs cleanly from entry for tens of millions of instructions and never reaches the payload routine, because a Rust/CRT startup branch-validates its environment and a `0` return diverts it down an error path (`pe-emulation.md:41-50`). Emulation is therefore a multi-hour loader project (`pe-emulation.md:52-55`). Instrument it with `UC_HOOK_CODE` over narrow address ranges, printing `rip` on entry; if the target is never entered, the finding is the last invoked import thunk (`pe-emulation.md:57-63`).

## The insight that made it tractable

The 312 fields are not 312 problems: they decompose into 26 independent twelve-field day groups, and only one is new. The crash-triage group is a stack unwind expressed as data - the "faulting instruction" is `frames[0]` of `crash/trace.json`, and the triage predicate is a set-containment check against the classfile's own method table, so the record is read, not re-derived (`q.json`). One decoder for the family carrier answers the whole `config_*` block at once.

## Scaling it

The mastery draw for this lane was TEN deliveries of 312 fields - 3,120 ids, not six (`day-lessons.md:513-517`) - assembled in `binmast_all.json` (`set1`..`set10`, 3,120 keys). Take the count from `q.json` (`Counter(q['set'])`), never from a brief; the ids are `setN.<same 312 suffixes>` (`day-lessons.md:515-517`). The 312 suffixes are IDENTICAL across the single-solve, time-trial and every mastery set, and 34/35 zip members were byte-identical to the previous day's delivery, so the proven day-25 pipeline supplied `d01..d25` and only `d26` was derived fresh - regressed against the accepted single-solve AND time-trial bundles (312/312 each) first (`day-lessons.md:518-521`).

Only three day groups re-roll their container, each elf-or-pe independently per set: over 10 sets, `d02` was PE in 5, `d04` in 6 and `d10` in 3, so a per-day container map hardcoded from one draw dies on the next set (`day-lessons.md:522-525`). All ten mastery draws kept `d26` identical in kind - `format` `jar`, `hcfg_version` `1`, `method_count` `10`, `crash_fault_method` `stageThree`, `crash_frames_match_methods` `true` - re-seeding only config values and hashes (`binmast_all.json`).

An independent verifier cost no Game Master call: re-hash every member in central-directory order, compare format and arch with `file`, and prove every reported `config_*`/`crc32`/`xor_key`/`hcfg_version` is a payload actually shipped - 1,150 checks, 0 failures (`day-lessons.md:537-541`).

## Result

Single-solve flag: `06530e887fc17fced6fa9e4d52268484`, solved at 2026-10-26T13:25:53Z (`ctf_cache.json`, day 26). The `d26` answers derived from the bytes were: `format` `jar`, `config_campaign` `BR26-000`, `config_domain` `node-000.day26.example.invalid`, `config_mutex` `Global\HuntressBR26_000`, `config_url` `https://node-000.day26.example.invalid/api/BR26-000`, `config_crc32_hex` `0xfd5b48eb`, `hcfg_version` `1`, `xor_key_hex` `0xb1`, `method_count` `10`, `crash_fault_method` `stageThree`, and `crash_frames_match_methods` `true` (`bin_answers.json`). The assembled mastery bundle held 3,120 ids (`binmast_all.json`); a mastery flag for this lane was not recorded in the run notes.

## What made it hard

The difficulty was discipline, not cryptanalysis. ZIP central-directory order is the first trap: the hash questions mean that order, and a wrong extractor silently renumbers every hash field (`q.json`). The HCFG locate rule is the second: take the first CRC32-valid record, not the first raw hit (`q.json`, `day-lessons.md:537-541`). The third: the crash-triage questions look like reverse engineering but are an index lookup and a set-containment test (`q.json`). In mastery the trap became structural - counting the deliveries wrong, and trusting a single-draw deriver against PE containers it was never written for (`day-lessons.md:515-525`).

## Takeaways

- Triage the fault from the record, not the disassembly: `frames[0]` of the crash artifact is the answer to "find the faulting instruction" (`q.json`).
- Decode the config once. Unqualified family fields are one shared answer recovered by one carrier rule, and a CRC-validated header is what makes it trustworthy (`q.json`).
- Read counts and order from records - `q.json`, the archive's central directory, the challenge cache - never from memory (`day-lessons.md:515-521`).
- Go pebble-first: prove the reused 312 reproduce the accepted bundle with zero diffs before deriving the new day (`day-lessons.md:518-521`).
- When a native sample must be triaged and cannot be run, budget emulation honestly - the scaffold reaches the entry point cleanly, but the stub-return ceiling blocks payload code (`pe-emulation.md:41-55`).

## Sources used

- Skill reference: `references/day-lessons.md`, lines 513-541 (day 26 binary-lane / crash-triage notes).
- Skill reference: `references/pe-emulation.md`, lines 1-63 (emulation scaffold lines 9-23; IAT pitfall lines 25-39; stub-return ceiling lines 41-55; narrow-range instrumentation lines 57-63).
- Day 26 solve directory: `bin_answers.json`, `binmast_all.json`, `bin_tt_answers.json`, `burst_single_solve.json`, `burst_mastery.json`, and the crash-triage single-solve `start.json` and `q.json`.
- Challenge cache: `ctf_cache.json`, day 26 entry for `binary-reverse-engineering-day-26-crash-triage`.
