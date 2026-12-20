---
title: "Queue the Confusion"
date: 2026-10-30 13:02:20 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, web-exploitation, single-solve]
description: "A day-29 web single-solve whose prompt described a job queue returning another party's outcome stamped with the caller's name, solved in under two minutes although the request captures were not preserved."
image: /assets/img/covers/queue-the-confusion.jpg
---

## The challenge

Queue the Confusion was day 29 of Huntress CTF 2026 in the web-exploitation lane, played in single-solve mode under the challenge id `web-exploitation-day-29-queue-the-confusion` and recorded on arena day 30 (`ctf_cache.json`, day 30). The id is taken from the arena cache, not the truncated on-disk directory name (`day-lessons.md:552-555`).

The Game Master prompt read: "Your job went into the queue with your name on it. Loosen the binding and watch somebody else's outcome come out wearing your stamp." (`start.json:6`). The attempt started at 2026-10-30T13:00:29.372Z (`start.json:4`) and the solve was recorded at 2026-10-30T13:02:20.522Z — one minute and fifty-one seconds later.

One question: `proof-1`, "Recover the proof from Target 1", artifact "Target 1", `answer_format` kind `exact_text`, normalised by `trim` (`q.json:3-10`; `start.json:9-16`). The one `answer_id` was `proof-1`, `accepted_ids` was empty and `deadline` was `null` (`start.json:28-32`), so the mode was untimed.

## What the Game Master handed over

Web Exploitation ships no downloadable artifact. The start response returned one live target, "Target 1", as a single `url` under `targets[]` — the player's own pinned instance — with an empty `routes` list (`start.json:20-27`). The hostname is player-specific capability material and is not reproduced here; the target is called the assigned instance throughout.

No captured page survived. The `x/` capture directory is empty and no accepted-answer file or submit log exists, so the prompt text and the cached flag are the only first-hand records; the exact proof value is not recorded in the run notes. The embedded multi-kilobyte GM `guidance` playbook is byte-identical across lanes and a documented dead end, as is the cache record, which carries only day, lane, mode and name (`web-instance-crashes.md:346-349`).

The challenge's next rung survives: its mastery attempt began at 2026-10-30T13:14:23.601Z with six targets, answer ids `proof-1`..`proof-6` (`web29_m_resume:2-6, 85-118`). The recorded `accepted_ids` are `proof-1`, `proof-2`, `proof-3`, `proof-5` and `proof-6`, leaving `proof-4` outstanding (`web29_m_resume:119-125`), and a watcher later saw that attempt settle as `result=cleaned` with zero targets (`watch_web.log`). A web mastery bundles *different* apps, with target order positional (`day-lessons.md:548-551`); the one target captured on disk was a PHP `include` reader app, "Runbook Nook" (`web_t4_deadend.md:1-6`).

## How it was solved

The prompt names its mechanism in three clauses, read literally (`web-instance-crashes.md:65-68`). "Your job went into the queue with your name on it" is a job record keyed by the submitter's name; "loosen the binding" names the job-to-owner binding as the weak link; "watch somebody else's outcome come out wearing your stamp" is the queue returning another party's result under the requester's own identity. Together: one authorization failure at the queue's result boundary — a job retrieved by a handle not re-checked against the caller, so another party's outcome is returned stamped with the caller's name.

That is the shape the lane reference expects from trust-decision prose: wording about a trust decision rather than a data listing points at an authorization-shaped exploit (`web-instance-crashes.md:164-166`). The lane's catalogue also names an id-ownership IDOR on a record route (`day-lessons.md:113-119`) — the same "the id outruns its owner" class.

The first-pass discipline applies: quote the clue that implies the weakness, name the field most likely to reach the operation, and write the smallest test that separates the hypothesis from its alternatives (`web-first-pass.md:5-16`). Here that field is the queue identifier the result route consumes, and the test is one request for a job's outcome under a handle that is not the caller's, with the outcome fixed before sending: a changed record or owner means the binding is loose, an unchanged body means the value never reached the operation (`web-first-pass.md:18-28`). Enumerating the served page's surface — the HTML it declares and the subresources it links — is the cheapest structural step (`web-instance-crashes.md:56-68`), and recon with submission belong in one window because a web target is on a timer (`day-lessons.md:111-119`).

The under-two-minute solve is itself a signal: a two-minute solve is almost never a riddle — usually it is "open the page, look at what it loads, read it" (`web-instance-crashes.md:65-75`). Because no capture survived, the exact route names, identifier field, payload and proof value are not in the run notes; the method is recoverable, the bytes are not (`web-instance-crashes.md:219-235`).

## Dead ends and wrong turns

