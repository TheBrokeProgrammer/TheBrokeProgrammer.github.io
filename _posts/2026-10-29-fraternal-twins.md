---
title: "Fraternal Twins"
date: 2026-10-29 13:08:34 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, binary-reverse-engineering, single-solve]
description: "Diffing two optimisation-level variants of one ELF64 binary and recovering the shared, CRC32-validated configuration record the Game Master graded."
image: /assets/img/covers/fraternal-twins.jpg
---

## The challenge

Day 29 of the binary-reverse-engineering lane was a single-solve task called Fraternal Twins. The Game Master set the scene precisely: "Two binaries, same source, different compiler moods. Diff the variants, account for every optimization, and prove they're semantically the same program." Single Solve was the untimed learning mode, so there was no variant redraw and no retry to fall back on (variant-farming-and-answer-formats.md:39): whichever answer went in first was the graded one.

The job was therefore a disciplined binary diff, not an algorithm to crack: compare the two builds byte for byte, show that every point of divergence is consistent with the optimiser's freedom, and extract the configuration artefact the two builds were supposed to share intact.

## What the Game Master handed over

The handover was a single `evidence.zip` artifact plus a question bundle of 406 graded fields. Only fourteen belonged to Day 29; the remainder had been carried forward, because each day the bundle grows by one fourteen-field "role-pair" group rather than by a new file format. The Day-29 set was therefore the entire Day-28 392-field bundle (`d01..d28`) plus fourteen new `d29` fields (day-lessons.md:745-746).

The fourteen Day-29 fields pivoted on two role members and fell into three families:

- two member hashes, `d29_artifact_sha256_1` and `d29_artifact_sha256_2`, taken in ZIP central-directory order;
- a per-role format/machine pair, `unoptimized_format`, `unoptimized_machine`, `optimized_format`, `optimized_machine`;
- a shared `config_*` group (campaign, domain, mutex, url) required to be byte-for-byte equal across both role members, plus an `optimized_config_*` group read from the "O3" member alone.

Those field definitions came straight from the draw's `q.json`; the "account for every optimization" phrasing pinned the two role members as an unoptimized ("O0") and an optimized ("O3") build of the same source.

## How it was solved

Two obstacles had to be cleared first.

The first was the container. The `evidence.zip` members were AES-encrypted: each carried `compress_type 99` with `flag_bits 0x1`, so Python's `zipfile` refused them with "That compression method is not supported", and every central-directory CRC read as `0x0` — there was no CRC to check against (day-lessons.md:757-759). The members were re-extracted with `7z x -pinfected` into a fresh directory and SHA-256-compared against the delivered `x/` tree before any answer was trusted; 42 of 42 matched, the only proof that the derived bytes really were the shipped bytes (day-lessons.md:760-762; variant-farming-and-answer-formats.md:83).

The second was provenance for the carried fields. A prior-day deriver hard-asserts its own id scope against `dirname(zpath)/q.json`, so running it directly on the Day-29 artifact aborted on the fourteen underived `d29_*` ids. The fix was to reuse it through a mirror directory holding the earlier day's `q.json` beside a symlink to the real artifact, leaving the current day's id-scope assertion on the real `q.json` (day-lessons.md:750-756). Constraining the carry-over on bytes then confirmed the reading: 40 common members were SHA-256-identical to the Day-28 delivery and all 392 common question objects were byte-identical, so 392 of 392 carried fields were re-derived against the Day-28 GM-correct answer file (day-lessons.md:747-749).

With the bytes in hand the diff itself was small. Both d29 role members were ELF64, x86-64 (`e_machine` 62), 43,931 bytes each. A byte-by-byte comparison showed they differed in only twelve bytes, in four short runs: one byte in `.text`, two five-byte runs in `.data`, and a single trailing byte in the data region. Everything else, including the full 387-byte trailing overlay, was identical — the two builds were plainly the same program, and the divergence was confined to the handful of bytes the optimiser was free to change.

