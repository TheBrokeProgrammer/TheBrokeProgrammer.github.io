---
title: "Mobile Arena Gauntlet"
date: 2026-10-31 13:07:22 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, mobile-android, single-solve]
description: "A version-2 analysis-codec Android APK from the mobile lane's closing day, whose backend answer had to be computed by running the app's own decompiled release path on the JVM and re-derived independently in Python."
image: /assets/img/covers/mobile-arena-gauntlet.jpg
---

## The challenge

Mobile Arena Gauntlet closed Huntress CTF 2026 on day 31 in the mobile-android lane, run in single-solve mode (`mobile-android-day-31-mobile-arena-gauntlet`). The Game Master assigned case reference `MOB-31-3480CA08CF` in package `com.huntress.mobile.d31.v3480ca08cf24` and framed it as the lane's closing gauntlet: "Complete a mass-generated multi-app campaign that composes every released mobile primitive under one aggregate clock" (`start.json`). The submission format was the lane's usual strict one — `ANS-` followed by exactly sixteen uppercase hexadecimal characters, normalisation `exact` (`q.json`). The attempt opened at 2026-10-31T13:00:20.832Z and the challenge's flag is recorded as solved at 2026-10-31T13:07:22Z.

## What the Game Master handed over

One artifact, `mobile_arena_gauntlet.apk`, sha256 `643baeda5aecef2e4cb1b76a32e047865ad6442f72bee0294e8340b808c68c0b` (the bytes are recorded by hash in the run notes; the unpacked contents were kept, the raw APK was not). Unpacked it held an `AndroidManifest.xml` (3512 bytes), a `classes.dex` of 6460 bytes, `assets/huntress_puzzle.json` (89 bytes), and a `META-INF/` signature block (`MANIFEST.MF`, `FIXTURE-.SF`, `FIXTURE-.RSA`).

The shipped asset is a version-2 analysis descriptor:

```
{"schema":"huntress.mobile.puzzle.v2","day":31,"codec":"analysis","build":"cb29756b5715"}
```

There is no `data` and no `key`: `codec: analysis` means the value is computed by the app's own release logic, is per-artifact, and is never carried in the asset (`mobile-analysis-codec.md:1-6`). The classes in the dex — `MobileArenaGauntlet` (a `CODEC`/`CONTROL`/`DAY` metadata class), `ChallengeActivity`, `MainActivity`, `Release`, `Core`, `Guard`, `Mix`, `Probe`, and `Util` — match the analysis-codec family shape (`mobile-analysis-codec.md:39-47`). The dex also carried the usual WebView evidence plumbing: a local evidence-URL template and a query-string template with `client_secret=` and `proof=` parameters (fixture decoys, described here rather than reproduced).

## How it was solved

Because the graded answer is `Release.code(ctx)` — the ANS- string, never the proof and never `token()` (`mobile-analysis-codec.md:8-13`) — the work was to decompile and run the real release path rather than hand-transcribe it. The pipeline was the standard one: unzip the APK, `jadx` the dex, drop the `*Activity`/`*Provider`/`R.java` sources, add a stub `android/content/Context.java`, and add a harness that prints `Release.proof(null)`, `Release.token()` and `Release.code(null)`; then `javac` and run on the JVM so the JVM supplies the exact 64-bit wrap and shift semantics (`mobile-analysis-codec.md:15-38`).

The release path that the decompilation exposed composed the lane's primitives into one chain:

```
token = Core.mixFinal40(Guard.peelArena94(Core.sessionGauntlet4b(
            Guard.scanTrial4d(Guard.mixGauntletdc(seed = 560087273163026930L)))))
code  = Core.finFinalcc(Mix.f1(token)) ^ -3866855079926953883L
```

The answer is emitted as the sixteen nibbles of `code` from bit 60 down to bit 0, uppercased and prefixed `ANS-` — the family's standard output shape (`mobile-analysis-codec.md:46-47`).

The "aggregate clock" of the brief was the fold `gauntlet() = (((a ^ b) + c) ^ d) % 31`: a plain int in 0..30 that folds four probe results into the chain, exactly the day-specific signal method the family folds into `Util.scan*`/`Core.scan*`/`Guard.scan*` (`mobile-analysis-codec.md:43-45`). The four probe terms were the bounded 12-bit loops — `Probe.s2(1333,302,237,353)=1066`, `Probe.s2(3023,566,3659,3577)=1926`, `Probe.s1(99,3361,1586,2379)=1992`, and `Probe.s3(2125,349,555,1711)=1665` (probe variants per `mobile-analysis-codec.md:49-55`).

