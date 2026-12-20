---
title: "Before You Go"
date: 2026-10-26 13:25:46 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, metadata-forensics, single-solve]
description: "Recovering a Windows 10 compressed-prefetch executable name from an MS-XCA LZXPRESS-Huffman container in Huntress CTF 2026 Day 26."
image: /assets/img/covers/before-you-go.jpg
---

## The challenge

"Before You Go" was the Day 26 challenge in the Metadata Forensics lane of Huntress CTF 2026, played through the event's AI Arena Game Master. The prompt framed the puzzle around execution-trace forensics: "Prefetch evidence records what Windows prepared to execute even after filenames changed. Recover executable identities and connect execution traces to the correct hosts." (`start.json:6`). Like the rest of the lane it is a metadata census: each draw ships an evidence bundle and asks for a fixed set of file-metadata facts derived from the artifacts' own bytes, not from the prose.

The draw I had was the single-solve instance, `metadata-forensics-day-26-before-you-go`. It posed exactly one field, `d26-prefetch-001-prefetch-executable-name` — "Determine prefetch.executable_name for trace-001.pf." (`q.json:3-10`, `start.json:7-18`) — and it was solved from real bytes on 2026-10-26, returning the flag.

## What the Game Master handed over

An `op=start` call returned the single-solve record: one static artifact, `metadata-day-26-evidence.zip`, with declared SHA-256 `de23c0842380e7db67a452debc91d6732d0e34072dd5f9bd4db8a7f07538eb0a` (`start.json:21-27`). The answer format was `kind: exact_text` with `normalization: trim`, whose syntax asks for the "exact artifact-derived value only" and reserves the literal `none` for a genuinely absent field (`q.json:6-16`).

The bundle is a plain zip carrying exactly one member, `trace-001.pf` — 3,896 bytes, SHA-256 `7a98eb5b75150f30d0a8ef006cd197d01fd7356a6f02337b53cba376fef0a143` (`prefetch_notes.md:6-8`). The shipped bytes begin `4d 41 4d 04` — the ASCII `MAM` followed by `\x04` — and the little-endian u32 at offset `0x04` declares a decompressed size of 15,412 (`prefetch_notes.md:9-13`; the live header reads `4d414d04343c0000`). That signature marks a Windows 10 **compressed** prefetch (the MS-XCA / LZXPRESS-Huffman "MAM" container), so the executable name is not at a fixed offset in the file as shipped — it lives inside the compressed image.

## How it was solved

The lane's rule for this field is to sniff the container before reading it: if `data[:4] == b'MAM\x04'`, decompress the LE u32 size at `0x04` into the version-first layout and then read the 60-byte UTF-16LE name at `0x10`; otherwise read the uncompressed v30 layout in place (`metadata-lane.md:35`). Here the `MAM\x04` magic forced the decompress path.

The compressed image is the 8-byte `MAM\x04` header plus a u32 uncompressed size (15,412), a 256-byte Huffman code-length table (512 nibbles, low nibble = even symbol), then an LZ77 + Huffman bit stream (`prefetch_notes.md:9-13`). A from-scratch pure-Python decoder (`msxca.py`) produced the 15,412-byte image, and the accepted value came from the decompressed v30 header: format version 30 (`1e000000` @0x00), the signature `SCCA` @0x04, the file-size field 15,412 @0x0C, and the executable-name field @0x10 — 60 bytes, UTF-16LE, NUL-terminated — `43 00 4d 00 44 00 2e 00 45 00 58 00 45 00` = `CMD.EXE` (`prefetch_notes.md:16-22`).

Three independent decoders agreed byte-for-byte: the `pyscca` binding (`format_version = 30`, `get_executable_filename() = 'CMD.EXE'`), `libfwnt_lzxpress_huffman_decompress` called directly via `ctypes`, and the pure-Python `msxca.py`, whose output matched the reference SHA-256 of the decompressed image exactly (`prefetch_notes.md:27-33`). The decompressed payload's own v30 volume/file strings — `\VOLUME{…}\WINDOWS\SYSTEM32\CMD.EXE` alongside `NTDLL.DLL` and `KERNEL32.DLL` — corroborated the name (`prefetch_notes.md:24-25`).

## Dead ends and wrong turns

The first decoder attempt — a 256-byte canonical-code table plus a naive "read 8 bits for a long length" rule — decoded the header correctly and then diverged (`prefetch_notes.md:35-37`). Two misreadings of the MS-XCA format caused it, and both were abandoned:

1. **A plain byte-stream bit reader.** The reader is a 32-bit cache refilled with 16-bit little-endian words and consumed MSB-first, pre-fetching 16 more bits whenever ≤15 remain; it therefore runs ahead of the logical bit cursor. Treating the stream as bits in plain byte order was wrong and set aside (`prefetch_notes.md:40-43`).
2. **A long-length escape read as bits.** When the match's length nibble is `15`, the extra length is read as RAW BYTE(S) at the reader's current *byte* position — ahead of the bit cursor by up to a few bytes because of the cache — not from the bit stream: `b + 15`, or `u16le + 15` when `b == 0xFF`, or `u32le + 15` when that is zero (`prefetch_notes.md:46-55`). Getting the per-match pre-fetch count wrong still decoded the first ~300 bytes correctly, which is exactly what made the bug look like success.

