---
title: "Integrity Signals"
date: 2026-10-25 19:38:40 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, mobile-android, single-solve]
description: "A metadata-only Android APK whose graded answer was a version-1 puzzle asset decoded with a single hex transform, while the challenge's sibling modes shipped a dex-computed analysis codec instead."
image: /assets/img/covers/integrity-signals.jpg
---

## The challenge

Integrity Signals was day 25 of Huntress CTF 2026 in the mobile-android lane, run in single-solve mode (`mobile-android-day-25-integrity-signals`). The Game Master assigned case reference `MOB-25-EBF6E537E5` in package `com.huntress.mobile.d25.vebf6e537e531`, with the prompt "Forge or replay a bounded challenge-owned integrity statement and explain the missing binding." The required submission format was strict: `ANS-` followed by exactly sixteen uppercase hexadecimal characters, no spaces or explanatory text, normalized exact, and submitted under a single answer id `answer` (`q.json`). The attempt started at 2026-10-25T19:33:38Z and the flag was recorded at 2026-10-25T19:38:40Z.

## What the Game Master handed over

A single artifact, `integrity_signals.apk`, sha256 `799f97a4917a2232edeec0985720501412cf3cefe2f56143d427f0421562ea1d` (`start.json`). Unpacked — never installed or executed; static read only — it held an `AndroidManifest.xml` (package `com.huntress.mobile.d25.vebf6e537e531`, an `INTERNET` permission, `MainActivity` as the launcher activity, and a `huntress.mechanic` meta-data value of "challenge-owned integrity statement"), a `classes.dex` of only 2608 bytes, an 111-byte `assets/huntress_puzzle.json`, and a `META-INF/` signature block (`MANIFEST.MF`, `FIXTURE-.SF`, `FIXTURE-.RSA`).

The shipped asset is a version-1 mobile puzzle descriptor:

```
{"schema":"huntress.mobile.puzzle.v1","day":25,"codec":"hex","data":"414e532d31333333454141423632443233444142"}
```

Decompiling `classes.dex` confirmed it was **metadata-only**. Its strings carried `CODEC`, `CONTROL` and a `DAY` constant (the `describe()` string is `;DAY-25:integrity_signal:challenge-owned integrity statement`), the class `IntegritySignals` with `encode`/`describe`/`integrity_signal` members, and a `ChallengeActivity` that renders the prompt into a WebView and posts a `proof` — with a hard-coded `client_secret` and a separate `case_id` query parameter — to a loopback evidence endpoint. A guard string reads "Missing challenge answer or case_id". No decode arithmetic shipped anywhere in the dex; the `hex` codec's transform existed only in the `data` field (`mobile-analysis-codec.md:189-195`).

For comparison, the same challenge's sibling time-trial artifact (`integrity_signals_time_trial.apk`, case `MOB-25-0CD8CA0759`, package `com.huntress.mobile.d25.v0cd8ca0759e5`) shipped a different descriptor entirely — `{"schema":"huntress.mobile.puzzle.v2","day":25,"codec":"analysis","build":"e6dc47980de6"}` with no `data` and a 5660-byte `classes.dex` that actually computes the answer (its value was `ANS-225739E2E85C60D2`, in `mob_tt_ans.json`).

## How it was solved

Because the artifact was static, the graded value was the decoded asset, not a value computed by the app. The whole path was: unpack, read the asset, apply the codec, submit.

First, unpack and read:

```
python3 -m zipfile -e integrity_signals.apk x/
cat x/assets/huntress_puzzle.json
jadx -d x-jad x/classes.dex        # only CODEC/CONTROL/DAY/describe() + WebView plumbing
```

The `hex` codec is a single static transform — `bytes.fromhex(data)` — in the version-1 codec table (`mobile-analysis-codec.md:201`). The `data` field decodes to exactly a twenty-character `ANS-` string:

```python
data = "414e532d31333333454141423632443233444142"
ans = bytes.fromhex(data)          # b'ANS-1333EAAB62D23DAB'
```

The result was `ANS-1333EAAB62D23DAB`, submitted under the exact `answer` id from the start response.

The decode is invertible and self-checking: hex-encoding `ans` reproduces `data` byte-for-byte, and the twenty decoded characters match the `ANS-` plus sixteen-uppercase-hex format the question demands (`q.json`) exactly. The prompt frames the challenge around an "integrity statement" and a "missing binding"; the artifact shows the statement (`proof`) is transmitted alongside `case_id` as a distinct parameter rather than bound to it (`x/classes.dex`), but the run notes record only the decode — no further binding analysis is recorded in the run notes.

## Dead ends and wrong turns

For the single-solve attempt itself, the run notes record no failed route: the answer fell out of a one-line static decode on the first pass and the first submission was accepted. The notes do, however, record several adjacent wrong turns on the same challenge family, each of which would have cost real time if carried over.

