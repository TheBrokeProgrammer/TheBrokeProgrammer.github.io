---
title: "Trust the Build"
date: 2026-10-29 13:01:46 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, web-exploitation, single-solve]
description: "A live web target whose updater installed whatever dependency it was handed; the flag is cached, but the run notes preserved no captured page or derivation."
image: /assets/img/covers/trust-the-build.jpg
---

## The challenge

Trust the Build was a day-26 web-exploitation challenge in Huntress CTF 2026 (the arena served it on day 29), played in single-solve mode under the id `web-exploitation-day-26-trust-the-build`. The start response carried one target and one question and no downloadable artifact: the lane records that "web challenges ship no artifact bytes at all" (`web-instance-crashes.md:265-266`), so the start response is the only specification the attempt gets (`web-instance-crashes.md:261-266`).

The prompt, quoted verbatim from the start response (`start.json`), was a supply-chain story:

> The updater trusts its packages like old friends. Slip a tampered dependency into the build and watch it install your version of the truth.

The single question, `proof-1`, read "Recover the proof from Target 1", with an `exact_text` answer, `trim` normalisation and the syntax "Submit the exact proof recovered from this target" (`q.json`). The attempt opened at 2026-10-29T13:00:42Z and the flag was recorded at 2026-10-29T13:01:46Z — a little over a minute (`start.json`, `ctf_cache.json`).

## What the Game Master handed over

One live target ("Target 1") and one question. Web lanes ship no archive, binary or fixture: everything lives behind the assigned instance, provisioned per player (`web-instance-crashes.md:5-20`). The start response's `routes` array was empty, the sibling-normal shape rather than a clue — a blank `routes: []` is not itself information and should be checked against a solved sibling before anything is read into it (`web-instance-crashes.md:265-267`).

The prompt names the mechanism under test: an updater that trusts its packages and a build that installs whatever dependency it is handed. On its surface that is a package-and-dependency trust bug — the class where a build or update service resolves a dependency name to attacker-supplied content.

The start response's guidance text is the Game Master's CTF-loop playbook, embedded byte-identically in every `start` response across lanes; it is documented as a dead end and is not challenge-specific (`web-instance-crashes.md:346-349`).

## How it was solved

The honest record for this attempt is short. The surviving run notes are the start response and the question set only: the capture directory is empty, no derivation report for this challenge exists in the day-29 tree (the day-29 report files are all for the makefile-variant-diff script lane), and no per-probe evidence file was written. The route sequence, the field that carried the payload, the payload, and the recovered proof string are therefore **not recorded in the run notes**. What is recorded is that the proof was accepted and the flag returned within about a minute.

What can be reconstructed is the framework the lane prescribes. For a web single it is to write four lines before the first mutation: the suspected vulnerability and the clue text supporting it, the field most likely to reach the vulnerable operation, the smallest distinguishing test, and what each outcome would establish (`web-first-pass.md:5-16`); a hypothesis that cannot cite clue text is a guess expected to cost time (`web-first-pass.md:16`). The clue here was unusually direct: the prompt itself named an updater, packages, and a build that installs what it is handed. The lane argues for one high-probability field with a clue-shaped payload rather than a broad field-name sweep, since a sweep with benign values proves only that the names are accepted, not that any value reaches the operation (`web-first-pass.md:18-28`). It also fixes the reading of a negative up front: an empty result means no rows matched and does not alone prove the route static, and two identical observer responses mean re-examine the input path rather than keep probing (`web-first-pass.md:30-40`, `web-first-pass.md:37-38`).

Because no capture survived, the technique this attempt used cannot be stated as a reproduction. The most that can be said honestly is that the challenge closed quickly — the signature of a target whose clue named its own mechanism rather than one that had to be discovered (`web-instance-crashes.md:66-68`).

## Dead ends and wrong turns

No wrong turns are recorded for this attempt itself: the run notes hold no probe log and no intermediate observations. What the lane's references record are the failure modes this shape provokes, which a solver should decide against before the first request:

