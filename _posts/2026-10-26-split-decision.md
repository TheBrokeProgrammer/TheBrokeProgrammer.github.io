---
title: "Split Decision"
date: 2026-10-26 13:02:47 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, mobile-android, single-solve]
description: "An Android split-delivery puzzle whose backend answer lived in a base asset placeholder that a second configuration split fills in, recovered as a static permutation decode rather than by running the app."
image: /assets/img/covers/split-decision.jpg
---

## The challenge

Split Decision was day 26 of Huntress CTF 2026 in the mobile-android lane, run in single-solve mode (`mobile-android-day-26-split-decision`). The Game Master assigned case reference `MOB-26-BE982536CB` in package `com.huntress.mobile.d26.vbe982536cbed`, with the prompt "Reassemble evidence distributed across base and configuration splits." The required submission format was strict: `ANS-` followed by exactly sixteen uppercase hexadecimal characters, no spaces or explanatory text (`q.json`). The attempt started at 2026-10-26T13:00:28Z and the flag was recorded at 2026-10-26T13:02:47Z, so the whole solve ran in a little over two minutes.

## What the Game Master handed over

A single artifact, `split_decision.apks`, sha256 `98b2c4c91ede6808501aede0045d98f34bed1a1809938061d20a5a2f1dee1449`. Unpacked, it separated into a base APK and a feature APK — the `.apks` extension had already signalled a split delivery, and the challenge prompt confirmed it.

The base APK held an `AndroidManifest.xml`, a `classes.dex` of 2588 bytes, `assets/huntress_puzzle.json` (119 bytes), and a `META-INF/` fixture signature block (`MANIFEST.MF`, `FIXTURE-.SF`, `FIXTURE-.RSA`). The feature APK held its own `AndroidManifest.xml`, `assets/huntress_feature.json` (86 bytes) and the same fixture signature block, but no `classes.dex` at all.

The base's shipped asset is a version-1 mobile puzzle descriptor:

```
{"schema":"huntress.mobile.puzzle.v1","day":26,"codec":"split","data":"",
 "parts":["","ANS-7","E37D13"],"order":[2,0,1]}
```

The feature split carries the missing configuration half:

```
{"codec":"split","day":26,"feature":"arena_feature","part":"4754DEA01","part_index":0}
```

Decompiling the base `classes.dex` confirmed it was **metadata-only**. A `SplitDecision` class carried `CODEC`, `CONTROL`, `DAY` and a `describe()` string (`DAY-26:split_apk:base and feature split correlation`), and a WebView-based `ChallengeActivity`/`MainActivity` pair rendered the prompt and posted the answer back to a local evidence endpoint. No decode arithmetic shipped anywhere in the dex, so the graded value had to come from the two `assets/` descriptors, not from executing the app.

## How it was solved

Two observations turned this into a pure static decode.

The first is that the base asset's answer slot is a **placeholder**. In `parts`, index 0 holds the empty string, and the feature split supplies exactly the fragment that belongs there: `part: "4754DEA01"` at `part_index: 0`. Substituting it fills the hole and completes the fragment set to `["4754DEA01", "ANS-7", "E37D13"]` — the placeholder index and the `part_index` agreeing is itself the cross-check that the merge is right (`mobile-analysis-codec.md:347-349`).

The second is that `order` is the **destination position** of each element, not a source-index list. `order[k]` says where element `k` goes in the output, so the correct assembly is `out[order[k]] = parts[k]` (`mobile-analysis-codec.md:300-311`):

```python
parts = ["", "ANS-7", "E37D13"]
parts[0] = "4754DEA01"          # feature part at part_index 0
order = [2, 0, 1]
out = [''] * len(order)
for k, pos in enumerate(order):
    out[pos] = parts[k]
# -> ANS-7E37D134754DEA01
```

The assembled string starts with `ANS-`, is 20 characters long (`ANS-` plus sixteen hex digits) and matches `^ANS-[0-9A-F]{16}$` — the shape the codec reference calls the sanity signal for a correct split read (`mobile-analysis-codec.md:324-325`). Submitted against the exact `answer` id from the start response, it was accepted.

## Dead ends and wrong turns

**Single-solve mode** held most of the risk, because the reveal was a one-shot static read.

- **The naive permutation.** The obvious reading of `order` — `"".join(parts[i] for i in order)` — produces `E37D134754DEA01ANS-7`, a scrambled, non-conforming string. The naive join and the correct destination-position rule can *both* yield format-valid strings, so a format regex alone does not disambiguate a `split`; the rule has to be the documented destination-position one (`mobile-analysis-codec.md:318-323`).
- **Reading the base APK alone.** The answer slot in `parts` is the empty placeholder, so without pulling the feature split's `part` and substituting it at `part_index`, the fragment set is incomplete and no valid answer can be assembled.
- **Expecting the dex to decode.** The base `classes.dex` is metadata-only, so "run the app" is not a route to the graded value; the answer is the static decode of the two assets.

