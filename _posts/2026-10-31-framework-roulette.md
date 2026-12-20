---
title: "Framework Roulette"
date: 2026-10-31 13:31:08 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, web-exploitation, single-solve]
description: "A single-solve web challenge whose one live target was a small app on an unfamiliar framework, where the proof came out of the app's own disclosure chain rather than from payload brute force."
image: /assets/img/covers/framework-roulette.jpg
---

## The challenge

Framework Roulette was Huntress CTF 2026's day-30 challenge in the web-exploitation lane, solved in single-solve mode on arena day 31 (`web-exploitation-day-30-framework-roulette`, `ctf_cache.json:6555-6568`). The prompt states the design outright: "New stack, no map, no familiar names. Everything you've learned, none of your crutches — prove the skills travel" (`start.json:6`). The lane's point is that each live target is a small application written on a different framework — across the day this challenge served a native Node.js status page, an Express-style case portal, a Flask search form, a plain PHP reader, a Django workspace, and an ASP.NET Core Blazor Server app (`webmastery/targets.json:9-14`, snapshots in `webmastery/snapshots/d30fr_Target*.html`) — so a technique verified on one stack has to be re-established from the served bytes on the next. Web challenges ship no downloadable artifact: a `start` returns live target sites in `targets[]` (`start.json:19,27-32`).

The single-solve attempt started at 2026-10-31T13:00:21.308Z with exactly one target to work and one answer to submit (`start.json:2-3`). The flag was banked at 2026-10-31T13:31:08.768Z, roughly half an hour later — just past the ~30-minute idle expiry an untimed web target carries (`start.json:19`).

## What the Game Master handed over

The start response is short and, for a web lane, complete: mode `single_solve`, one route entry `target-1` with a random-hex path, one `targets[]` entry named "Target 1" bound to the assigned instance, `answer_ids` of exactly `["proof-1"]`, `accepted_ids` empty, and `deadline: null` (`start.json:21-37`). No artifact bytes are attached; `x/` (the capture directory for this attempt) is empty, which is the first thing that matters for the writeup.

`q.json` declares the single question: "Recover the proof from Target 1.", with `answer_format.kind` `exact_text` and `normalization` `trim` (`q.json:2-10`).

The proof format for this challenge family is a leaked configuration object. The same generator writes `{"environment":"production","support_note":"proof_<32hex>"}` into a backup file, and the `support_note` value is the string the Game Master wants (`webmastery/REPORT.md:60-61`; `web31_FINDINGS.md:28-29`). The sibling modes were played the same day: the time trial banked a flag at 2026-10-31T13:57:36Z and the mastery at 2026-10-31T15:12:26Z (`ctf_cache.json:6569+`), and the mastery's start is the record that shows the lane's six-app lineup.

## How it was solved

The one durable method the run notes attach to this lane is: reconnaissance before mutation. The written order is explicit — fetch every subresource the served HTML declares, read the page's prose literally, and check that the prose is unique to this challenge before treating it as a hint (`web-instance-crashes.md:56-68`). For the framework this lane reuses across web challenges, a tiny Node status page, the chain is recorded end to end: the page's own HTML carries a deployment note about reviewing "crawler policy", `robots.txt` discloses a `/deploy-<hex>/` path, and the directory index at that path holds `site-config-<hex>.json.bak`, whose `support_note` is the proof (`day-lessons.md:25-28`; `web31_FINDINGS.md:19`).

That is the shape of the solve:

```
GET /robots.txt                        -> Disallow: /deploy-<hex>/
GET /deploy-<hex>/                     -> directory index
GET /deploy-<hex>/site-config-<hex>.json.bak
   -> {"environment":"production","support_note":"proof_<32hex>"}
```

The captured pages for this challenge show both tells on the status-page app: its footer calls it a "tiny native Node.js HTTP server" and its HTML comment reminds the operator to "review crawler policy before launch" (`webmastery/snapshots/d30fr_Target1.html`; `fr/t1.html`). Following that chain to the `support_note` is the route the notes record for this app family, and the recovered value was submitted under the exact `answer_id` `proof-1` from the start response (`start.json:33-36`).

Provenance matters here and the run notes are explicit about it: the single-solve's own served page and request pair were not saved (`x/` is empty), so the chain above is the recorded behaviour of the same app family on the same challenge — the mastery's Target 1 (`webmastery/targets.json:9`, `webmastery/snapshots/d30fr_Target1.html`) — not a preserved transcript of the single-solve request itself. What the disk does settle is the outcome: the mode is scored CORRECT and the flag is cached against it (`ctf_cache.json:6555-6568`).

## Dead ends and wrong turns

