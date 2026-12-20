---
title: "Seeing Double"
date: 2026-10-30 13:02:40 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, metadata-forensics, single-solve]
description: "Recovering relation.identical_sha256_groups from a delivery cluster during Huntress CTF 2026 Day 30 in the metadata forensics lane."
image: /assets/img/covers/seeing-double.jpg
---

## The challenge

"Seeing Double" was the Day 30 challenge in the Metadata Forensics lane of Huntress CTF 2026, played through the event's AI Arena Game Master. The prompt framed the puzzle as a corpus-scale identity problem: "The corpus is too large for manual browsing. Build a relationship map from exact identity, semantic identity, containment, and claimed provenance—then expose the fabricated cluster" (`start.json:6`). The lane is a metadata census: each draw ships an evidence bundle and asks for a fixed set of file-metadata facts derived from the artifacts' own bytes rather than from the prose (`metadata-lane.md:7-8`).

The draw I had was the single-solve instance `metadata-forensics-day-30-seeing-double`. It posed exactly one field, `d30-cluster-001-relation-identical-sha256-groups` — "Determine relation.identical_sha256_groups for cluster-001.zip" (`q.json:3-4`) — under `kind: json` with the syntax "compact valid JSON array with exact values and order; no Markdown or explanatory text" (`q.json:6-8`) and `case_insensitive` normalization (`q.json:10`). It was solved from real bytes on 2026-10-30, returning the flag.

## What the Game Master handed over

An `op=start` call returned the single-solve record: a static artifact, `metadata-day-30-evidence.zip`, with declared SHA-256 `876a44021b901856bd7a122ff26c521dc9abbfe91cc0613d7ebd92a699cdd838`, and one question object (`start.json:20-28`, `q.json:2-11`). The `deadline` is null, i.e. an untimed single-solve (`start.json:32`). The delivered artifact wraps a member, `cluster-001.zip` (`q.json:5`).

That cluster archive is 18,000 bytes and holds 31 members (`x/cluster-001.zip`, `unzip -l`): a `delivery-manifest.json` of 9,664 bytes beside 30 payload files in five six-member families — `artifacts/alpha-01..06.txt` (57 B each), `artifacts/bravo-01..06.ps1` (55 B), `artifacts/charlie-01..06.json` (57 B), `artifacts/delta-01..06.png` (244 B), and `artifacts/echo-01..06.zip` (173 B). All sit inside the lane's stated 25–1,600 B "size family" band (`metadata-lane.md:54`).

The manifest is also the "claimed provenance" the prompt alludes to: each entry carries a `family` and a `producer_id`, where the first member of a family differs from its siblings (for example `alpha-01` is `producer_id: text_template`, while `alpha-02`..`alpha-06` are all `duplicate_ref`) (`delivery-manifest.json`). That provenance layer restates the same bytes the relation is built from.

## How it was solved

The field is exact-identity grouping: partition every member of `cluster-001.zip` by its full-file SHA-256, then keep the digests shared by more than one file (`metadata-lane.md:39`). The whole job is a dozen lines:

```bash
python3 - <<'PY'
import hashlib, zipfile, json
z = zipfile.ZipFile('x/cluster-001.zip')
groups = {}
for n in z.namelist():
    if n.endswith('/'):
        continue
    groups.setdefault(hashlib.sha256(z.read(n)).hexdigest(), []).append(n)
multi = {d: sorted(v) for d, v in groups.items() if len(v) > 1}
print(json.dumps(sorted(multi)))          # compact, digests ascending
PY
```

Thirty payload files collapse to exactly five digests, each carried by six byte-identical members: `385b1943fc0ca92e0346602c8f59b145d94307d404042ceed6a4ec2a8a81b727` (all `alpha-*`), `6e55a380ada2445e3f75c02c6688d4885f16f72efa04887b04c7bb124cc845d5` (all `echo-*`), `70a856be756300c9bc331c6796e98f51542cbbee4842fdab0abe27f4c215ae76` (all `delta-*`), `7680cc0295bbf78844c94a697e8a2e95a437455bcd953053a2553ff74387816c` (all `charlie-*`), and `c53af071cf779a9ad74a64a9440abffa6ba2a500e7760993f9d6af7d048c90b8` (all `bravo-*`). The `delivery-manifest.json` digest (`5778b0ce…`) is unique, so it forms no group and drops out of the relation. The recorded answer is the compact JSON array of those five digests in ascending order (`meta_answers.json:1`).

