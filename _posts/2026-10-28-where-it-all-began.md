---
title: "Where It All Began"
date: 2026-10-28 13:01:37 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, metadata-forensics, single-solve]
description: "Recovering a GPT partition-start-LBA sequence from disk-001.img in the Day 28 metadata forensics single-solve draw of Huntress CTF 2026."
image: /assets/img/covers/where-it-all-began.jpg
---

## The challenge

"Where It All Began" was the Day 28 challenge in the Metadata Forensics lane of Huntress CTF 2026, played through the event's AI Arena Game Master. The prompt framed the puzzle around disk-image forensics: "Disk images hold every previous artifact family in context. Recover partition layouts, locate evidence by offset, and prove which image was rebuilt from an incomplete source" (`start.json:8`). The lane is a metadata census — each draw ships an encrypted evidence bundle and asks for a fixed set of file-metadata facts derived from the artifacts' own bytes, not from the prose (`metadata-lane.md:7-10`).

The draw I had was the single-solve instance, `metadata-forensics-day-28-where-it-all-began` (`start.json:7`). It posed exactly one field, `d28-disk-001-disk-partition-start-lba-sequence` — "Determine disk.partition_start_lba_sequence for disk-001.img" (`q.json:3-10`) — and it was solved from real bytes on 2026-10-28, returning the flag (`start.json:2-5`). Day 28 is where the GPT disk-image family first appears in the lane (`metadata-lane.md:37`), which is exactly what the challenge title nods at.

## What the Game Master handed over

A `start` returned the single-solve record: a static artifact named `metadata-day-28-evidence.zip` wrapping `disk-001.img`, and one question object whose `answer_format` is `kind: json` — "compact valid JSON array with exact values and order; no Markdown or explanatory text" (`q.json:6-9`) — normalised by `trim` (`q.json:10`). So the expected value is a bare JSON array of integers, in the image's own order.

The same challenge also had time-trial and mastery draws shipping the same census at larger scale. The time trial asked 33 fields (`meta_tt_ans.json`); the mastery asked 396 — twelve `evidence-NN.zip` sets running the same 33-field template (`day-lessons.md:730`, `meta_mast_ans.json`). Each set carries the full fixture inventory beside the flat note/roster text files, plus `disk-001.img`. The per-set archives use the lane's standard `infected` password, and a `7z x` that omits `-pinfected` writes silent 0-byte members and still exits 0 — so the password must be passed and member sizes asserted before deriving anything (`metadata-lane.md:8-10`).

## How it was solved

The field is a GPT partition-layout read. `disk.partition_start_lba_sequence` is the ordered list of each partition's starting LBA, taken from the GPT partition-entry array (`metadata-lane.md:37`):

- The protective MBR sits at LBA 0 with the `0xAA55` signature and a single type-`0xEE` partition describing the GPT (`metadata-lane.md:37`).
- The GPT header (`EFI PART`) is at LBA 1; it names the partition-entry array's starting LBA and the per-entry size.
- Each partition entry is 128 bytes, and the `StartingLBA` field is the little-endian unsigned 64-bit value at entry offset **32** (0x20) — the first field of the entry (`metadata-lane.md:37`, `day-lessons.md:726-728`).

Reading the first `NumberOfPartitionEntries` used entries and emitting each entry's `StartingLBA` in array order yields the sequence. Independent tools corroborate the same numbers: `sgdisk -p` and `fdisk` agree exactly on the layout (`metadata-lane.md:37`). The lane's own diagnostic of the time-trial image records the GPT geometry the deriver stands on — partition-entry array at LBA 2, entry size 128 bytes, 128 slots (`meta_tt_diag.json:8-11`).

Two encoding conventions apply to the answer. It must be emitted as **compact** JSON; `json.dumps`'s default `", "` separators fail every `json` field in this lane. And unlike the lane's other derived arrays, the partition sequence is not sorted — it is read in GPT entry order. The per-day note lists the arrays that *must* be sorted ascending (zip central-directory names, OOXML relationship targets, `macho.cpu_type_set`, and the synthesis array); the disk sequence is deliberately not among them (`day-lessons.md:329-332`).