- **Only the outcome, not the transcript.** The single-solve's served page and request pair are absent from the run notes (`x/` is empty), so the exact request sequence cannot be reconstructed from disk. The disclosure chain above is carried over from the family record, and is labelled as such.
- **Key-name sweeps are not injection tests.** Sweeping dozens of field names with benign values is unfalsifiable — a wrong key and a key the app never reads return identical bytes — so it cannot distinguish "wrong field" from "input ignored entirely"; name the oracle that would differ before sweeping (`web-instance-crashes.md:196-203`).
- **An empty result is not a static route.** `{"rows":[]}` means no rows matched that request; reading it as proof that the route is dead or the vulnerability absent is the documented interpretation error (`web-first-pass.md:32-40`).
- **A dead isolate mimics a wrong hypothesis.** Every route returning one tiny identical body (`error code: 1101`) means the origin is down, not that the technique failed; re-test the instance before re-reasoning the exploit, and read the status code first because `410 Gone` is terminal while `500`/`1101` is worth waiting on (`web-instance-crashes.md:24-32,35-38`).
- **LFI wrappers on the PHP sibling were dead.** On the plain-PHP target of this lane's family, `php://filter` and other wrappers were blocked by the app's hard `pages/` prefix, the Apache logs were not reachable, and the session upload-progress race never opened because the edge buffers the request body (`web31_FINDINGS.md:34-36`).

## Result

The submitted proof was accepted and the challenge returned flag:

```
0b18f7c29de5a08b6edfec3572932eab
```

That flag is what the arena cached for `web-exploitation-day-30-framework-roulette` in single-solve mode, solved 2026-10-31T13:31:08.768Z (`ctf_cache.json:6555-6568`). The same challenge's time-trial and mastery modes were banked later the same day, the mastery with all six proofs accepted (`webmastery/REPORT.md:18-24`, `ctf_cache.json:6569+`).

## Takeaways

- **Reconnaissance beats payloads on this lane.** The recorded solves read the served page and its own subresources first, then follow a disclosure chain the app volunteers; the acceptance signal is a `proof_<32hex>` string, never a 200 (`day-lessons.md:479-484`).
- **Follow the disclosure chain, do not fuzz for it.** On the Node status page the chain is `robots.txt` → `/deploy-<hex>/` → `site-config-<hex>.json.bak`; it is deterministic and costs three requests (`day-lessons.md:25-28`).
- **Web lanes are a ladder with per-mode flags.** Single-solve is the bare id, `/time_trial` and `/mastery` are suffixes, and solving the single does not unlock mastery — take ids from the arena cache, never from the on-disk directory name (`day-lessons.md:545-547,552-555`).
- **Save the capture at the time of the request.** A lane whose target page is never written to disk leaves the next review unable to reconstruct the request, which is exactly the gap here — the capture belongs on disk while probing, not from memory afterwards (`web-instance-crashes.md:219-226`).

## Sources used

- `b-exploitation-day-30-framework-roulette__single_solve/start.json`: lines 2-3 (attempt id, mode, start time), line 6 (prompt), lines 19,27-37 (web-lane guidance, targets, routes, answer_ids).
- `b-exploitation-day-30-framework-roulette__single_solve/q.json`: lines 2-10 (the single question, `exact_text`/`trim`).
- `/root/huntress/s4/ctf_cache.json`: lines 6555-6568 (single-solve flag and solve time), lines 6569+ (time-trial and mastery entries).
- `webmastery/REPORT.md`: lines 18-24 (mastery flag, all six proofs accepted), lines 60-61 (proof format), line 101 (targets retired).
- `webmastery/targets.json`: lines 9-14 (six-app framework lineup), line 16 (capture caveat).
- `webmastery/snapshots/d30fr_Target1.html` and `fr/t1.html` (Node status page: footer and crawler-policy comment).
- `web31_FINDINGS.md`: line 19 (recorded `robots.txt` → `/deploy-…/` → `site-config-….json.bak` chain on a sibling target), lines 28-29 (proof format), lines 34-36 (PHP LFI wrapper dead ends).
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 25-28 (Node status-page disclosure chain), lines 479-484 (web singles as 2-3 requests; `proof_` is the acceptance signal), lines 545-547 (web ladder), lines 552-555 (ids from the cache, not the directory).
- `security/huntress-ctf-game-master/references/web-first-pass.md`: lines 32-40 (reading a negative; empty result is not static).
- `security/huntress-ctf-game-master/references/web-instance-crashes.md`: lines 24-32, 35-38 (dead isolate vs crashed origin), lines 56-68 (enumerate the served page's own surface first), lines 196-203 (a key-name sweep is unfalsifiable), lines 219-226 (capture on disk while probing).
