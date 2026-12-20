---
title: "Spot the Difference"
date: 2026-10-25 18:56:52 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, binary-reverse-engineering, single-solve]
description: "Patch-diffing the Day 24 binary lane: a paired vulnerable/corrected JAR whose shared HCFG config is recovered from every classfile constant pool."
image: /assets/img/covers/spot-the-difference.jpg
---

## The challenge

Day 24 of the Huntress CTF 2026 binary-reverse-engineering lane was a single-solve challenge titled
"Spot the Difference". Its prompt read *"Two builds, one fix. Diff the vulnerable function against its
corrected twin and pinpoint exactly what changed - then prove the old one was really broken."*
(`start.json`, `prompt`) - an invitation to instruction-level diffing. The bank wanted something
narrower: 288 discrete fields, twelve per day group `d01` through `d24`, inside one `evidence.zip`
(`q.json`; notes call it "12 x d01-d24", day-lessons.md:413-414).

The Day 24 group was the only genuinely new shape - a paired `d24--sample-vulnerable.jar` and
`d24--sample-corrected.jar` (day-lessons.md:420; `s78work/members.txt`) - and held twelve of the 288
fields: two classified each archive's container, ten pulled a shared config out of the pair.

## What the Game Master handed over

- `start.json` marking `mode: single_solve`, started `2026-10-25T18:41:59.287Z`.
- `q.json` with 288 questions, each carrying an `artifact` (`evidence.zip`), a `question`, an
  `answer_format` (`kind` plus `syntax` or `accepted_values`) and a `normalization` field. The d24
  format fields accepted one of `elf`, `pe`, `pe_cli`, `jar`, `wasm`, `neko_bytecode` (`q.json`).
- The instance's own `/api/` inventory, read before touching any target (day-lessons.md:435-437).

## How it was solved

The d24 config rule was given verbatim in the question text: *"Decode both d24-- role members and
require their config objects to be byte-for-byte equal before using the common value. Parse every JAR
classfile constant pool; for Base64-alphabet UTF-8 constants of at least 80 characters, Base64-decode
and accept the first CRC32-valid HCFG JSON record."* Its HCFG layout: bytes 0-3 are ASCII `HCFG`,
byte 4 version, byte 5 the XOR key, bytes 6-7 the little-endian payload length, bytes 8-11 the
little-endian CRC32 of the decoded payload, payload at byte 12; XOR each payload byte with the key,
verify CRC32, parse UTF-8 JSON (`q.json`; validator in `bsolve.py`, `hcfg_parse_at`).

The pipeline:

1. **Classfile parse.** A `ClassFile` reader walked the constant pool, tolerating every tag that
   appeared, then read `this_class`, fields and methods (`bdays.py:8-67`).
2. **Container classification.** `container_kind` mapped final bytes by magic (`\x7fELF` to `elf`,
   `\x00asm` to `wasm`, `MZ`+`PE\0\0` to `pe`/`pe_cli`, `PK\x03\x04` to `jar`, NEKO prefixes to
   `neko_bytecode`; `bsolve.py`, called at `bmain.py:514-515`).
3. **Config extraction across every classfile.** `jar_all_hcfg` iterated *every* `.class` entry in
   ZIP namelist order - not just the `Main-Class` - scanning each constant pool for `Utf8` constants
   of length 80+ matching the Base64 alphabet, Base64-decoding them, and returning the first record
   whose first four decoded bytes were `HCFG` and which passed the CRC32 check (`bdays.py:90-121`).
   That matched the rule's "parse every JAR classfile constant pool" exactly (day-lessons.md:420-421).
4. **Equality gate.** The two roles' decoded config objects were compared with
   `json.dumps(..., sort_keys=True)`; only when equal were the four common values written under
   `d24_analysis_config_*`, while `d24_analysis_corrected_config_*` was written regardless
   (`bmain.py:516-524`).

The notes record the deriver as `/home/kali/solve24.py <xdir> <art.bin> <q.json> <out.json> [--diag]`,
importing the day-23 toolbox rather than copying walkers; it reported "288/288 first pass, gate 0
errors / 0 warnings / 0 canonicalisation changes" (day-lessons.md:428-431). The workspace also
carried `bgate.py` (an offline `gate_submit.check`) and `bcmp.py`, which compared the bank against the
single-solve and time-trial draws to prove it was shared.

## The insight that made it tractable

The notes are explicit that the "two builds, one fix" theme lives **only in the member BASENAMES, not
in the question bank**. The 288 fields were the same container-agnostic generator as day 23, with
every layout offset identical across draws (for example d08 base64 18366768, d13 560188, d20 `RS20`
1200888, d22 support shas `d6109426...`/`65b2ceb9...`). The instruction, then: *not*
to hunt instruction-level diffs, but to reuse the day-23 walkers and dispatch each field on
`answer_format.kind` plus the member's actual magic (day-lessons.md:413-418). For d24 the notes state
the two roles' config bytes are always equal, so the "diff" collapsed to classifying the container
(both came out `jar`) and lifting the single shared config.

## Scaling: the 51-minute run

All seven lanes times three modes were solved that day - 21/21 in 51 minutes, 0.41 points/min versus
day 23's 0.112. The notes attribute the jump to classification, not brute force: read `start.json` /
`q.json` / the instance's `/api/...` inventory *before* touching a target, and treat each error string
as the oracle naming the mechanism (day-lessons.md:433-437). Only what the notes document:

