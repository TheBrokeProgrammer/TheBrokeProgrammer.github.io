---
title: "Pass the Identity"
date: 2026-10-30 13:02:09 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, web-exploitation, single-solve]
description: "A day-28 web single-solve whose prompt described an identity carried as a copyable pass across a delegated service boundary, solved on arena day 30 although the request captures were not preserved."
image: /assets/img/covers/pass-the-identity.jpg
---

## The challenge

Pass the Identity was day 28 of Huntress CTF 2026 in the web-exploitation lane, run in single-solve mode (`web-exploitation-day-28-pass-the-identity`) and started on arena day 30. The Game Master prompt read: "Your identity is a hall pass — and this building accepts photocopies. Carry it across a delegated service boundary and cash it in where it doesn't belong." (`start.json:6`). The attempt started at 2026-10-30T13:00:29.844Z (`start.json:4`) and the solve was recorded at 2026-10-30T13:02:09Z, one minute and forty seconds later.

A single question had to be answered — `proof-1`, "Recover the proof from Target 1", artifact "Target 1" — with `answer_format` kind `exact_text`, syntax "Submit the exact proof recovered from this target", normalised by `trim` (`q.json:3-10`; `start.json:9-16`). The one `answer_id` was `proof-1` (`start.json:33-35`); `accepted_ids` was empty (`start.json:36`) and `deadline` was `null` (`start.json:37`), so the mode was untimed. The challenge id is taken from the arena cache, not the truncated on-disk directory name (`day-lessons.md:552-555`).

## What the Game Master handed over

Web Exploitation ships no downloadable artifact. The start response returned one live target, "Target 1", as a single `url` under `targets[]` — the player's own pinned instance — with one route entry, `target-1` (`start.json:21-32`). Both the hostname and route path are player-specific capability material, so neither is reproduced here; the target is called the assigned instance. The attempt carried no deadline (`start.json:37`) and `result` was `active` (`start.json:20`).

The response also embeds the multi-kilobyte GM `guidance` playbook, which restates the lane's shape and the untimed target's 30-minute idle timeout (`start.json:19`). That text is byte-identical across lanes and is a documented dead end rather than a hint, as is the cache record, which carries only day, lane, mode and name (`web-instance-crashes.md:346-349`).

No captured page survived. The `x/` capture directory is empty and no accepted-answer file or submit log exists, so the prompt text and the cached flag are the only records. The attempt's counters are the untimed-single-solve shape (`web-instance-crashes.md:420-424`).

## How it was solved

The prompt names its mechanism in two clauses, both read literally rather than as a riddle (`web-instance-crashes.md:65-68`). "Your identity is a hall pass — and this building accepts photocopies" is an identity credential the receiving boundary does not verify as genuine: a copy of the pass is accepted, so the identity is held rather than proven. "Carry it across a delegated service boundary and cash it in where it doesn't belong" is redeeming that identity where one service delegates trust to another and the pass is honoured outside its intended scope. Together they describe one authorization-boundary exploit: an identity minted for one place is accepted at another, on the strength of the copy rather than any re-check.

That is the shape the lane reference tells you to expect from trust-decision prose: wording about a trust decision rather than a data-listing puzzle points at an AUTHORIZATION-shaped exploit (`web-instance-crashes.md:164-166`). Here the object carried is the identity itself — the title's "pass the identity" — and the failure sits at the boundary that should have refused a pass it did not mint. The first-pass discipline applies: quote the clue text that implies the weakness, name the one field most likely to reach the vulnerable operation, and write the smallest test that separates the hypothesis from its alternatives (`web-first-pass.md:5-16`). The field implied by "carry it across a delegated service boundary" is whatever carries the caller's identity across that hop — the pass itself, as a header, cookie or token — and the object of "where it doesn't belong" is the endpoint outside the pass's scope: a single high-probability field, not a sweep (`web-first-pass.md:18-28`).

The instance was worked in one recon window: for a web target, recon and submission must happen together because the target is on a timer (`day-lessons.md:111-119`). Enumerating the served page's own surface before building a theory — the HTML it declares and the subresources it links — is the cheapest structural test and the reference's first step (`web-instance-crashes.md:56-68`).

Because no capture survived, the exact route names, the header or parameter carrying the pass, the token format and the payload are not recorded in the run notes; the method is recoverable, the bytes are not (`web-instance-crashes.md:219-235`).

## Dead ends and wrong turns

