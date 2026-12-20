---
title: "If a Breach Falls in a Log"
date: 2026-10-28 13:11:03 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, web-exploitation, single-solve]
description: "A day-25 web single-solve whose proof came not from the mutating endpoint's own response but from the audit route that logged the same action as a different event."
image: /assets/img/covers/if-a-breach-falls-in-a-log.jpg
---

## The challenge

If a Breach Falls in a Log was day 25 of Huntress CTF 2026 in the web-exploitation lane, played in single-solve mode under the challenge id `web-exploitation-day-25-if-a-breach-falls-in-a-log`. The lane ships no downloadable artifact: a started attempt returns its live target site, and the attempt's own `start.json` is the only specification the solver gets (`web-instance-crashes.md`:261-266). The Game Master's brief was a question rather than an instruction — "You broke in, and nobody wrote it down. Find the decisive moment the logs missed — if a breach falls in the forest, did it make a sound?" (`start.json`:6) — naming an absence: something happened, and the record of it did not.

The attempt started at 2026-10-28T13:00:56.720Z (`start.json`:4) and the flag was recorded at 2026-10-28T13:11:03Z, ten minutes and six seconds later.

## What the Game Master handed over

The start response described one deliverable. `start.json:7-18` carries a single question object: id `proof-1`, text "Recover the proof from Target 1.", artifact "Target 1", `answer_format.kind` of `exact_text` with the syntax "Submit the exact proof recovered from this target.", and `normalization` of `trim`. The same object is repeated in the attempt's `q.json` (`q.json`:1-12). `start.json:21-35` returns one route entry for `target-1`, one target ("Target 1"), and the single `answer_id` `proof-1`; `accepted_ids` is empty in the saved snapshot (`start.json`:33-37) and `deadline` is `null` (`start.json`:37), so the mode is untimed.

No counters appear in this single-solve start response, consistent with the rule that the account-level attempt counters are present-but-`None` on an untimed single solve and cannot answer whether restarting a given challenge costs a variant (`web-instance-crashes.md`:420-424). Nothing else was provided: no artifact bytes, no clue dump, no hint field. The `x/` capture directory under the attempt is empty, and the challenge cache record for this id carries only day, lane, mode and name, with no description or hint (`web-instance-crashes.md`:348-349).

## How it was solved

The prompt is about an audit — a break-in occurred and the log did not record it — and the day-28 arena notes are unambiguous about where the proof came from: "web-25's win was the STATUS route, not the feature route" (`day-lessons.md`:736). The mutating call reports its own operation, recorded as `protected_export`, while the status/audit route logs the same id as a benign `page_view` (`day-lessons.md`:736-738). The accepted proof is produced by submitting that discrepancy as a pair of named events: `missing_event` carries the operation that was reported (`protected_export`) and `observed_event` carries the one that was logged (`page_view`) (`day-lessons.md`:738-739). The reversed pair is rejected, and the audited id "only has to exist" (`day-lessons.md`:739-740) — the comparison is over the two event names, not over anything behind the id.

Read against the prompt, the framing is exact. The decisive moment the logs missed is the moment of the exported object: the operation ran and reported itself as `protected_export`, while the record of that same id shows only a benign `page_view`. The proof is the statement of that gap, not a file recovered from the target.

The working shape was therefore two steps: perform the mutating operation against the feature route so the id exists and its operation is reported, then have the audit/status route re-display the record for the same id and submit the discrepancy. Delivery details — the exact method, the route shape, the encoding used and the request count — are not recorded in the run notes. What is recorded is the mechanism, the two field names, their orientation, and the accepted value.

The approach followed the lane's first-pass discipline: four lines before the first mutation — the suspected weakness with its clue text, the field most likely to reach the vulnerable operation, the smallest discriminating test, and what each outcome establishes (`web-first-pass.md`:5-16). The clue named its own fields, so the smallest test was the one the prose implied rather than a sweep (`web-first-pass.md`:18-28).

The recovered proof is recorded in the attempt's evidence file (`web25_proof.json`):

```
proof-1 = proof_1fe072d34b2d4dfbbeec3abf6505f748
```

## Dead ends and wrong turns

Seven negatives are on the record for this challenge.

