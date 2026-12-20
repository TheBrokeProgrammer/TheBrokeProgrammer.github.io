---
title: "No Artifact Left Behind"
date: 2026-10-31 13:02:52 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, metadata-forensics, single-solve]
description: "Reconstructing the execution-chain artifact ids from a mixed-family case archive during the closing draw of the Huntress CTF 2026 metadata-forensics lane."
image: /assets/img/covers/no-artifact-left-behind.jpg
---

## The challenge

"No Artifact Left Behind" was the Day 31 challenge in the Metadata Forensics lane of Huntress CTF 2026, played through the event's AI Arena Game Master. It was the lane's closing draw and the final day of the arena. The prompt framed the puzzle as full-chain reconstruction: "Everything is evidence now. Reconstruct the complete execution-and-delivery chain, defend every edge with primary metadata, and identify the tempting conclusion the corpus does not support" (`start.json:6`).

As elsewhere in the lane, every draw ships an encrypted evidence bundle and grades a fixed census of file-metadata facts read from the artifacts' own bytes rather than from the prose (`metadata-lane.md:7-10`). The single-solve instance, `metadata-forensics-day-31-no-artifact-left-behind`, posed exactly one field — `d31-case-001-graph-execution-chain-artifact-ids`, "Determine graph.execution_chain_artifact_ids for case-001.zip" (`q.json:3-10`) — under a JSON answer format requiring a "compact valid JSON array with exact values and order" (`q.json:6-9`). It was solved from real bytes on 2026-10-31 and returned the flag.

## What the Game Master handed over

An `op=start` call returned the single-solve record: a static artifact named `metadata-day-31-evidence.zip` with declared SHA-256 `f4e0bad791b6d8cfa26cbafda84ac4e391f5d75cdd221826cccd231b0a588b0a`, and one question object (`start.json:21`, `q.json:2-11`). The bundle unpacks to a single fixture, `case-001.zip`.

The question is the lane's graph family, new on Day 31. Where earlier days asked for a single header field (a SQLite page size, a ZIP EOCD entry count) or a clustering relation, this draw asks for the ordered artifact chain that runs through a case archive (`metadata-lane.md:14-39`). The same challenge also had time-trial and mastery draws that carried the full Day 31 census on top of this graph field — the time trial asked 37 fields and the mastery ran 15 sets of 36 fields each, one fresh `case-001.zip` per set (`mast31_report.md:25`, `mast_chain_answers.json:1-17`).

## How it was solved

`case-001.zip` holds 22 members with no manifest and no ZIP comments or extra fields (`meta31_chain_report.md:11`). Each member is a small artifact — PowerShell scripts, PNG images, and the delivery emails/zips — and each carries exactly one "out-pointer" in a family-appropriate place. Reading every member's real bytes builds a directed graph (`meta31_chain_report.md:12-20`):

| id | family | out-pointer | points to |
|---|---|---|---|
| `birch-bd18` | PowerShell script | `Invoke-Item '.\nectar-1767'` | `nectar-1767` |
| `nectar-1767` | PNG | tEXt Comment `next=bramble-e622` | `bramble-e622` |
| `bramble-e622` | PowerShell script | `Invoke-Item ".\orchard-e5bc"` | `orchard-e5bc` |
| `orchard-e5bc` | PNG | tEXt Comment `done a1b46417` | — (terminal) |

Two structural properties pin the chain. `birch-bd18` is the only member with in-degree 0 — nothing references it — so it is the entry point; `orchard-e5bc` is the only member with out-degree 0 and is explicitly marked `done`, so it is the terminus (`meta31_chain_report.md:22-23`). Following the next-pointer head to sink gives the accepted answer: `["birch-bd18","nectar-1767","bramble-e622","orchard-e5bc"]` (`meta31_single_answer.json:4`).

The derivation is deliberately mundane static analysis. Extract the archive, walk the members in ZIP order, and read each out-pointer from its own bytes — a text scan of the PowerShell source for an `Invoke-Item` path, or the PNG `tEXt` chunk read with a small Python parser. No member was executed and no dynamic analysis was needed.

