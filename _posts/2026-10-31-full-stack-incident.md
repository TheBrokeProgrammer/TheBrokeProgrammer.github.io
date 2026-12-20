---
title: "Full Stack Incident"
date: 2026-10-31 13:27:07 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, web-exploitation, single-solve]
description: "A single-solve web challenge whose proof was recovered from the assigned instance's exposed service routes, and whose flag was banked at 13:27:07Z as the day-31 arena closed."
image: /assets/img/covers/full-stack-incident.jpg
---

## The challenge

Full Stack Incident was day 31 of Huntress CTF 2026 in the web-exploitation lane, run in single-solve mode (`web-exploitation-day-31-full-stack-incident`; the bare id is the single-solve, and `/time_trial` and `/mastery` are suffixes — `day-lessons.md:552-555`). The Game Master's prompt set a theme rather than a task: "Reconstruct the unsigned fetch-to-worker incident from the request log. Follow the exposed service routes to reproduce it, inspect the resulting evidence, then submit a detector and repair that block the attack while preserving signed status checks." (`start.json`).

The graded surface was far smaller than that brief. The attempt carried a single question, `proof-1`, "Recover the proof from Target 1.", with answer format `exact_text` and normalisation `trim` (`q.json`). There was no detector to author and no repair to submit: the only thing the Game Master would accept was the proof string sitting on the one assigned instance. The untimed attempt started at 2026-10-31T13:00:25Z and the flag was recorded at 2026-10-31T13:27:07Z, about twenty-seven minutes later, as the arena was closing (`start.json`, `ctf_cache.json`).

## What the Game Master handed over

Web-exploitation challenges ship no downloadable artifact. Each `start` returns the player's own live targets in `targets[]`, and the day-31 single-solve returned exactly one: "Target 1", reachable at a per-player host over an exposed route nonce (`start.json`). Both the hostname and the route nonce are player-specific capability material, so neither is reproduced here. The target served a small generated web application in the same family as the rest of the lane.

The challenge's own definition is the only specification a web challenge gives (`web-instance-crashes.md:261-266`), and it declared one answer id, `proof-1`, bound to "Target 1", with a `trim`-normalised exact-text answer. The same challenge's later modes confirm the family shape: mastery handed over eight targets spanning Node, Flask, PHP/Apache, Django, Fastify, FastAPI and Actix applications, every one of them asking the identical "Recover the proof from Target N." question (`webmastery/bundle_d31-full-stack-incident/gm_status.json:10-98`; `web31_FINDINGS.md:16-23`). The proof the family exposes is a `proof_<32hex>` string, and the day's reports record its carrier: a generated configuration document shaped `{"environment":"production","support_note":"proof_<32hex>"}` (`web31_FINDINGS.md:25-29`).

The lane is a ladder, single-solve first, then time trial, then mastery (`day-lessons.md:545-547`). Single-solve closed at 13:27:07Z; the time trial and mastery for the same challenge were banked later the same afternoon (`webmastery/REPORT.md:18,34`).

## How it was solved

The single-solve instance's own response bytes were not preserved in the run notes — only `start.json` and `q.json` survive for this attempt, and neither the route nonce nor the host appears in any capture. The one fact recorded is the outcome: `proof-1` was recovered from the assigned instance and accepted, and the Game Master banked the flag at 13:27:07Z (`ctf_cache.json`).

What the same challenge's day-31 web work documents is the shape of that recovery, and it is deliberately shallow. This lane is a reconnaissance problem, not an exploit hunt: the served page tells you what it loads, and the honest first move is one request per surface the HTML itself declares (`web-instance-crashes.md:57-68`). The family's fastest route was structural, not payload-driven. On the Service Postcard-style target the chain was a crawl-policy file, then a directory listing, then a shipped backup: `robots.txt` disallowed a deploy directory, the directory served its own listing, and a `site-config-*.json.bak` file inside it carried the proof in its `support_note` field — a `proof_<32hex>` string, exact-text, exactly the declared format (`web31_FINDINGS.md:19,25-29`). No authentication, no injection, no traversal: the application volunteered the answer through a file it should never have shipped.

Recovery was therefore "read the bytes the app hands you, submit the one exact string." The proof was submitted against the exact answer id from the start response, under its declared `trim` normalisation, and accepted.

## Dead ends and wrong turns

The single-solve attempt's own probe log was not retained, so the dead ends below are the ones the same challenge's day-31 web work recorded; they are the traps this generator sets.