The manifest's declared digests agree with the recomputed ones member-for-member, so the relation is self-verifying: identity is the bytes, and the archive restates that identity independently. Nothing here is cryptographic work — `hashlib.sha256` over each `zipfile` member, plus reading `unzip -l` and the manifest for cross-checks, is the whole toolchain.

## Dead ends and wrong turns

1. **Trusting the names as groups.** `alpha`/`bravo`/`charlie`/`delta`/`echo` and the `.txt`/`.ps1`/`.json`/`.png`/`.zip` extensions read as deliberate decoys: the graded unit is the byte digest, not the label or the family field. The lane's standing rule is that a container's shape is taken from magic, never the extension (`metadata-lane.md:16,26`); the same discipline says a cluster's membership comes from the hash, not the filename.
2. **Counting `delivery-manifest.json` as part of the cluster.** Its claimed-provenance entry looks like corpus content, and it is larger than every payload member — but its digest is unique, so any grouping that emits a singleton (or five groups plus the manifest) overcounts and fails the exact-value test.
3. **The rendering trap.** The flat, ascending array of group digests is what this run ledger records for the single-solve id (`meta_answers.json:1`), but the lane reference warns that the flat digest array is "the tempting wrong answer" and that the proven rendering on the harder draws is the *nested basename* form — each group's member basenames ascending, with groups ordered by the group's alphabetically-first member — which the day-31 mastery confirmed 15/15 only after 77 rejected shapes (`metadata-lane.md:39,51-71`). The `case_insensitive` normalization (`q.json:10`) also invites an uppercase rendering that the recorded answer does not use. The rendering is draw-specific, not universal.
4. **A silent hollow extract.** The lane's extraction rule is that a `7z x` which omits `-pinfected` writes zero-byte members and still exits 0, so member sizes must be asserted before deriving (`metadata-lane.md:8-10`). This cluster is an unencrypted store-method ZIP, but the same habit — assert every member's size — is what stops a short extract from collapsing the five groups into fewer.
5. **A truncated artifact fetch.** The fetch path can return `status=200` with a truncated body, so the declared SHA-256 must be checked against the downloaded file and the capability URL re-fetched on mismatch before extracting (`metadata-lane.md:73-79`). A partial read would silently drop members and change the group counts.

## Result

The submitted value for `d30-cluster-001-relation-identical-sha256-groups` is the compact ascending array of the five group digests (`meta_answers.json:1`). The Game Master accepted it and returned the flag at 2026-10-30 13:02:40Z:

```
134f961b48bc79f3ae9f63c3d0603af0
```

## Takeaways

- Exact identity is the full-file digest, not the filename, extension, or a manifest's `family` label. Every name here is a decoy; the answer is a pure function of the bytes.
- "Provenance" in the prompt is a narrative hook, not graded input. The manifest's `producer_id` values are a hint structure layered over digests you must recompute yourself.
- Rendering is as load-bearing as the value. A correct grouping with the wrong array shape fails an all-or-nothing exact-value check, and the accepted shape can differ between draws of the same family (`metadata-lane.md:39,51-71`). Record which form the grader accepted, per draw.
- The cheap end-to-end proof a solve came from the shipped bytes: recompute each member's SHA-256, assert it against the manifest, and confirm the group count before submitting.

## Sources used

- `references/metadata-lane.md` — lines 7-10 (artifact fetch, password discipline), 39 (cluster-relation rule and renderings), 51-71 (probe-not-derive, the flat-array trap, the 77 rejects), 54 (size-family band), 73-79 (declared-sha256 assertion, curl fallback).
- `references/fragile-fields.md` — lines 3-13 (fields to probe rather than derive; family-by-name is not the unit).
- `references/day-lessons.md` — lines 771-809 (Day 30 section; the metadata cluster rendering rule lives in the metadata lane reference).
- Challenge cache `…/metadata-forensics-day-30-seeing-double__single_solve/` — `start.json`, `q.json`, `x/cluster-001.zip` (31 members; five six-member digest groups; manifest declared digests agree).
- `meta_answers.json:1` — recorded answer for `d30-cluster-001-relation-identical-sha256-groups`; `meta_tt_ans.json`, `meta_tt_diag.json` (larger draw's cluster diagnostic).