The other 18 members are the hook that names the challenge. They form a single closed directed cycle with no entry and no exit — `zephyr-383e → ember-4110 → … → raven-e6a1 → zephyr-383e` — and the edge that closes the loop is hidden in `raven-e6a1`'s attachment as a base64 string, `b3BlbjogemVwaHlyLTM4M2UK`, which decodes to `open: zephyr-383e` (`meta31_chain_report.md:24-31`). Proving the ring closes requires decoding that last artifact, which is the "no artifact left behind" hook.

The larger draws exercise the same rule at scale. The Day 31 time trial shipped 31 members — a chain plus a 26-member ring — and the mastery shipped 15 fresh `case-001.zip` archives of 11–31 members each, all asking the same question (`meta31_chain_report.md:38-46`). Applying "unique in-degree-0 head → follow the next-pointer → unique `done` sink" produced 16 live Game Master acceptances across the time-trial chain and all 15 mastery sets (`meta31_chain_report.md:39-46`; `mast_chain_answers.json:2-16`). Those sibling draws are the oracle that confirms the rule, since this challenge's own single-solve submit was already banked.

## Dead ends and wrong turns

1. **Treating the 18-member ring as the execution chain.** This is the trap the prompt itself names — "the tempting conclusion the corpus does not support". The ring uses every artifact family, including the delivery emails and zips, and is the largest, most complete-looking structure in the corpus, so reading the whole ring as *the* chain is the obvious first move. But an execution chain has a start and a terminus; the ring has neither, while the corpus supplies a unique unreferenced head and an explicit `done` sink (`meta31_chain_report.md:33-36`). The ring is directional only to prove it is closed.
2. **Skipping the decode of the loop-closing edge.** The ring only reads as closed once `raven-e6a1`'s base64 attachment is decoded to `open: zephyr-383e` (`meta31_chain_report.md:29-31`). Leaving it encoded makes the ring look open and muddies the head-versus-ring reasoning that rules the ring out.
3. **Expecting a verdict from the single-solve submit.** The attempt answered `already_solved`, so the submission itself returned no `CORRECT` and no `accepted_ids` (`meta31_single_answer.json:7-14`). The value had to be confirmed against fresh, re-graded variants instead — the 16 live acceptances on the time-trial and mastery draws — rather than against the single response.

## Result

The single-solve answer was the compact JSON array `["birch-bd18","nectar-1767","bramble-e622","orchard-e5bc"]`, submitted under `d31-case-001-graph-execution-chain-artifact-ids`. The attempt was already solved when it was submitted; the banked flag for the challenge is:

```
9f2a530acef58a761cfc5688d1718992
```

## Takeaways

- The graded truth is in the artifact bytes, not the prose. The prompt's "tempting conclusion" is a planted decoy; the answer came from out-pointers parsed member by member, not from the narrative.
- A graph question is a degree question. A unique in-degree-0 node is a head and a unique out-degree-0 node is a sink; a closed cycle has neither, so "biggest structure" is not "the chain".
- Read the out-pointer where the family puts it — a tEXt Comment `next=`/`done` marker on a PNG, an `Invoke-Item` path in a script. A mixed-family archive places the edge in a different spot per member.
- Sibling draws are the cheapest oracle for a rule. With the single-solve already banked, the same head→next→sink rule on 16 fresh time-trial and mastery variants was what confirmed it.

## Sources used

- `references/metadata-lane.md` — lines 1-71 (field-family map; the Day 31 graph family beside the cluster relation at line 39; the probe-not-derive rule at lines 51-71).
- `references/day-lessons.md` — lines 321-339 (metadata grader conventions: ascending arrays, gate-versus-grader conflicts carried into Day 31).
- `references/fragile-fields.md` — lines 1-13 (probe-not-derive fields).
- Challenge cache `…/forensics-day-31-no-artifact-left-behind__single_solve/` — `start.json` (prompt at line 6; artifact at line 21) and `q.json` (field at lines 3-10).
- `meta31_single_answer.json` — accepted value (line 4) and the banked flag (lines 7-14).
- Run notes: `meta31_chain_report.md` (graph derivation, the ring, 16 live acceptances), `mast31_report.md`, `mast_chain_answers.json`, `work_d31_meta_mast.log`.
- `ctf_cache.json` — challenge id, lane, mode, flag and solve timestamp.