A third dead end was a set of three parameterised brute-force decoders (`mam.py`, `mam2.py`, `mam3.py`) that swept bit-order, code-reversal and match-field conventions against known plaintext before the conventions were understood; all three were superseded by `msxca.py` and kept only for history (`prefetch_notes.md:66`).

No gate/grader conflict touched this draw's single field: `gate_submit.check({…: "CMD.EXE"}, q.json)` returned 0 errors, also with `strict=True`, because `exact_text` carries no formatting trap (`prefetch_notes.md:68`). The lane does carry two documented gate-versus-grader conflicts — a braced MSI product-code GUID and a bare-32-hex magic prefix that the local gate rejects while the Game Master accepts (`metadata-lane.md:81-88`) — but both belong to the TT/mastery census fields. The Day-26 time-trial gate run shows exactly those two rejects out of 31 fields and nothing else (`meta_tt_gate_run.txt:11-13`); neither applied to `prefetch.executable_name`.

## Result

The accepted answer was `CMD.EXE`, submitted under `d26-prefetch-001-prefetch-executable-name` (`meta_ans.json:1`); the Game Master returned CORRECT and the flag:

```
1c9c6860f4677419931f71204a4acb62
```

The draw started at 2026-10-26T13:00:30Z (`start.json:4`) and was solved at 2026-10-26T13:25:46Z, roughly 25 minutes later.

## Takeaways

- **Sniff the container; the same field id can change container between deliveries.** The identical `prefetch.executable_name` id shipped as a `MAM\x04` compressed prefetch in this single-solve and as a plain uncompressed v30 prefetch in the day's time trial, so the branch on `data[:4]` is mandatory, never assumed (`day-lessons.md:364-372`).
- **Loaded-file strings are decoys.** `CMD.EXE.MUI` and `WINRM.CMD` appear inside the payload while the graded value is the renamed primary executable-name field (`day-lessons.md:371-372`).
- **A decoder that gets the first few hundred bytes right is not proof of correctness.** The MS-XCA pre-fetch and byte-cursor subtleties only diverge deep into the stream, so an independent decoder or a known reference implementation is the cheapest cross-check (`prefetch_notes.md:27-33`, `53-55`).
- **Probe the container, not the prose.** The challenge text talks about connecting traces to "the correct hosts," but the graded field is a single byte-derived executable name (`start.json:6`); where an obvious reading is untrustworthy the lane's discipline is to probe one candidate at a time (`fragile-fields.md:1-3`).

## Sources used

- `/root/huntress/s4/day26/metadata-forensics-day-26-before-you-go__single_solve/start.json` — lines 4-6 (start time, prompt), 7-18 (question object), 21-27 (artifact name and declared SHA-256).
- `…/single_solve/q.json` — lines 3-10 (question text), 6-16 (answer_format `exact_text`, `normalization: trim`).
- `…/single_solve/x/trace-001.pf` — header statically inspected only: `4d414d04` (`MAM\x04`), u32 @0x04 = 15,412; no execution of the artifact.
- `/root/huntress/s4/day26/prefetch_notes.md` — lines 6-8 (artifact inventory), 9-13 (container layout), 16-22 (decompressed fields), 24-25 (payload sanity strings), 27-33 (three independent decoders), 35-55 (naive-decoder root causes), 66 (superseded decoders), 68 (gate check).
- `/root/huntress/s4/day26/meta_ans.json` — line 1 (accepted value `CMD.EXE`).
- `/root/huntress/s4/day26/meta_mast_ans.json` and `meta_mast_diag.json` — the larger draws' census; prefetch sections e.g. `meta_mast_diag.json:35-38` (offsets `offset0x10` and `pyscca` agree per set).
- `/root/huntress/s4/day26/meta_tt_ans.json`, `meta_tt_diag.json`, `meta_tt_gate_run.txt` — the time-trial field set and lines 11-13 (the two gate rejects).
- `/root/huntress/s4/day26/msxca.py`, `mam.py`, `mam2.py`, `mam3.py` — the decoders (static read only).
- `/root/.hermes/skills/security/huntress-ctf-game-master/references/metadata-lane.md` — lines 35 (prefetch field: check `MAM\x04` first), 81-88 (the two gate defects).
- `/root/.hermes/skills/security/huntress-ctf-game-master/references/day-lessons.md` — lines 364-372 (prefetch container coin-flip, decoy strings), 373-376 (TT census and the same two gate conflicts).
- `/root/.hermes/skills/security/huntress-ctf-game-master/references/fragile-fields.md` — lines 1-3 (probe-not-derive discipline).