The graded artefact lived in that identical overlay. Both members carried exactly one literal `HCFG` record, appended immediately after the section header table: `e_shoff` (41,688) plus 29 section headers of 64 bytes landed on offset 43,544, exactly where the ASCII magic `HCFG` began (day-lessons.md:767-769). The record uses the lane's fixed grammar (magic, version, one-byte XOR key, little-endian payload length, little-endian CRC32, then XOR-masked payload). Both decoded cleanly: version 1, one-byte key `0xe1`, a 375-byte payload whose CRC32 (`0x78a90ef3`) validated, and identical parsed JSON — campaign `BR29-000`, domain `variant-000.day29.example.invalid`, mutex `Global\HuntressBR29-000_000`, url `https://variant-000.day29.example.invalid/v/BR29-000`. The two overlays were literally the same 387 bytes, which is the byte-for-byte-equal shared config the fields demanded.

## The insight that made it tractable

"Prove they're semantically the same program" sounds like a free-form judgement call, but the challenge had already bounded the comparison. Once the container was open the diff was twelve bytes, so the correct move was not to reconstruct the whole program but to show that the divergence was confined to code the optimiser owns while the embedded configuration — the part the answer fields actually asked about — was bit-identical across both builds. Anchoring the overlay to `e_shoff + 29*64` also reduced a "scan for magic" hunt to a single arithmetic check, and the lane's rule to assert "exactly N literal HCFG candidates" guaranteed a planted decoy could not slip in unnoticed (day-lessons.md:769).

## Result

- Flag: `37c988c08962b4fccb5b7f1b1cc89139`
- Solved 2026-10-29 13:08:34 UTC, single-solve mode, binary-reverse-engineering lane. In this lane the submitted value and the reported flag are the same bare, 32-character lowercase hex string (variant-farming-and-answer-formats.md:61-64).

The run notes did not record the exact wall-clock time spent on the Day-29 group.

## What made it hard

The graded work was a small diff, but three things stood between the solver and that diff. The AES-encrypted container had to be opened by a tool that honours method 99, and the members re-extracted and hashed against the delivered tree before any derived byte could be trusted. The carry-over plumbing could not be reused naively, because the prior-day deriver asserts its id scope against the `q.json` next to its input; the mirror-directory trick was required (day-lessons.md:747-756). And the Day-29 shape followed the Day-27 layout rather than the Day-28 one — a shared `config_*` group plus an `optimized_config_*` group read from the optimized member alone (day-lessons.md:763-766). Reading the config from whichever member happened to be first would have answered the wrong question.

## Takeaways

- Open the container first and prove the bytes. Without the 7z re-extraction and the 42/42 SHA-256 match, every "derived" field would have been an unverified claim about bytes that might never have shipped.
- Diff on bytes, not on impressions. The two "fraternal twins" differed by twelve bytes; that number is a proof, "they look the same" is not.
- Reuse a proven deriver through a mirror directory when it hard-asserts an id scope, rather than forking or patching it.
- Let the question text scope the artefact, and respect lane answer shapes: binary, metadata and script lanes take a bare 32-character lowercase hex string (variant-farming-and-answer-formats.md:61-64).

## Sources used

- `day-lessons.md` — the `huntress-ctf-game-master` skill's `references/day-lessons.md`, lines 743-771 ("Day 29 (binary single-solve \"variant diffing\")"): bundle growth, mirror-dir reuse, the AES/7z extraction proof, and the d27-shaped d29 record.
- `variant-farming-and-answer-formats.md` — same skill `references/` directory, lines 39 (Single Solve has no retry), 61-64 (per-lane answer strings), and 83 (WinZip-AES method 99 needs 7z).
- The Day-29 single-solve draw under the day-29 solve tree: `start.json` (name, prompt, artifact SHA-256, 406-field `answer_ids`) and `q.json` (the fourteen `d29` field definitions), with `bin_answers.json` / `bin_tt_ans.json` / `bin_mast_ans.json` supplying the values.
- Direct inspection of the two delivered d29 role members (ELF64 x86-64, 43,931 bytes each).