- **The feature route as the proof source.** Interacting with the mutating endpoint and reading its own response is the default first move. The notes are explicit that this challenge's win was the status/audit route instead, and that the mutating call's response is only the input to the comparison (`day-lessons.md`:736-741).
- **The reversed event orientation.** `missing_event` = the logged event with `observed_event` = the reported operation was rejected; the accepted orientation is reported-then-logged (`day-lessons.md`:738-740).
- **`start.json.guidance` as a hint.** The guidance blob is a multi-kilobyte Game Master playbook that is byte-identical across lanes; it is a documented dead end and must be diffed against a sibling to prove that before any sentence of it is read as a clue (`web-instance-crashes.md`:346-349).
- **The challenge cache as a hint source.** The cache record carries only day, lane, mode and name, so no description or hint can be recovered from it (`web-instance-crashes.md`:348-349).
- **No saved page to re-read.** The recommended opening move — enumerate the served page's own surface and fetch every subresource its HTML declares — could not be replayed from artifacts, because this attempt's `x/` directory is empty: no HTML, stylesheet or subresource was captured to disk (`web-instance-crashes.md`:56-68; directory listing of `.../x/`).
- **The day-25 sibling recipes.** The day-25 web-lane notes record three other web singles — a command injection on a `path` parameter, a reset flow with an unbound recovery token, and a GraphQL field-level authorization leak. None is this challenge's mechanism, so none of those recorded recipes was a reusable lever here (`day-lessons.md`:486-498).
- **No instance-level failure.** This attempt records no dead isolate, no origin `1101`, no constant-body stub and no re-provision, so no time was spent on instance diagnosis (`web-instance-crashes.md`:22-31, 119-146).

## Result

The Game Master accepted the answer id `proof-1` with the recovered proof:

```
proof_1fe072d34b2d4dfbbeec3abf6505f748
```

and returned the challenge flag:

```
a9eff7deabffdfe399149545dcb8bbd5
```

The attempt started at 2026-10-28T13:00:56.720Z (`start.json`:4) and the solve is recorded at 2026-10-28T13:11:03Z, 10 minutes 6 seconds later. The flag is the value cached for this challenge. The answer kind was `exact_text` with `trim` normalisation (`start.json`:12-18).

## Takeaways

- When a web challenge's prose is about an audit or a comparison, look for the second route that re-displays what the first one did; the secondary route can be the real endpoint (`day-lessons.md`:740-741).
- A reported operation and a logged operation are two different strings, and the proof can be the statement of the difference between them; orientation matters, because the reversed pair is rejected (`day-lessons.md`:738-740).
- Read the attempt's own definition first. A web challenge ships no artifact bytes, so `start.json` and `q.json` are the entire specification, and the answer format is declared there rather than inferred (`web-instance-crashes.md`:261-266).
- Capture the served page and its subresources to disk while probing. This attempt's `x/` is empty, so the page surface had to be reasoned about from the notes rather than re-read (`web-instance-crashes.md`:56-68, 219-226).
- Do not read `guidance` or the challenge cache as hints: both are documented dead ends (`web-instance-crashes.md`:346-349).

## Sources used

- `s4/day28/tation-day-25-if-a-breach-falls-in-a-log__single_solve/start.json`: line 4 (start timestamp), line 6 (prompt), lines 7-18 (question, `exact_text`, `trim`), lines 21-35 (route, target, answer ids), lines 33-37 (empty `accepted_ids`, `deadline: null`).
- `s4/day28/tation-day-25-if-a-breach-falls-in-a-log__single_solve/q.json`: lines 1-12 (question bank, one id); the sibling `x/` directory: empty (no captured pages).
- `s4/day28/web25_proof.json`: line 1 (accepted value for `proof-1`).
- `s4/ctf_cache.json`: the day-25 web-exploitation single-solve record (challenge id, name, mode, flag, `solved_at` 2026-10-28T13:11:03Z), supplied with the run metadata.
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 736-741 (the status-route win and the two event field names with their orientation), lines 486-498 (the three other day-25 web singles), lines 740-741 (the second-route rule).
- `security/huntress-ctf-game-master/references/web-first-pass.md`: lines 5-16 (the four lines to write before the first mutation), lines 18-28 (named field over sweep), lines 30-40 (reading a negative), lines 50-56 (provenance labels).
- `security/huntress-ctf-game-master/references/web-instance-crashes.md`: lines 22-31 (dead-isolate signature), lines 56-68 (enumerate the served page's own surface first), lines 119-146 (live-but-stateless stub class), lines 219-226 (capture on disk while probing), lines 261-266 (read the attempt's own definition; no artifact bytes), lines 346-349 (guidance byte-identical; cache carries no hint), lines 420-424 (counters present-but-`None` on an untimed single solve).
