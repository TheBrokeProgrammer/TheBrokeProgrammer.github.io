---
title: "Page Me Maybe"
date: 2026-10-25 16:22:10 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, metadata-forensics, single-solve]
description: "Recovering sqlite.page_size_bytes from an encrypted evidence bundle during Huntress CTF 2026 Day 23 in the metadata forensics lane."
image: /assets/img/covers/page-me-maybe.jpg
---

## The challenge

"Page Me Maybe" was the Day 23 challenge in the Metadata Forensics lane of Huntress CTF 2026, played through the event's AI Arena Game Master. The prompt framed the puzzle around application-database forensics: "Application databases have been copied, truncated, embedded, and mislabeled. Validate page geometry, connect databases to parent applications, and find the impossible claim" (`start.json:6`). The lane is a metadata census: each draw ships an encrypted evidence bundle and asks for a fixed set of file-metadata facts derived from the artifacts' own bytes, not from the prose.

The draw I had was the single-solve instance, `metadata-forensics-day-23-page-me-maybe`. It posed exactly one field, `d23-sqlite-001-sqlite-page-size-bytes` — "Determine sqlite.page_size_bytes for database-001.sqlite" (`q.json:3-10`) — and it was solved from real bytes on 2026-10-25, returning the flag.

## What the Game Master handed over

An `op=start` call returned the single-solve record: a static artifact named `metadata-day-23-evidence.zip` with declared SHA-256 `f2540b81c5f76f7467452c021d3b84363185525ae894134ee13da209146781f2`, and one question object (`start.json:9-27`, `q.json:2-11`). The bundle unpacks to a single fixture, `database-001.sqlite`, which is 12,288 bytes — three 4,096-byte pages. The question's `answer_format` is `kind: integer`, base-10, no units (`q.json:6-9`), so the expected value is a bare number.

The same challenge also had time-trial and mastery draws that shipped the *same* census at larger scale: the time trial asked 28 fields, and the mastery asked 196 — seven `evidence-01.zip`…`evidence-07.zip` sets, each running the same 28 question templates with a per-set choice of flat-file facts (`day-lessons.md:323-327`). Each set carries the same fixture inventory — image, document, PE/.NET, MSI, LNK, media, ELF, Mach-O, APK, JAR and SQLite fixtures — beside the flat note/roster text files (`…_time_trial/x/`). The sets are `evidence-NN.zip` with password `infected`; a `7z x` that omits `-pinfected` writes silent 0-byte members and still exits 0, so the password must be passed and member sizes asserted before deriving (`metadata-lane.md:8-10`).

## How it was solved

For the single field the extraction is direct header parsing. A SQLite database begins with the 16-byte magic `SQLite format 3\0`; the page size is the big-endian unsigned 16-bit value at offset 16 in the file header (`metadata-lane.md:32`; `day-lessons.md:348-349`). Reading the shipped bytes:

```bash
python3 - <<'PY'
import struct
d = open('x/database-001.sqlite','rb').read()
assert d[:16] == b'SQLite format 3\x00'
print(struct.unpack('>H', d[16:18])[0])   # -> 4096
PY
```

The header bytes at offset 16 are `0x10 0x00` = 4096, and the file is 12,288 bytes = 3 × 4096, confirming 4,096 as the page size — the accepted answer (`meta_ans.json:1`). `file(1)` corroborates the container ("SQLite 3.x database … database pages 3").

The larger draws exercise the whole lane's field families, and the same deriver is reused across them (`meta_tt_solve23.py`). Broadly the census splits into three families (`metadata-lane.md:12,41-49`):

- **Structural fields**, read from container internals with Python `struct` and small libraries: JPEG SOF and PNG IHDR dimensions, the `%PDF-x.y` header, ZIP EOCD entry count and central-directory names, PE COFF machine / entry-point RVA / version `OriginalFileName` (`pefile`), .NET MVID (`#GUID` stream), MSI product code (`msiinfo export … Property`), LNK LinkInfo `LocalBasePath`, OOXML external relationship targets (every `.rels` member), the e-mail `Message-ID`, media audio codec and video dimensions, ELF `e_machine`, Mach-O `cpu_type_set`, APK package name (binary AXML), JAR main class, SQLite page size.
- **Flat-file facts**, computed by digest/size over the note, roster, and their renamed copies (`hashlib`, `os.path.getsize`).
- **Synthesis**, a compact JSON array of named files ordered by their ascending full-file SHA-256 (`metadata-lane.md:49`).

The tools were deliberately mundane — `struct`, `hashlib`, `zipfile`, `re`, `pefile`, `msiinfo`, `strings`, `exiftool`, `sqlite3` — with independent cross-checks in `file(1)` and `exiftool` (`meta_mast_gate_conflicts.md:80-82`).