1. **Reading the prompt as a riddle instead of literally.** The lane warns that a hint like "inspect the visible notes" usually means the visible page, not the route it was mapped to on sight, and that a fast solve is almost never a riddle — it is "open the page, look at what it loads, read it" (`web-instance-crashes.md:66-68`).
2. **Building an exploit theory before enumerating the page's own surface.** The corrected first move is one request per declared subresource — `<link href>`, `<script src>`, any `url()` inside returned CSS, `/favicon.ico` — read for a `proof`-shaped string before any payload work (`web-instance-crashes.md:56-65`).
3. **Mistaking a dead or constant target for a wrong hypothesis.** A crashed isolate serves one identical body for everything and "mimics a wrong hypothesis perfectly"; the tell is a per-route size difference, and a live-but-stateless target answers `200` with the same bytes for every input, making every hypothesis unfalsifiable (`web-instance-crashes.md:22-31`, `web-instance-crashes.md:119-124`). Neither should be mistaken for a closed lane.
4. **Sweeping field names with benign values and calling it a test.** A key-name sweep is unfalsifiable — a wrong key and a key the app never reads produce byte-identical output — so "N field names tried" is not evidence the field was ever reached (`web-instance-crashes.md:198-203`).
5. **Concluding "the instance is broken" instead of "my pinned target is dead".** Because hosts are pinned per player, "other teams are solving it" does not mean the platform is healthy for you; the correct diagnosis of a dead target is a dead target, never a platform outage or a wrong technique (`web-instance-crashes.md:18-20`).

Two process traps this campaign family recorded: the wrong-literal trap — when every value of a field is rejected, suspect a wrong literal rather than a wrong mechanism before concluding the route is closed (`day-lessons.md:556-559`) — and the id trap, where ids rebuilt from a truncated on-disk directory name submit as `result=None` (`day-lessons.md:552-555`).

## Result

The Game Master accepted the proof and returned the challenge flag:

```
52e4a351c028327b19d62bf3f84b27db
```

That is the value the arena cached for `web-exploitation-day-26-trust-the-build` single-solve, solved 2026-10-29T13:01:46Z (`ctf_cache.json`); the attempt opened at 2026-10-29T13:00:42Z (`start.json`), a solve window of about a minute.

What is missing: the accepted proof string for `proof-1` is **not recorded in the run notes**, and neither is the route sequence, the payload, or any captured page — the attempt's capture directory is empty and no derivation report for it survives in the day-29 tree.

## Takeaways

- A web single hands you its whole specification in the start response, because web lanes ship no artifact bytes (`web-instance-crashes.md:261-266`). Read `prompt`, `questions[].answer_format` and `targets[]` first, and write the hypothesis plus expected observation before the first probe (`web-first-pass.md:5-16`).
- Take a literal prompt literally: when the clue names the mechanism, the fastest path is the obvious one, not a riddle (`web-instance-crashes.md:66-68`).
- Decide the meaning of a negative before sending the test, so an empty or identical response reads as "no rows matched" or "re-examine the input path", not "the route is static" (`web-first-pass.md:30-40`).
- Capture each probe's status and body to disk as it happens; an inline-only campaign leaves nothing to hand over when the run is reviewed (`web-instance-crashes.md:221-235`). That missing capture is exactly why this writeup cannot state the technique.

## Sources used

- `s4/day29/web-exploitation-day-26-trust-the-build__single_solve/start.json` (prompt, mode, single target, opening timestamp) and `q.json` (question `proof-1`, `exact_text`, `trim`).
- `s4/ctf_cache.json` (challenge id, lane, mode, flag and solve time).
- `security/huntress-ctf-game-master/references/web-first-pass.md`: lines 5-16 (four lines before the first mutation), line 16 (guess versus clue), lines 18-28 (test design), lines 30-41 (reading a negative), lines 58-89 (the Ask Again Later case study), lines 91-94 (checklist, not a catalogue).
- `security/huntress-ctf-game-master/references/web-instance-crashes.md`: lines 5-20 (hosts pinned to the player), lines 22-31 (dead isolate), lines 56-68 (enumerate the page's surface; read prose literally), lines 119-124 (live-but-stateless), lines 198-203 (unfalsifiable key sweeps), lines 221-235 (capture on disk), lines 261-267 (read the attempt's own definition; web ships no bytes), lines 346-349 (guidance text byte-identical across lanes).
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 543-547 (web ladder single→time-trial→mastery), lines 548-555 (mastery is four apps; ids from the cache), lines 556-559 (wrong literal versus wrong mechanism), lines 560-565 (union-body shotgun for event/webhook endpoints).
