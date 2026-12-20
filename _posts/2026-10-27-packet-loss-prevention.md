---
title: "Packet Loss Prevention"
date: 2026-10-27 13:03:17 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, metadata-forensics, single-solve]
description: "Counting the packet records in a truncated pcap evidence bundle to recover the Day 27 metadata-forensics flag in Huntress CTF 2026."
image: /assets/img/covers/packet-loss-prevention.jpg
---

## The challenge

"Packet Loss Prevention" was the Day 27 challenge in the Metadata Forensics lane of Huntress CTF 2026, played through the event's AI Arena Game Master. The prompt framed the puzzle as a network-versus-host correlation problem: "Packet captures, exports, and host artifacts describe the same incident from different angles. Count traffic, reject malformed captures, and find the host narrative missing network evidence" (`start.json:6`). The lane itself is a metadata census: every draw grades the same families of field, each derived from the shipped artifacts' own bytes rather than from the prose (`metadata-lane.md:7-11`).

The draw I had was the single-solve instance, `metadata-forensics-day-27-packet-loss-prevention`, and it posed exactly one field, `d27-pcap-001-pcap-packet-count` — "Determine pcap.packet_count for capture-001.pcap" (`q.json:3-10`, `start.json:9-17`). It was solved from the real bytes on 2026-10-27, returning the flag.

## What the Game Master handed over

An `op=start` call returned the single-solve record: a static artifact named `metadata-day-27-evidence.zip` with declared SHA-256 `3aff14dbde990236abbb1cc9ffb5f71a96b910070e1854037854336fdddc5e32`, and one question object (`start.json:21-27`, `q.json:2-11`). The bundle's pcap member is `capture-001.pcap`, 119 bytes, with SHA-256 `4dbeed35c4df0dcd0caee9b2ee0357d95520ed2432df260fef5d4be40f57853d`. The question's `answer_format` is `kind: integer`, base-10, "no units, separators, or explanatory text" (`q.json:6-9`), and its `artifact` field names the member explicitly (`q.json:5`).

The same day also ran a time-trial and a mastery draw of the same census. The time trial asked 32 fields — the day-26 31-field set minus `roster-sha1`/`roster-sha256` minus `evidence-note-copy-filename`/`-size-bytes`, plus `roster-filename` and the new pcap packet count (`metadata-lane.md:3-5`). The mastery ran eleven sets of the same question templates (`meta_mast_ans.json`, `meta_mast_gate_conflicts.json:4-95`). Both ship the same member inventory — a JPEG, PNG, PDF, ZIP, PE, .NET assembly, MSI, LNK, OOXML document, e-mail, audio, video, ELF, Mach-O, APK, JAR, SQLite database, EVTX log, registry hive, prefetch file and pcap — beside the flat note and roster text files (`packet-loss-prevention_m/sets/set01/`). Sets are `evidence-NN.zip` with password `infected`; a `7z x` that omits `-pinfected` writes silent 0-byte members and still exits 0, so the password must be passed and member sizes asserted before deriving (`metadata-lane.md:7-10`).

## How it was solved

The single field needs only a capture-record walk. A pcap is a 24-byte global header followed by packet records, each a 16-byte header (timestamp seconds, timestamp sub-seconds, captured length, original length) plus `captured_length` bytes of data (`metadata-lane.md:36`). The lane's rule is to walk while `16 + incl_len` still fits in the file, and to assert that zero bytes are left over at the end.

The first step is to read the format from the magic, not to assume it:

```python
import struct
d = open('capture-001.pcap','rb').read()
magic = d[:4]                                     # d4c3b2a1
end = '<' if magic in (b'\xd4\xc3\xb2\xa1', b'\x4d\x3c\xb2\xa1') else '>'
off = 24; n = 0
while off + 16 <= len(d):
    _, _, incl, orig = struct.unpack(end+'IIII', d[off:off+16])
    off += 16 + incl; n += 1
print(n, len(d)-off)                              # 3 0
```

Walking the shipped bytes yields three records and `bytes_left == 0`:

- record 1 at offset `0x18`, captured and original length 16, data `00112233445566778899aabbccddeeff`;
- record 2 at offset `0x38`, lengths 21, data the ASCII case marker `huntress-a13d4ebca69c`;
- record 3 at offset `0x5d`, captured length 10 against original length 64, data `PCAP-PROOF`.

The arithmetic is exact: `24 + 3x16 + (16+21+10) = 119` bytes, the file's full size, so no record runs off the end and nothing is left unparsed. The accepted answer was `3` (`meta_answers.json:1`). `file(1)` corroborates the container — "pcap capture file, microsecond ts (little-endian) - version 2.4 (Private use 0, capture length 65535)" — which independently confirms the little-endian, microsecond reading that the `d4c3b2a1` magic implies.

