---
title: "Internal Affairs"
date: 2026-10-29 13:15:57 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, web-exploitation, single-solve]
description: "An SSRF-then-IDOR single-solve web challenge whose own prompt named the two-boundary chain, solved on arena day 29 although the request captures were not preserved."
image: /assets/img/covers/internal-affairs.jpg
---

## The challenge

Internal Affairs was day 27 of Huntress CTF 2026 in the web-exploitation lane, run in single-solve mode and started on arena day 29. The Game Master prompt read: "Two service boundaries, one hallway. Use the public fetch to knock on the internal door, then borrow somebody else's records on the way out." (`start.json`). The attempt started at 2026-10-29T13:00:42Z and the solve was recorded at 2026-10-29T13:15:57Z. A single question had to be answered — "Recover the proof from Target 1" — with `answer_format` kind `exact_text`, syntax "Submit the exact proof recovered from this target", normalized by `trim` (`q.json`). The submitted id was `proof-1` (`start.json`, `answer_ids`).

## What the Game Master handed over

Web Exploitation ships no downloadable artifact. The start response returned one live target, "Target 1", as a single `url` under `targets[]` — the player's own pinned instance — plus the GM guidance text (`start.json`), which restates the lane's shape: an attempt returns its live target sites in `targets[]`, and an untimed target "stops after 30 minutes without activity", so a lapsed attempt has to be restarted for a fresh one (`start.json`). This attempt carried no deadline (`deadline: null`) and a blank `routes: []`. The blank route list is noted only to dismiss it: it is not a clue, because solved web siblings carry it too, so a web challenge's whole specification is the `start.json` itself (`web-instance-crashes.md:261-266`).

No route nonces, no `/api/clues` payload and no captured page survived. The `x/` capture directory is empty, and neither an accepted-answer file nor a submit log exists in the run directory, so the prompt text and the cached flag are the only remaining records.

## How it was solved

The prompt names its own mechanism in two clauses, and both were read literally rather than as a riddle (`web-instance-crashes.md:65-68`). "Use the public fetch to knock on the internal door" is server-side request forgery: a handler that fetches a caller-supplied URL — the "public fetch" — is pointed at a service reachable only from inside the deployment — the "internal door". "Borrow somebody else's records on the way out" is an insecure direct object reference: once the fetch crosses into the internal service, a record belonging to another identity is retrieved by object reference rather than through an ownership check. The two clauses therefore describe one chained exploit across "two service boundaries": SSRF inward to cross the network boundary, then IDOR to cross the ownership boundary on the way out.

That reading is the discipline the lane reference demands. Before the first mutation, state the suspected vulnerability and quote the clue text that implies it, name the one field most likely to reach the vulnerable operation, and write the smallest test that distinguishes the hypothesis (`web-first-pass.md:5-16`). Here the field implied by "the public fetch" is the URL the app fetches on the caller's behalf — the SSRF parameter — and the object of the IDOR is whatever the internal boundary exposes as records. Enumerating the served page's own surface before building a theory — the HTML it declares and the subresources it links — is the cheapest structural test and the reference's first step (`web-instance-crashes.md:56-68`).

The instance was exercised in one recon window, matching the lane rule that recon and submission for a web target must happen together because the target is on a timer (`day-lessons.md:111-119`). Because no capture survived, the exact route names, parameter names and payload for this instance are not recorded in the run notes; what follows is the method the prompt pins, not a reconstruction of bytes that were not saved. That gap is the cost of the lane's capture discipline going unapplied: each probe's status code and exact body should be written to disk as it happens, with the outgoing request captured too, because an inline-only campaign leaves nothing to hand over afterwards (`web-instance-crashes.md:219-235`).

## Dead ends and wrong turns