Two independent readings were run and agreed on the same value. Reading A compiled the jadx sources and executed them on the JVM; reading B was a hand-written Python port using validated 64-bit helpers (every long masked `& ((1<<64)-1)`, `>>>` logical, rotates `(x<<n)|(x>>(64-n))`, per `mobile-analysis-codec.md:33-35`). Both produced `ANS-271111025BA7746E`, with proof value `bf5569211a1adbcf`.

Two cheap checks stood behind the result. The port was validated against a known-good anchor: it reproduced the day-30 time-trial APK's Game-Master-accepted value `ANS-F1945C6835299137` (`mobile-analysis-codec.md:213, 234, 406`). And a dex-literal audit confirmed all 49 `long` literals of the chain existed in `classes.dex` as their eight-byte little-endian images — with seven `subtract` operands stored negated (the `X - C` equivalence mod 2^64), the trap that makes a naive byte search report a constant "absent" (`mobile-analysis-codec.md:98-101, 128-129, 275-277`). No `1 << k` int-versus-long shift construct existed in the sources, so the day-30 set-13 int-shift failure mode was ruled out rather than hit (`mobile-analysis-codec.md:374-380`).

## Dead ends and wrong turns

- **The submit could not confirm the value.** `op=submit` returned `already_solved`: a teammate agent had banked the challenge about seven minutes earlier (13:07:22.775Z, versus this derivation's submit at 13:14:33Z). With single-solve, time-trial and mastery all already solved, every submit returns `already_solved`, so no live oracle was obtainable to test the token against (findings, `gm.note`).
- **No accepted-value record was persisted.** Nothing on disk or in the Game Master stored an accepted answer string for the single-solve case; the only record of `ANS-271111025BA7746E` is this derivation. Equality with the teammate's banked value is therefore inferred from the verified pipeline (two agreeing readings plus the day-30 anchor), not from an accepted submission (findings, `unresolved`).
- **The suspected int-shift trap was a false lead.** The day-30 set-13 `1 << ((i & 7) * 8)` int-versus-long masking bug (`mobile-analysis-codec.md:374-380`) was checked for first; no such construct existed here, so audit time was spent ruling it out.
- **The negated-constant trap could have produced a phantom absence.** Seven `subtract` operands live in the dex only as negated images; a literal audit that searched for the positive values would have flagged them "missing" and sent the analysis after a non-existent source/dex disagreement (`mobile-analysis-codec.md:128-129, 275-277`).
- **The brief advertised more than the instance contained.** "Mass-generated multi-app campaign … every released mobile primitive" promised a multi-app composition; the graded single-solve value was one release-path computation over one APK, not a campaign.

## Result

`op=status` for the challenge returned `result=CORRECT`, `accepted_ids=["answer"]`, and the flag:

```
512cf68c1cbf3d9e379787925cdd90a5
```

That flag is what the arena cached for `mobile-android-day-31-mobile-arena-gauntlet`, solved 2026-10-31T13:07:22Z (`ctf_cache.json`).

## Takeaways

- A version-2 `analysis` asset ships no payload: read the release path and run it, don't go searching for a codec rule (`mobile-analysis-codec.md:1-6, 15-38`).
- Keep two independent readings — a JVM run of the decompilation and a hand port — so a transcription slip shows up as a disagreement rather than a plausible-looking wrong answer (`day-lessons.md:475-478`).
- Validate the toolchain on a known-good anchor before trusting a new value; reproducing the day-30 time-trial answer locally is what made the day-31 result credible without a live oracle.
- Audit long literals against the dex and check the negated image after a binary `-`, and check for `1 << k` int-shift constructs explicitly rather than assuming the family bug applies.

## Sources used

- `security/huntress-ctf-game-master/references/mobile-analysis-codec.md`: lines 1-13 (`codec: analysis` means the answer is `Release.code(ctx)`), lines 15-38 (decompile-and-run procedure), lines 39-47 (expected structure), lines 49-55 (probe variants), lines 98-101 and 128-129 (dex negated-constant trap), lines 213, 234 and 406 (day-30 time-trial anchor `ANS-F1945C6835299137`), lines 275-277 (dex-literal audit), lines 374-380 (JLS int-shift masking). The file has no day-31 gauntlet row.
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 475-478 (verify mobile masteries with a JVM run plus an independent interpreter; dex longs stored negated), lines 811-848 (Day 31 warmups mastery — unrelated to this lane), lines 849-894 (Day 31 retry-farming an already-solved mode yields no new flag). No Day-31 mobile-arena-gauntlet section is recorded.
- Local run artifacts (read-only): `s4/day31/ile-android-day-31-mobile-arena-gauntlet__single_solve/` (`start.json`, `q.json`, `x/classes.dex`, `x/assets/huntress_puzzle.json`, `x/AndroidManifest.xml`, `x/META-INF/`), `s4/day31/mobile_d31_findings.json` (the recorded findings — code path, readings, audits and Game Master responses), `s4/ctf_cache.json`.