- **The title read as a pun, not a mechanism.** "Pass the Identity" invites a title-only reading of the pass-the-X family, when both prompt clauses are an exploit specification; a hypothesis that cannot cite clue text is a guess (`web-first-pass.md:16`; `web-instance-crashes.md:110-117`).
- **The bare route nonce read as a clue.** A single route entry with a random path invites the theory that the path is a record key or a hidden trigger. Route-id differences are the generator's normal shape and nothing links a route to a record (`web-instance-crashes.md:205-217`).
- **Laundering a generic lab pattern as a hypothesis.** A JWT-audience-confusion, token-replay or SSRF-to-metadata pattern is generic lab design, not evidence about this instance; it must be labelled "pattern-matching on generic lab design" and offered as a choice, not run as analysis (`web-instance-crashes.md:110-117`).
- **Reading `guidance` or the cache as a hint.** The multi-kilobyte `guidance` string reads like a brief but is a GM playbook embedded byte-identically across lanes; the cache record carries no description or hint field. Both are documented dead ends (`web-instance-crashes.md:346-349`).
- **A field-name sweep standing in for an authorization test.** Sweeping parameter names with benign values establishes only that the names are accepted; a wrong key and a key the app never reads return byte-identical output, so the sweep is unfalsifiable and its separating oracle must be named first (`web-first-pass.md:22-26`; `web-instance-crashes.md:198-203`).
- **The unpreserved campaign.** The empty `x/` directory is a wrong turn's residue: because per-request evidence was not captured on disk while probing, the exact route, carrying field and payload cannot be recovered now from anything the run left behind (`web-instance-crashes.md:219-235`).
- **Misfiling a sibling's run-state.** The only web run-state files left in the day-30 directory belong to the day-29 sibling challenge ("Queue the Confusion"), not to this one, so mining them for this challenge's submitted value yielded nothing — a gap in the records, not a property of the target (`ctf_cache.json`).

## Result

The submitted `proof-1` was the exact text recovered from the assigned instance and was accepted. Because the capture directory is empty and no answer file survived, that accepted proof value is not recorded in the run notes. What the arena cached is the challenge flag:

```
9cf464d4d3ed0d12767eec2fe80ca608
```

The arena recorded that flag (`ctf_cache.json`, day 30, `web-exploitation-day-28-pass-the-identity`, mode `single_solve`, solved 2026-10-30T13:02:09Z). The same challenge's ladder closed in the same window: its time trial at 2026-10-30T13:02:39Z and its mastery at 2026-10-30T18:51:14Z (`ctf_cache.json`).

## Takeaways

- Read the prompt's nouns literally: "a hall pass this building accepts photocopies of" is an identity the boundary does not verify, and "cash it in where it doesn't belong" is redemption outside the pass's scope.
- When the prose is about a trust decision rather than a data listing, aim at an authorization boundary first and reach for a payload sweep last (`web-instance-crashes.md:164-166`).
- Name the one field that carries the identity across the hop, then write the smallest distinguishing test; a benign field-name sweep is unfalsifiable (`web-first-pass.md:18-28`; `web-instance-crashes.md:198-203`).
- A web challenge has no artifact: `start.json` and `q.json` are the entire specification, and a lone route nonce is sibling-normal rather than a clue (`web-instance-crashes.md:205-217`).
- Capture each probe on disk as it runs; the honest boundary of this writeup is exactly that omission (`web-instance-crashes.md:219-235`).
- Take the challenge's own name and identifiers from the arena cache, not a truncated directory name, and do not mistake a sibling's run-state for this one's (`day-lessons.md:552-555`).

## Sources used

- `s4/day30/eb-exploitation-day-28-pass-the-identity__single_solve/start.json`: lines 2, 4, 6, 9-16, 19-37 (`attempt_id`; `started_at`; prompt; the `proof-1` question with `exact_text`/`trim`; `guidance`; `result`; the single route entry and target; `answer_ids`; empty `accepted_ids`; `deadline: null`).
- `.../q.json`: lines 3-10 (the single question, `exact_text` / `trim`); the sibling `x/` directory: empty.
- `s4/ctf_cache.json`: day-30 entry `web-exploitation-day-28-pass-the-identity` (lane, mode `single_solve`, flag, solved 2026-10-30T13:02:09Z), its `/time_trial` and `/mastery` siblings, and the day-29 sibling `web-exploitation-day-29-queue-the-confusion`.
- `security/huntress-ctf-game-master/references/web-first-pass.md`: lines 5-16, 16, 18-28, 22-26.
- `security/huntress-ctf-game-master/references/web-instance-crashes.md`: lines 56-68, 65-68, 110-117, 164-166, 198-203, 205-217, 219-235, 346-349, 420-424.
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 111-119, 552-555.