- **The single-solve codec does not carry into the sibling modes.** The time trial and the mastery ship a version-2 `analysis` descriptor computed inside `classes.dex` (`codec: analysis`, no `data`), while the single-solve ships a version-1 `hex` descriptor. Assuming the single-solve followed the analysis family — and hunting for dex arithmetic that is not there — is the documented trap: a lane's single-solve codec never carries over, so the shipped asset has to be re-read (`mobile-analysis-codec.md:215`).
- **A one-digit transcription typo (mastery).** On the sibling mastery, the first hand-port run disagreed with the JVM on set 1 only: a one-digit typo in the transcription of a mixer constant (`2187749217938547703` versus the value ending `…707`). The independent JVM and bytecode-JIT readings flagged the disagreement, the constant was fixed, and all nine sets then agreed (`mob_mast_verify.json`, `checks.pitfall`). The wrong reading was abandoned because two independent readings disagreed with it, not because one "looked suspicious".
- **Two interpreters that could not cover every set (mastery).** The bytecode JIT could not execute the set-2 `int[]` virtual machine or the set-7 `Class.forName` reflective dispatch, so those two sets fell back to the JVM-and-port pair as the only agreeing readings (`mob_mast_verify.json`, `readings.C` and `per_set.set2`/`set7`). The JIT was kept for the sets it could run and skipped where it could not, rather than being credited with agreement it never gave.
- **A gate/grader conflict (day 25).** Diagnostic bundles that carry extra keys (`case_id`, `package`, `artifact`, `readings`, `checks`) alongside the answer are rejected wholesale as a stray id; the bundle has to be filtered to the ids `q.json` actually asks (`day-lessons.md:509-511`). The local evidence files for this family carry exactly those extra keys, so they are evidence, never submission payloads.

## Result

The submitted backend answer code was `ANS-1333EAAB62D23DAB` (`mob_ans.json`), recorded against the exact `answer` id from the start response. The Game Master accepted it and returned the challenge flag:

```
8e00b7037a9cb4f433752b1c2c3feb14
```

That flag is what the arena cached for the challenge (`ctf_cache.json`, day 25, `mobile-android-day-25-integrity-signals`, solved 2026-10-25T19:38:40Z), roughly five minutes after the attempt started at 2026-10-25T19:33:38Z.

## Takeaways

- A version-1 mobile-puzzle asset ships the payload and the codec label but never the decode logic. Read the asset, apply the named static transform (`hex` here), and prove it by re-encoding the answer back to `data`.
- Read the shipped asset before assuming a codec. The same challenge's single-solve, time-trial and mastery modes can ship different schemas — day 25's single was a version-1 `hex` static decode, while its time trial and mastery were version-2 `analysis` computed in the dex (`mobile-analysis-codec.md:189-195, 215`).
- Keep the delivered app static. The graded value came from reading bytes — the unpacked dex, asset and manifest — with no install, no execution and no dynamic instrumentation.
- Keep two independent readings and let their disagreement localise a slip. On the sibling mastery, a JVM-plus-JIT diff turned a one-digit transcription typo into a one-line fix (`mob_mast_verify.json`; `day-lessons.md:475-478`).
- Submit only the ids the question asks; an evidence bundle that carries the extra `case_id`/`package`/`readings`/`checks` keys is rejected as stray ids (`day-lessons.md:509-511`).

## Sources used

- `s4/day25/mobile-android-day-25-integrity-signals__single_solve/start.json` — case `MOB-25-EBF6E537E5`, package, artifact name and sha256, answer id, `started_at`.
- `s4/day25/mobile-android-day-25-integrity-signals__single_solve/q.json` — the single graded id `answer`, the `ANS-`+16-hex pattern, exact normalization.
- `s4/day25/mobile-android-day-25-integrity-signals__single_solve/x/assets/huntress_puzzle.json` — the version-1 `hex` descriptor and its `data` field.
- `s4/day25/mobile-android-day-25-integrity-signals__single_solve/x/classes.dex`, `x/AndroidManifest.xml`, `x/META-INF/` — metadata-only dex, manifest package/permission/meta-data, and signature block.
- `s4/day25/roid-day-25-integrity-signals_time_trial__time_trial/x/assets/huntress_puzzle.json` and `q.json` — the sibling time-trial v2 `analysis` descriptor.
- `s4/day25/mob_ans.json` — the accepted single-solve value.
- `s4/day25/mob_tt_ans.json`, `s4/day25/mob_tt_fix.json` — time-trial value `ANS-225739E2E85C60D2` and its three agreeing readings.
- `s4/day25/mob_mast_ans.json`, `s4/day25/mob_mast_verify.json` — mastery values; `readings`, `per_set.set9`, `checks.pitfall`.
- `security/huntress-ctf-game-master/references/mobile-analysis-codec.md`: lines 189-195 (version-1 codecs; the dex ships only metadata and the graded value is the decoded asset), line 201 (the `hex` row, verified against day25 single), line 215 (a lane's single-solve codec never carries over), line 131 (day-25 TT anchor).
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 475-478 (mobile mastery — verify with a JVM run and an independent interpreter), line 486 (the day-25 block), lines 509-511 (the stray-id rejection of diagnostic bundles).
