---
title: "Trust Issues"
date: 2026-10-29 13:06:55 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, metadata-forensics, single-solve]
description: "Recovering the SHA-256 fingerprint of a self-signed X.509 certificate from an encrypted evidence bundle during Huntress CTF 2026 Day 29 in the metadata forensics lane."
image: /assets/img/covers/trust-issues.jpg
---

## The challenge

"Trust Issues" was the Day 29 challenge in the Metadata Forensics lane of Huntress CTF 2026, played through the event's AI Arena Game Master. The prompt framed the puzzle around certificate forensics: "Certificates appear in binaries, packages, mail, captures, and disk images. Fingerprint each one, collapse duplicates, and identify the trust claim unsupported by evidence." (`start.json:6`). The lane is a metadata census: each draw ships an encrypted evidence bundle and asks for a fixed set of file-metadata facts derived from the artifacts' own bytes, not from the prose.

The draw I had was the single-solve instance, `metadata-forensics-day-29-trust-issues`. It posed exactly one field, `d29-x509-001-x509-sha256-fingerprint` — "Determine x509.sha256_fingerprint for certificate-001.pem" (`q.json:3-10`; `start.json:9-16`) — and it was solved from real bytes on 2026-10-29, returning the flag.

## What the Game Master handed over

An `op=start` call returned the single-solve record: a static artifact named `metadata-day-29-evidence.zip` with declared SHA-256 `7e100a9dadaca752a47a6599af7b0b0bbeab734c3140276e8c375f9b5abde3d9`, and one question object (`start.json:21-27`, `start.json:9-16`). The bundle unpacks to a single fixture, `certificate-001.pem` (709 bytes). The question's `answer_format` is `kind: pattern` with syntax "exact 64-character hexadecimal SHA-256 value; use no prefix, spaces, or explanatory text", and `normalization: case_insensitive` (`q.json:6-10`) — so the expected value is a bare 64-hex digest.

The same challenge also had time-trial and mastery draws that shipped the same census at larger scale. The time trial asked 34 fields, and the mastery asked 442 — thirteen sets of the same 34 templates (`meta_tt_ans.json`, `meta_mast_ans.json`). The new family this day added to the census is exactly the X.509 fingerprint; every set re-mints its own certificate, so each fingerprint is a per-set value (`metadata-lane.md:38`).

## How it was solved

The field is the certificate's DER fingerprint. `x509.sha256_fingerprint` is the SHA-256 of the certificate's DER encoding, which equals `openssl x509 -noout -fingerprint -sha256` with the colons stripped and the hex lowercased (`metadata-lane.md:38`). Reading the shipped bytes:

```bash
openssl x509 -in certificate-001.pem -outform DER | sha256sum
# b466fdbf8b8b8cb2d0b632bd24eb875576b44edb85f18f90f53dcdea1a0ec781

openssl x509 -in certificate-001.pem -noout -fingerprint -sha256
# sha256 Fingerprint=B4:66:FD:BF:8B:8B:8C:B2:D0:B6:32:BD:24:EB:87:55:76:...
```

Both readings agree, and the accepted answer is `b466fdbf8b8b8cb2d0b632bd24eb875576b44edb85f18f90f53dcdea1a0ec781` (`meta_answers.json:1`). The certificate itself is a self-signed ED25519 leaf: issuer and subject are the same (`C=US, O=Huntress CTF, CN=arena-def414d6b39b.example.test`), it is valid 2026-10-01 to 2027-10-01, and its extensions carry a Subject Alternative Name of `DNS:arena-def414d6b39b.example.test`, an EKU of TLS server and client authentication, and Basic Constraints `CA:FALSE`.

The whole lane's census splits into three families — structural fields read from container internals, flat-file facts computed over the note/roster text, and a synthesis array (`metadata-lane.md:12`, `metadata-lane.md:41-49`). The X.509 fingerprint is the newest structural member (`metadata-lane.md:38`). At time-trial and mastery scale the same derivation repeats with a fresh certificate per delivery: the time-trial cert's fingerprint is `01851d3adad8484dec700f94b288da08efa0ed0ee428ef07a951e6d52f753e1b` (`meta_tt_ans.json:34`), echoed by its own `openssl` fingerprint `01:85:1D:3A:...` (`meta_tt_diag.json:85-89`); the mastery carries thirteen distinct fingerprints (`meta_mast_ans.json:34` through `:442`), each matching its own DER digest and `openssl` echo (set 1 in `meta_mast_diag.json:110-114`).