The same deriver scales to the larger draws. The time-trial member walks identically, but its `4d3cb2a1` magic makes it nanosecond-resolution little-endian (`meta_tt_diag.json:32-38`), and in the mastery the magic changes per set — some sets ship `d4c3b2a1` and others `4d3cb2a1` (`meta_mast_diag.json`). The endianness and timestamp resolution therefore have to be taken from each file's own magic rather than carried across sets (`metadata-lane.md:36`).

## Dead ends and wrong turns

- **The truncated record invites a wrong count.** Record 3 captures 10 bytes where the original frame held 64 — a snapshot-truncated packet. Read literally, the prompt's "reject malformed captures" invites dropping that record, or filtering any record where `orig_len != incl_len`, which yields `2`. The lane's rule counts every record whose declared captured length actually fits (`metadata-lane.md:36`), and the walk leaves zero bytes over, so the graded value is the full three. This is the artifact's own trap rather than a recorded failed submission.
- **One magic drives two independent choices.** A pcap's magic fixes both byte order and timestamp resolution, and the lane recognises four: `d4c3b2a1` (microseconds, little-endian), `4d3cb2a1` (nanoseconds, little-endian), `a1b2c3d4` (microseconds, big-endian) and `a1b23c4d` (nanoseconds, big-endian) (`metadata-lane.md:36`). Reading a file with the wrong endianness still produces plausible length fields and a plausible-looking count, and the day-27 draws deliberately mix magics — the single-solve and time-trial files differ — so a walker that hardcodes one magic silently mis-parses the other.
- **The local gate rejected 22 mastery answers that the grader accepted.** In mastery mode the local `gate_submit.py` check flagged 22 ids as invalid, in exactly two known-defective rule classes (`meta_mast_gate_conflicts.json:2-3`): eleven braced `msi.product_code_guid` values such as `{535D60D5-AF74-48FD-A8D9-257BD044F354}` (`meta_mast_gate_conflicts.json:4-49`) and eleven bare 32-hex magic prefixes such as `6e6f64652c696e636964656e740a4150` (`meta_mast_gate_conflicts.json:50-95`). Both are gate bugs, not stricter rules: the gate's GUID regex cannot match braces, and its `"0x prefix" in syntax` substring test mis-routes a field whose own syntax says "use no 0x prefix" (`metadata-lane.md:83-88`). The correct handling was to keep the Game-Master-accepted written form and record the conflict, following the day-26 precedent of 310/310 accepted fields (`meta_mast_gate_conflicts.json:2`); chasing a green gate would have corrupted the answer. The single-solve asked no field of either class. The time-trial draw was derived offline (32/32, `meta_tt_ans.json`) and per the run notes was not submitted (`metadata-lane.md:98`).

## Result

The single-solve answer was `3`, submitted under `d27-pcap-001-pcap-packet-count`; the Game Master returned `CORRECT` and the flag:

```
8dd28af8400f19747b70c2aaf95cb2ae
```

## Takeaways

- The prompt is a narrative, not a rule. "Count traffic, reject malformed captures" reads as an instruction to drop the truncated third record, but the graded value is the count of records the bytes actually contain — read the magic, walk the records, assert zero bytes remain (`metadata-lane.md:36`).
- Two independent decisions hide behind one pcap magic: byte order and timestamp resolution. Take both from each file and never reuse a previous draw's value, because the day-27 draws mix them (`metadata-lane.md:36`).
- A local validation gate is not the grader. When the gate and the Game Master disagree on a field's written form, keep the GM-accepted form and record the conflict rather than bending the value to make the gate green (`metadata-lane.md:81-88`).
- Confirm the walk with a cheap invariant: the header plus every captured length must equal the file size exactly (`24 + 3x16 + 47 = 119`). That single check made the three-packet reading verifiable without a second tool.

## Sources used

- `references/metadata-lane.md` — lines 3-11 (day-27 TT field count; census families; `infected` password and the `7z` trap), 36 (pcap-packet-count rule and the four magics), 81-88 ("Two gate defects — never fix these"), 98 (day-27 TT derived offline, unsubmitted).
- `references/day-lessons.md` — lines 329-349 (sorted-array rule; the two GM-accepted/gate-rejected forms; the sqlite/audio/video conventions this lane inherits).
- Challenge cache `…/metadata-forensics-day-27-packet-loss-prevention__single_solve/` — `start.json`, `q.json`, and `x/capture-001.pcap` (walked: 3 records, `bytes_left == 0`; SHA-256 `4dbeed35…`).
- `meta_answers.json`; `meta_tt_ans.json` and `meta_tt_diag.json`; `meta_mast_ans.json`, `meta_mast_diag.json` and `meta_mast_gate_conflicts.json`.