**Time-trial mode** on the same challenge was a different artifact with a different codec, and the obvious carry-over fails.

- **Re-using the single-solve static `split` decode.** The day-26 time trial ships a version-2 `analysis` descriptor computed in its own dex across the split boundary, not a v1 `split` asset, so the single-solve rule does not apply to it (`mobile-analysis-codec.md:106-131`).
- **Letting `throws` on a method header defeat the bytecode interpreter.** The interpreter's header regex ended at `);`, so a line like `code(android.content.Context) throws java.io.IOException;` was never recognised as a method; the bytecode reading needed a variant with the checked-exception plumbing stripped (`mobile-analysis-codec.md:122-127`).
- **A naive constant search.** The dex stores the release-path long constants *negated* — a positive literal written after a binary `-` appears only as its negated little-endian image — so searching for the literal's positive image finds nothing (`mobile-analysis-codec.md:128-129`).

**Mastery mode** added scale, and the flat assumption that every delivery is a split fails.

- **Assuming all ten deliveries are splits.** Nine of the ten are plain single APKs; only `art_10` is a zip of splits carrying `base.apk` + `feature.apk` (`mobile-analysis-codec.md:133-136`). The deliveries are deliberately not uniform.
- **`javac` `unreported exception`.** `jadx` drops the checked exceptions on the split path, so a straight compile fails and `throws` clauses must be re-added by looping on the compiler's error output (`mobile-analysis-codec.md:153-156`).
- **set7's reflective dispatch.** The interpreter cannot execute `invokedynamic` or `tableswitch`, so a one-to-one direct-call variant had to be built and proven equivalent on the JVM before it could be trusted (`mobile-analysis-codec.md:162-165`).

## Result

The submitted backend answer code was `ANS-7E37D134754DEA01`, recorded against the exact `answer` id from the start response. The Game Master accepted it and returned the challenge flag:

```
382f8b9454815013143ab2156262fa81
```

That flag is what the arena cached for the challenge (`ctf_cache.json`, day 26, `mobile-android-day-26-split-decision`, solved 2026-10-26T13:02:47Z).

## Takeaways

- A `.apks` delivery is a bundle of splits, and for the `split` codec the graded value only exists once both halves are merged: the base asset ships a placeholder at the feature's `part_index`, and the feature split ships the fragment. Substitute first, then permute.
- `order` in the `split`/`indexed` codec is a destination-position map, not a source list. Use `out[order[k]] = parts[k]`; the naive `parts[i] for i in order` also yields a format-valid but wrong string, so validate the *rule* against the documented semantics rather than against a regex.
- Read the shipped asset before assuming a codec. A lane's single-solve codec does not predict its time-trial or mastery codec: day 26's single was a v1 `split` static decode, while its time trial was a v2 `analysis` descriptor computed in the dex (`mobile-analysis-codec.md:106,205`).
- A metadata-only dex means static decode, not app execution. When no decode logic ships, recover the value from the `assets/` descriptors alone.

## Sources used

- `security/huntress-ctf-game-master/references/mobile-analysis-codec.md`: line 205 (`split` codec table row), lines 300-325 (`split`/`indexed` permutation rule; lines 313-316 the proven day-24/day-17 examples, lines 318-321 the naive-join mis-solve, lines 324-325 the `ANS-`-prefix sanity signal), lines 341-349 (`.apks` base+feature delivery and the `part`/`part_index` substitution rule), lines 106-131 (day-26 `split_decision` time-trial shape and its JVM/jit traps), lines 133-176 (day-26 `split_decision` mastery: non-uniform deliveries at 135-136, per-set shapes at 147-150, the cost-time traps at 152-172).
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 543-602 (Day 26 lane lessons) and lines 604-629 (Day 26 post-mortem), which recorded the day's web and binary lanes and process losses and carried no `split_decision` mobile decode detail.
- Local run artifacts (read-only): `s4/day26/mobile-android-day-26-split-decision__single_solve/` (`start.json`, `q.json`, `x/base.apk`, `x/feature.apk`), `s4/day26/mob_ans.json`, `s4/day26/mob_mast_ans.json`, `s4/day26/mob_mast_verify.json`, `s4/day26/mob_tt_ans.json`, `s4/ctf_cache.json`.