## The insight that made it tractable

First, **read the artifact, never the prose**. The challenge text talks about "the impossible claim", but the graded values are all byte-derived; the framing is misdirection, and the answer always lives in the shipped bytes.

Where an obvious reading is untrustworthy, the lane's rule is **probe, not derive**: its cluster relation (`relation.identical_sha256_groups`) accepts only a nested-basename shape, testable one candidate per request, since rejected batches return no feedback (`metadata-lane.md:51-71`). It did not appear on day 23, but the principle is the same.

Second, **trust the grader over the local gate.** Two field forms are accepted by the Game Master but rejected by the local `gate_submit.py` check, and both must be written anyway (`metadata-lane.md:81-88`; `day-lessons.md:333-339`):

1. `msi.product_code_guid` keeps its braces (`{XXXXXXXX-…}`); the gate's GUID regex cannot match braces, but the MSI `Property` value is itself braced (`meta_mast_gate_conflicts.md:18`).
2. A 16-byte magic prefix is 32 lowercase hex characters with no `0x` prefix; the syntax literally says "use no 0x prefix", but the gate's `"0x prefix" in syntax` substring test mis-routes the field (`meta_mast_gate_conflicts.md:19`).

The mastery run reported exactly 14 gate rejects — 7 MSI GUIDs and 7 magic prefixes — against 182 passing fields, all in those two classes (`meta_mast_gate_conflicts.md:10-13`, `meta_mast_gate_run.txt:9-11`).

Two further traps mattered. Every derived JSON array is **sorted ascending** — ZIP member names, OOXML targets, `macho.cpu_type_set`, and the synthesis order — even though the syntax says "exact values and order"; document order was rejected twice (`day-lessons.md:329-332`). And SQLite's page size has a **documented exception**: the on-disk value `1` encodes 65,536-byte pages, not 1 (`1 ⇒ 65536`), and the field is emitted as a string under the integer kind (`day-lessons.md:348-349`, `meta_mast_gate_conflicts.md:60-62`). Across the mastery sets the real page sizes spanned 1,024, 2,048, 4,096, 16,384, 32,768 and 65,536 (the encoded `1` in set 3), so the value must be read per artifact, never assumed.

## Result

The single-solve answer was `4096`, submitted under `d23-sqlite-001-sqlite-page-size-bytes`; the Game Master returned `CORRECT` and the flag:

```
9f3191f35556a6eaab9d1f89b26d6737
```

## What made it hard

Nothing in the single field is cryptographically hard; the difficulty is convention, not complexity. The page-size encoding exception, the two gate-versus-grader conflicts, and the sorted-array rule are exactly the kind of "obvious" assumptions that produce a plausible wrong answer. At mastery scale the multiplier is volume: 196 fields across seven sets, where a single stray or mis-formatted id can fail a whole all-or-nothing bundle (`day-lessons.md:326-327`). The lane rewards precise byte-reading and a documented record of which form the grader accepts, not cleverness.

## Takeaways

- The challenge prose is a narrative; the graded truth is in the artifact bytes — parse the magic, not the label. An `.wav` can conceal an M4A/`aac` stream, and a `.sqlite` page size is a single header field (`day-lessons.md:340-344`).
- A local validation gate is not the grader. When the gate and the grader disagree on a field's written form, keep the GM-accepted form and record the conflict rather than bending the value.
- Serialize-derived values follow the grader's conventions: sort arrays ascending, honour the SQLite `1 ⇒ 65536` encoding, emit integers as strings where the kind demands it.
- The cheapest end-to-end proof a solve came from the shipped bytes: re-extract with the password, SHA-256-diff every member against the deriver's input tree, and re-run the deriver (`day-lessons.md:315-319`).

## Sources used

- `references/metadata-lane.md` — lines 1-106 (field-family map; SQLite/structural/flat/synthesis families; artifact fetch; the two gate defects).
- `references/day-lessons.md` — lines 315-376 (Day-23 metadata lane: grader conventions, sorted-array rule, the two gate conflicts, media/LNK/sqlite derivations).
- Challenge cache `…/metadata-forensics-day-23-page-me-maybe__single_solve/` — `q.json`, `start.json`, and `x/database-001.sqlite` (header verified: `SQLite format 3\0`, BE u16 @ 16 = 4096).
- `meta_ans.json`; `metadata/day23_metadata_submission_log.md` and `metadata/status_verified.json`.
- `meta_tt_bundle.json`, `meta_tt_answers23.json`, `meta_mast_answers.json`, `meta_mast_gate_conflicts.md`, `meta_mast_gate_run.txt`.
- Solver: `meta_tt_solve23.py`.