## Dead ends and wrong turns

1. **Hashing the PEM file instead of the certificate.** `sha256sum certificate-001.pem` returns `a98a8ba8395e7df8283742c9ba4f1f5537280de640462e9e3e17148416e87d02` — a perfectly plausible 64-hex value, and wrong. The graded value is the certificate's DER fingerprint, not the container file's digest (`metadata-lane.md:38`); the field name says "fingerprint," not "file hash," and the two are different 64-hex strings that both look valid.

2. **Copying `openssl`'s display verbatim.** `openssl` prints the fingerprint colon-separated and uppercase (`B4:66:FD:...`); the syntax demands a bare value with "no prefix, spaces, or explanatory text" (`q.json:6-10`). Colon stripping is mandatory, and the field is `case_insensitive` so case alone is forgiven — but the colons are not.

3. **Reading the narrative literally.** The prompt says to "identify the trust claim unsupported by evidence" (`start.json:6`), implying a judgement call about which certificate is untrustworthy. No draw actually asked for such a field: the single-solve graded exactly one byte-derived fact (`q.json:3-10`), and neither the time-trial nor the mastery census carries a trust-claim field. The prose sets the theme; it is not the answer.

4. **Carrying a value across draws.** It is tempting to reuse the single-solve fingerprint for the larger draws, but each delivery mints a fresh certificate: the time-trial fingerprint differs from the single-solve's, and all thirteen mastery sets carry distinct values (`meta_answers.json:1`; `meta_tt_ans.json:34`; `meta_mast_ans.json:34` through `:442`). The metadata lane's standing rule is to derive each field from the set's own bytes and never carry a value across sets (`metadata-lane.md:7-10`).

## Result

The single-solve answer was `b466fdbf8b8b8cb2d0b632bd24eb875576b44edb85f18f90f53dcdea1a0ec781`, submitted under `d29-x509-001-x509-sha256-fingerprint`; the Game Master returned `CORRECT` and the flag:

```
043f85021da676a601cd6fb40617ca3c
```

## Takeaways

- A fingerprint is a function of the certificate, not the file: hash the DER encoding, not the PEM text. Two different 64-hex values look equally valid (`metadata-lane.md:38`).
- The tool's printed form is not the answer's form. Strip the colons and lowercase `openssl`'s display before submitting; the `syntax` field is the contract (`q.json:6-10`).
- The lane's prose is a narrative; the graded truth is byte-derived. "Trust claim unsupported by evidence" framed the draw but never became a field — read the artifact, not the story.
- Never carry a metadata value across draws. Every delivery re-mints its fixtures, so re-derive from the set's own bytes (`metadata-lane.md:7-10`).
- Where a local validation gate disagrees with the Game Master about a field's written form — documented for bare-32-hex magic prefixes and braced GUIDs — keep the GM-accepted form and record the conflict rather than bending the value (`metadata-lane.md:81-88`).

## Sources used

- Challenge cache `…/metadata-forensics-day-29-trust-issues__single_solve/` — `start.json:6,9-16,21-27`; `q.json:3-10`; `x/certificate-001.pem` (subjects, extensions and fingerprints re-verified with `openssl`).
- `meta_answers.json:1`; `meta_tt_ans.json:34`; `meta_tt_diag.json:85-89`; `meta_mast_ans.json:34-442`; `meta_mast_diag.json:110-114`.
- `references/metadata-lane.md` — lines 7-10 (derive per set; artifact fetch), 12 (structural families), 38 (the X.509 field), 41-49 (flat and synthesis families), 81-88 (the two gate defects).
- `references/fragile-fields.md` — lines 1-25 (fields that burn time; probe, do not derive).
- `references/day-lessons.md` — lines 321-362 (Day-23 metadata lane conventions) and 728-732 (Day-28 metadata additions), which govern the same census.