1. **Treating the theme prompt as the task.** The prompt advertised reconstructing an incident, authoring a detector and a repair. The graded question was "recover one proof" (`q.json`). Building a detector was never the ask, so the advertised depth did not apply to the single-solve draw.
2. **A crashed isolate read as a wrong technique.** One probe returned `error code: 1101` (Cloudflare's origin-down signal) — a dead target that mimics a wrong hypothesis perfectly; the correct response is to re-test or re-provision the instance, not to re-reason the exploit (`i4.html`; `web-instance-crashes.md:22-31`).
3. **The generator's boilerplate read as a clue.** Prose such as "Access review queue", "one deliberately isolated security boundary" and "Inspect the visible notes, map the feature route" appears verbatim across sibling instances and is not a per-challenge hint (`web-instance-crashes.md:69-75`; `webmastery/snapshots/d31fsi_Target6.html:17-27`).
4. **A wrapper and traversal sweep defeated by a hard `include` prefix.** On the PHP target, `php://filter` and other wrappers were dead against the fixed `include('/var/www/html/pages/' . $_GET['doc'])` prefix, as were `.phps`, backup and MultiViews spellings, and the `/pages/` listing (`web31_FINDINGS.md:22,34`).
5. **Log-file and pipe reads with no output channel.** `/var/log/apache2/*.log`, `/proc/{1,14}/fd/*` and `/dev/stdout`/`/dev/stderr` all failed to yield a read-back (`web31_FINDINGS.md:35`).
6. **An upload-progress race that never opened.** The `/tmp/sess_*` session-file race was dead because the edge buffers the request body, so the progress window the race depends on never appears (`web31_FINDINGS.md:36`).

That is six recorded dead ends across the family's day-31 web work.

## Result

The submitted `proof-1` was accepted on the assigned instance and the Game Master recorded the challenge flag:

```
e97703210f4affa41a2b97e177c9f749
```

That flag is the value cached for `web-exploitation-day-31-full-stack-incident` (mode `single_solve`), solved at 2026-10-31T13:27:07Z (`ctf_cache.json`). It landed as the arena closed on the event's final day. The same challenge's time trial and mastery secured later that afternoon (`webmastery/REPORT.md:18,34`), completing the lane's ladder.

## Takeaways

- Read the question, not the prompt. A web challenge's graded surface is `questions[]` in `start.json`, and the day-31 single-solve's single proof question had nothing to do with the prompt's detector-and-repair theme.
- On this generator the proof is a shipped file, not a cracked one. Enumerate the served page's own surface — every declared subresource, crawl-policy file and backup — before building an exploit theory (`web-instance-crashes.md:57-68`).
- A crashed target mimics a wrong hypothesis. `1101` (origin down) and a constant body are diagnostics to run before re-reasoning the technique (`web-instance-crashes.md:22-31,119-150`).
- A lane's prose is boilerplate until proven unique. Diff an open challenge's page against a solved sibling before treating a sentence as a hint (`web-instance-crashes.md:69-75`).
- Preserve captures as they happen. Because the single-solve's bytes were not saved, its exact route and payload are unrecoverable; the retired targets now answer `410 completed` and cannot be re-read (`webmastery/REPORT.md:99-102`).
- Take challenge ids from `ctf_cache.json`, never from the on-disk directory name, which is truncated (`day-lessons.md:552-555`).

## Sources used

- `s4/ctf_cache.json`, `web-exploitation-day-31-full-stack-incident` entry: day 31, mode `single_solve`, flag, and `solved_by.at = 2026-10-31T13:27:07.865Z`.
- `s4/day31/-exploitation-day-31-full-stack-incident__single_solve/start.json`: prompt, `proof-1`, the single target and route, and `started_at = 2026-10-31T13:00:25.149Z`.
- `s4/day31/-exploitation-day-31-full-stack-incident__single_solve/q.json`: the one question, `exact_text` / `trim`.
- `s4/day31/web31_FINDINGS.md`: lines 3-7 (web ladder status), 16-23 (targets observed), 25-29 (proof shape and carrier; values not retained), 31-40 (Target 4 PHP LFI dead ends).
- `s4/day31/webmastery/REPORT.md`: lines 27-44 (mastery CORRECT, attempt, targets), 46-61 (values not recoverable, proof format), 99-102 (targets retired to `410 completed`).
- `s4/day31/webmastery/bundle_d31-full-stack-incident/gm_status.json`: lines 10-98 (proof-1..8 questions), 123-132 (accepted ids).
- `s4/day31/webmastery/snapshots/d31fsi_Target6.html`: lines 17-27 (shared boilerplate prose).
- `s4/day31/i4.html`: the `error code: 1101` capture.
- `security/huntress-ctf-game-master/references/web-instance-crashes.md`: lines 22-31 (dead isolate), 57-68 (enumerate the served surface), 69-75 (boilerplate hints), 119-150 (live-but-stateless target), 261-266 (read the attempt's own definition), 255-288 (escalation-report discipline).
- `security/huntress-ctf-game-master/references/web-first-pass.md`: lines 30-40 (reading a negative result).
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 545-547 (web ladder order), 552-555 (challenge ids from `ctf_cache.json`), 847 (chunking).