- **The blank `routes: []` read as a clue.** A blank route list invites the theory that a route is hidden until triggered. It is not: solved web siblings carry the same blank list, so nothing can be read into it, and the attempt file is the only specification a web challenge gives you (`web-instance-crashes.md:261-266`).
- **Laundering a generic SSRF lab pattern as a hypothesis.** The obvious "internal door" patterns — a health endpoint that drains a worker, a cron job, a queue trigger — are generic lab design, not evidence about this instance. A hypothesis sourced that way has to be labelled "no supporting evidence — pattern-matching on generic lab design" and passed to the user as a choice, not run as analysis; inventing a mechanism the instance never mentions is what this rule forbids (`web-instance-crashes.md:110-117`).
- **Reading the guidance playbook as a hint.** The multi-kilobyte `guidance` string in `start.json` reads like a challenge brief but is a GM playbook embedded byte-identically across lanes, so no sentence of it hints at Internal Affairs; it and the `ctf_cache.json` record are the two documented dead ends, checked once and set aside (`web-instance-crashes.md:346-348`).
- **A field-name sweep standing in for an injection test.** Sweeping candidate parameter names with benign values establishes only that the names are accepted; a wrong key and a key the app never reads return byte-identical output, so the sweep is unfalsifiable and is not a test of the schema (`web-first-pass.md:22-26`; `web-instance-crashes.md:198-203`). For an IDOR the equivalent trap is enumerating object references without naming the oracle that separates "not the intended object" from "the input is ignored".
- **The unpreserved campaign.** The empty `x/` directory is itself a wrong turn's residue: because per-request evidence was not captured on disk while probing, the exact SSRF parameter, the IDOR object reference and the internal route cannot be recovered now from anything the run left behind (`web-instance-crashes.md:219-235`).

## Result

The submitted proof was the exact text recovered from the assigned instance; because the capture directory is empty and no answer file survived, that accepted proof value is not recorded in the run notes. What the arena cached is the challenge flag, returned on acceptance:

```
29874ef38752623ecb1fc90a117f8c58
```

The arena recorded that flag for the challenge after the proof was accepted (`ctf_cache.json`, day 29, `web-exploitation-day-27-internal-affairs`, mode `single_solve`, solved `2026-10-29T13:15:57Z`).

## Takeaways

- Read the prompt's verbs literally. "Public fetch" plus "internal door" is SSRF; "borrow somebody else's records" is IDOR. The chain across "two service boundaries" is the challenge, not a hint pointing at one of them.
- For an internal-boundary web single, the errors name the exploit spec: on the day's comparable web shape, `absolute_url_required` and `field_action_forbidden` were the spec, and only the internal-port sweep cost more than one guess (`day-lessons.md:479-482`).
- A web challenge has no artifact: `start.json` is the entire specification, and a blank `routes: []` is sibling-normal rather than a clue (`web-instance-crashes.md:261-266`).
- Capture each probe on disk as it runs. The honest boundary of this writeup is exactly that omission — the method is recoverable from the prompt, the bytes are not.
- Before sweeping parameter names, name the oracle that would differ between a miss and an ignored input, or the sweep yields no evidence (`web-instance-crashes.md:198-203`).

## Sources used

- `s4/day29/web-exploitation-day-27-internal-affairs__single_solve/start.json`: prompt, question `proof-1`, `answer_format` (`exact_text`, `trim`), `targets[]`, and the embedded GM `guidance` (web-lane shape, 30-minute idle timeout).
- `.../q.json`: the single question and its `exact_text` / `trim` format.
- `s4/ctf_cache.json`, day 29 entry `web-exploitation-day-27-internal-affairs`: cached flag, mode `single_solve`, solve timestamp `2026-10-29T13:15:57Z`.
- `security/huntress-ctf-game-master/references/web-first-pass.md`: lines 5-16 (the four-line hypothesis discipline), lines 22-26 (benign field-name sweeps versus real tests), lines 30-40 (reading a negative).
- `security/huntress-ctf-game-master/references/web-instance-crashes.md`: lines 56-85 (enumerate the served page's own surface before building a theory), lines 110-117 (don't launder a guess as a hypothesis), lines 198-203 (a key-name sweep is unfalsifiable), lines 219-235 (capture on disk while you probe), lines 261-266 (web ships no artifact; a blank `routes: []` is not a clue), lines 346-348 (the two documented dead-end fields).
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 111-119 (web targets are on a timer; recon and submission in one window), lines 479-482 (internal-only SSRF singles: the errors name the spec), lines 543-565 (the web single, time-trial and mastery ladder), lines 604-629 (day-26 web post-mortem: load the governing reference, take identifiers from records).