- **The title read as a pun, not a mechanism.** "Queue the Confusion" invites a title-only reading (type confusion, a worker-queue race). The working reading takes all three clauses as an exploit specification — the keyed job, the loosened binding, the stamped result — because a hypothesis that cannot cite clue text is a guess (`web-first-pass.md:16`).
- **Mining a sibling's run state for the value.** The surviving web run-state files belong to the same challenge but a *different mode*: they are the mastery attempt, keyed by per-target ids `proof-1`..`proof-6`, recording accepted *mastery* proofs, not the single's (`web29_m_resume:111-125`). The single's `proof-1` is simply absent — a gap in the records.
- **The challenge's own mastery Target 4 was a filename dead end.** That target was a PHP `include` reader app behind a hard `pages/` prefix; 340 candidate names across five extensions (1,700 probes) gave zero hits, and neither wrapper use, source disclosure, log poisoning nor an upload race moved it (`day-lessons.md:796-802`; `web_t4_deadend.md:22-31`).
- **A field-name sweep standing in for the exploit.** A sweep of candidate parameter names with benign values establishes only that the names are accepted; a wrong key and a key the app never reads return byte-identical output, so the sweep is unfalsifiable (`web-first-pass.md:22-26`; `web-instance-crashes.md:198-203`).
- **Laundering a generic lab pattern as a hypothesis.** A "queue drains a worker" or "a health endpoint triggers processing" story is generic lab design, not evidence about this instance; absent a matching mention in the attempt's own files it is a labelled guess, not analysis (`web-instance-crashes.md:110-117`).
- **Reading `guidance` or the cache as a hint.** The `guidance` string reads like a brief but is a GM playbook embedded byte-identically across lanes, and the cache record carries no description or hint field; both are documented dead ends (`web-instance-crashes.md:346-349`).
- **The unpreserved campaign.** The empty `x/` directory is a wrong turn's residue: because per-request evidence was not captured while probing, the exact route, identifier field and payload cannot be recovered now (`web-instance-crashes.md:219-235`).

## Result

The submitted `proof-1` was the exact text recovered from the assigned instance and was accepted, but the capture directory is empty and no answer file survived, so that proof value is not recorded in the run notes. What the arena cached is the challenge flag:

```
2c372e920b514b2346ff471091db361a
```

The arena recorded the flag (`ctf_cache.json`, day 30, `web-exploitation-day-29-queue-the-confusion`, mode `single_solve`, solved 2026-10-30T13:02:20Z).

## Takeaways

- Read the prompt's clauses literally: a job keyed by its owner's name, a binding that can be loosened, and another party's outcome returned under your own stamp are three statements of one authorization failure.
- When the prose describes a trust or ownership decision rather than a data listing, aim at the record-ownership boundary first and reach for a payload sweep last (`web-instance-crashes.md:164-166`; `day-lessons.md:113-119`).
- Name the one field that carries the record's identity, then write the smallest distinguishing test; a benign field-name sweep is unfalsifiable (`web-first-pass.md:18-28`; `web-instance-crashes.md:198-203`).
- A web challenge has no artifact: `start.json` and `q.json` are the whole spec, and a live target is on a timer, so recon and submission belong in one window (`day-lessons.md:111-119`).
- Capture each probe on disk as it runs; the honest boundary of this writeup is exactly that omission (`web-instance-crashes.md:219-235`).

## Sources used

- `s4/day30/-exploitation-day-29-queue-the-confusion__single_solve/start.json`: line 4 (`started_at`), line 6 (prompt), lines 9-16 (question `proof-1`, `exact_text`, `trim`), lines 20-32 (`result`, `routes`, single target, `answer_ids`, empty `accepted_ids`, `deadline: null`).
- `.../q.json`: lines 3-10 (the single question, `exact_text` / `trim`).
- `s4/day30/web29_m_resume_20261030T171157Z.json` and `web29_m_reprov_181913Z.json` (same challenge, mastery mode): lines 2-6 (`attempt_id`, `mode`, `started_at`, `name`, `prompt`), lines 85-110 (six targets), lines 111-125 (`answer_ids` and `accepted_ids`).
- `s4/day30/web_t4_deadend.md`: lines 1-6 (generator and skins), lines 22-31 (techniques tried), lines 33-36 (conclusion).
- `s4/day30/watch_web.log`: the watcher line recording this challenge's mastery as `result=cleaned` with zero targets.
- `s4/ctf_cache.json`: day-30 entry `web-exploitation-day-29-queue-the-confusion` (lane, mode `single_solve`, flag, solved 2026-10-30T13:02:20Z).
- `security/huntress-ctf-game-master/references/web-first-pass.md`: lines 5-16, 16, 18-28, 22-26.
- `security/huntress-ctf-game-master/references/web-instance-crashes.md`: lines 56-68, 65-75, 110-117, 164-166, 198-203, 219-235, 346-349.
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 111-119, 548-551, 552-555, 796-802.