The recorded values, one per draw, are short lists: the time trial is `[76,127,213]` (`meta_tt_ans.json:26`) and the mastery sets run from `[103,234,250,357]` in set 1 (`meta_mast_ans.json:33`) down to single-entry sequences such as `[369]` in set 2 (`meta_mast_ans.json:66`). The count of entries varies per image, so the value must be read per artifact, never assumed.

## Dead ends and wrong turns

1. **`StartingLBA` at the wrong offset.** The tempting read is entry offset 16; the correct field is at offset 32 (`metadata-lane.md:37`, `day-lessons.md:728`). The two are close enough that a mis-offset read still yields plausible small integers — exactly the wrong-but-credible answer the lane is built to catch.
2. **Applying the sort rule.** The lane's other arrays are "SORTED ASCENDING" and document order was rejected twice elsewhere (`day-lessons.md:329-332`). Carrying that rule onto the partition sequence re-orders entries that are meant to stay in GPT entry order.
3. **Trusting the prose.** The prompt talks about locating "evidence by offset" and proving "which image was rebuilt from an incomplete source" (`start.json:8`); the graded value is a byte-derived partition list. The narrative is framing, not specification.
4. **The gate-versus-grader value forms.** Two shapes in this lane are accepted by the Game Master but rejected by the local `gate_submit.py`: a braced MSI `product_code_guid` and a bare-32-hex magic prefix (`metadata-lane.md:81-88`, `day-lessons.md:333-339`). On the day-28 time trial and mastery these produced exactly two rejects per set and nothing else (`day-lessons.md:730-732`); the GM-accepted form is kept and never "fixed" to make the gate green.
5. **Re-deriving from the local working copy.** The single-solve draw's static artifact was not persisted into the run's working copy (its `x/` extract directory is empty), so the solve could not be re-verified from local bytes the way the time-trial and mastery draws were.

## Result

The single-solve draw was solved: the Game Master returned `CORRECT` and the flag (`start.json:2-5`):

```
067cf9eed3b7cf417a77de4cc75e5235
```

The exact array submitted for the single-solve draw is not recorded in the run notes — the bundle that field came from was never written to the local working copy. The same field derived from the shipped bytes in the time-trial and mastery draws is recorded — for example `[76,127,213]` (`meta_tt_ans.json:26`) — and the field family is graded identically across all three modes (`metadata-lane.md:7`).

## Takeaways

- Read the artifact, not the prompt. The graded truth is in the shipped bytes; the challenge prose is framing, and "the impossible claim" or "rebuilt from an incomplete source" language is misdirection.
- GPT partition math is fixed offsets: the protective MBR is type `0xEE`, and a partition's `StartingLBA` is the little-endian u64 at partition-entry offset 32 — not 16.
- Not every array in the lane is sorted. The partition sequence follows GPT entry order; `sorted()` is the accepted form only for the families the day note names.
- Keep the GM-accepted value form where the local gate and the grader disagree, and record the conflict rather than bending the value.
- The cheapest end-to-end proof a solve came from the shipped bytes is to re-extract with the password, SHA-256-diff every member against the deriver's input tree, and re-run the deriver — which is also why the absent single-solve bundle is worth calling out.

## Sources used

- `references/metadata-lane.md` — lines 7-10 (family map, `infected` password, silent 0-byte extraction), 37 (the GPT `disk-partition-start-lba-sequence` field), 81-88 (the two gate defects).
- `references/day-lessons.md` — lines 329-339 (sorted-array rule and the two GM-accepted, gate-rejected forms), 726-732 (Day-28 metadata lane: GPT field offset, time-trial/mastery sizes and the clean gate signature).
- Challenge cache `…/data-forensics-day-28-where-it-all-began__single_solve/` — `start.json:2-11`, `q.json:3-10`, and `x/` (empty; static inspection only).
- `meta_tt_ans.json:26` (time-trial disk value); `meta_tt_diag.json:8-11` (GPT geometry probe); `meta_mast_ans.json` (12 sets × 33 = 396 ids, including the per-set disk sequences).