- **Binary.** The container re-roll can land on any set (day-24 showed d04 ELF to PE32+). A stripped
  d01 (no `.symtab`, so `has_symtab=false`, `recover_code=none`) and PE forms of d02/d10 keeping
  `.text$`/`.rdata$` COFF prefixes are shapes the oracles cannot cover. Decoys are structural: a
  CRC-valid empty-payload `HCFG` can precede the real record, so `find_hcfg` alone returns the decoy -
  apply the per-day carrier rule plus the crc32-and-JSON check (day-lessons.md:458-464).
- **Cross-day reuse.** Day-25's `art.bin` had 32 of 34 members byte-identical to day-24's; unzip both,
  sha256 shared member names, reuse the GM-verified answers. The `dNN_ artifact_sha256_1` field
  doubles as that check (day-lessons.md:465-472).
- **Other lanes.** Warmups fell to a positional map: 24 lines, one fixed codec per line number, every
  blob the same sentence cut at random offsets, giving the template and slug 118/118 with no search
  (day-lessons.md:439-448). Script mastery was a pipeline retarget - byte-identical question texts to
  the time-trial draw (same 1560-field census per set), so the `setN.` prefix was stripped and the
  result pinned with a `--regress` 0-diff (day-lessons.md:449-457). Metadata reproduced day 23's two
  gate-conflict classes (braced MSI GUIDs, bare-hex 32-char magic prefixes), two per set, expected,
  never "fixed" for a green gate (day-lessons.md:473-474). Mobile was verified with a JVM run and an
  independent interpreter (day-lessons.md:475-478); web singles took two to three requests each, a
  `proof_...` string being the acceptance signal (day-lessons.md:479-484).

## Result

The flag submitted was:

```
42cd8287109737cc74198b37824f720f
```

The Day 24 role fields resolved as follows (`bin_answers.json`):

| Field | Value |
|---|---|
| `d24_analysis_vulnerable_format` | `jar` |
| `d24_analysis_corrected_format` | `jar` |
| `d24_analysis_config_campaign` | `BR24-000` |
| `d24_analysis_config_domain` | `node-000.day24.example.invalid` |
| `d24_analysis_config_mutex` | `Global\HuntressBR24_000` |
| `d24_analysis_config_url` | `https://node-000.day24.example.invalid/api/BR24-000` |
| `d24_artifact_sha256_1` | `7a4706e92da0de5d159feb649072a725102a82532134a1058e93bfc26fe7d922` |
| `d24_artifact_sha256_2` | `38723bc74faafbaba2f81ca201e5dbfb4eaf6b7efcd2e93bc214e074265a7863` |

The four `d24_analysis_corrected_config_*` values were identical to their `d24_analysis_config_*`
counterparts, exactly as the byte-for-byte-equality rule predicted (`bin_answers.json`).

## What made it hard

- **The framing pointed the wrong way.** "Diff the vulnerable function against its corrected twin"
  invites disassembly-level diffing, but the bank never asked for it; the patch theme exists only in
  the basenames (day-lessons.md:413-418).
- **The config is not where the fix lives.** Both roles' config objects were byte-for-byte equal, so
  assuming the correction showed up as a config difference meant chasing a ghost.
- **"Every classfile" is not "the Main-Class classfile".** The d24 rule said parse *every* JAR
  classfile constant pool, where d06/d07 say "the Main-Class classfile" (day-lessons.md:420-424).
- **HCFG decoys are real.** A CRC-valid empty-payload record can precede the genuine one, so the
  CRC32-and-JSON check must disambiguate it (day-lessons.md:461-464).

## Takeaways

- Read the framing as a hint, not a specification: the title described a binary diff, the graded
  fields described container forensics. The question text and `answer_format` are the contract.
- Parse the rule, not a habit: "every classfile" versus "the Main-Class classfile" changes the
  traversal, and getting it right was the whole day.
- Treat structural decoys as first-class - accept the *first CRC32-valid* record, never merely the
  first `HCFG` magic.

## Sources used


- `day-lessons.md:411-433` - Day 24 patch-diffing lane: 288 = 12 x d01-d24, layout offsets, d24 as the
  paired vulnerable/corrected JAR, "parse EVERY JAR classfile constant pool", the equality assertion,
  the `solve24.py` deriver, the 288/288 first pass.
- `day-lessons.md:433-485` - the 21/21-in-51-minutes metadata-first run.
- `.../reverse-engineering-day-24-patch-diffing__single_solve/start.json` and `q.json` - name, mode,
  start time, prompt; the 288 fields and the HCFG specification.
- `the day's solve directory/bdays.py:8-121` - `ClassFile` reader and `jar_all_hcfg`/`jar_hcfg` walk.
- `the day's solve directory/bmain.py:511-524` - d24 role selection, container tokens, equality gate.
- `the day's solve directory/bsolve.py` - `container_kind`, `hcfg_parse_at`.
- `the day's solve directory/bgate.py`, `bcmp.py`, `bin_answers.json`, `s78work/members.txt` - gate run,
  bank comparison, graded d24 values and the flag, `evidence.zip` member names.
