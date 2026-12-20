---
title: "Protocol Reconstruction"
date: 2026-10-28 13:02:34 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, mobile-android, single-solve]
description: "A mobile-android task that required reconstructing an app-to-backend request, preserving nonce and ordering semantics, to yield an ANS- answer code from a static APK, of which the run notes kept the flag but not the decompilation."
image: /assets/img/covers/protocol-reconstruction.jpg
---

## The challenge

Protocol Reconstruction was day 28 of Huntress CTF 2026 in the mobile-android lane, run in single-solve mode (`mobile-android-day-28-protocol-reconstruction`, `ctf_cache.json`). The Game Master assigned case reference `MOB-28-3EBDABD670` in package `com.huntress.mobile.d28.v3ebdabd670ad`, with the prompt "Reconstruct the app-to-backend protocol and preserve nonce and ordering semantics" (`q.json`). The submission contract was the lane's usual one: an answer of the shape `ANS-` followed by exactly sixteen uppercase hexadecimal characters, no spaces or explanatory text, normalized `exact` (`q.json:6-10`). The single-solve attempt was recorded as CORRECT, and the challenge flag was captured into the cache at 2026-10-28T13:02:34Z (`start.json`; `ctf_cache.json`).

## What the Game Master handed over

One static artifact, `protocol_reconstruction.apk`, and a single-question `q.json` whose only id is `answer` — "For case MOB-28-3EBDABD670 … Submit only the exact backend answer code returned for this case" (`q.json:1-11`). The start response carried the same question object, the answer-format block, and the lane's generic play-loop guidance; there was one question and one answer id (`start.json`).

A sibling time-trial attempt on the same challenge opened seconds later, at 2026-10-28T13:02:44Z, for a *different* case: `MOB-28-839BF49C69`, package `com.huntress.mobile.d28.v839bf49c6913`, artifact `protocol_reconstruction_time_trial.apk`, sha256 `2ea21adcdc4a615bccf0164ebeaf76ccc74b082822fb443d59954f6db4c512f6`, with the deadline still unset at start (`protocol-reconstruction_tt/start.json`, `q.json`).

The run notes retained very little of the bytes. The single-solve extraction directory `x/` is empty, so neither `classes.dex` nor any shipped `assets/` payload survived to be re-decompiled (`e-android-day-28-protocol-reconstruction__single_solve/x/`). The time-trial working directory holds only its `start.json`, `q.json`, and a zero-byte `art.bin.lock` placeholder — the downloaded APK itself was not kept (`protocol-reconstruction_tt/`). The only mobile answer file preserved that day is `mob_tt_ans.json`, which holds a single value, `{"answer": "ANS-195095C38146A010"}`.

## How it was solved

For the `codec: analysis` family of this lane — APKs whose answer is a *computed* code rather than a decoded asset — the method is recorded plainly. Unzip the APK, decompile `classes.dex` by absolute path with jadx, drop the `*Activity`/`*Provider`/`R` classes, add a stub `android/content/Context`, and run the decompiled `Release` on the JVM instead of hand-porting the arithmetic into a script (`mobile-analysis-codec.md:15-38`). The value that is graded is `Release.code(ctx)` — the `ANS-` string — never the `proof`, and never `token()` (`mobile-analysis-codec.md:10-13`). The shape to expect is a `token()` built from three chained mixers over a per-artifact seed literal, folded through rotate/xor/multiply chains, then `fin = <Day>.fin*(Mix.f1(token())) ^ <const>`, with nibbles emitted from bit 60 down to 0 in steps of four, uppercased and prefixed `ANS-` (`mobile-analysis-codec.md:39-47`).

Framed as protocol reconstruction, the release path is what rebuilds the app's request to the backend: an ordered field sequence plus a nonce, serialized into the material the code is derived from. The prompt's "preserve nonce and ordering semantics" is the tell that the transform is order-sensitive — a reordered field, or a nonce that is re-used instead of advanced per call, changes the output — and the exactly-normalized `ANS-` pattern is the oracle the reconstructed value is checked against. That matches the lane's habit of treating the known `ANS-` prefix as a filter on an otherwise open search (`mobile-analysis-codec.md:287-298`).

What the notes do **not** contain is the day-28-specific detail: the class names, seed literals, nonce schedule and constants for this instance were not preserved, because the artifact bytes are gone. The mobile reference's version-1 codec table — `plain`, `base64`, `hex`, `reverse`, `caesar`, `xor`, `split`, `indexed`, `dynamic`, `native`, `table`, `layered` — carries no `protocol` row at all (`mobile-analysis-codec.md:197-211`), and the day-lessons file's Day-28 entries cover the binary lane and the script/metadata/web draws but contain no mobile-android section (`day-lessons.md:681-742`). So the *graded code* for this instance cannot be re-derived from what was kept; only the method above and the accepted outcome are on the record.

## Dead ends and wrong turns

- **Assuming the artifact bytes were available.** The single-solve `x/` tree is empty and the time-trial working directory has only a zero-byte `art.bin.lock`, so the obvious first move — unzip, then `jadx` the dex by absolute path (`mobile-analysis-codec.md:15-38`) — cannot be replayed from the run notes. Any attempt to "re-decompile" from these directories reads nothing.
- **Mis-attributing the one retained answer.** `mob_tt_ans.json` is a *time-trial* answer file — the reference records day-30's time-trial value in the identically named file (`mobile-analysis-codec.md:237`). Reading `ANS-195095C38146A010` as the single-solve code would attribute a time-trial answer to a case (`MOB-28-3EBDABD670`) it does not belong to; the single-solve and time-trial draws carry different case ids, packages and seeds, so the codes differ.
- **Reaching for a version-1 codec row.** After a limp artifact the temptation is to assume a static-asset decode like `layered` or `table` (`mobile-analysis-codec.md:211, 327-339`). The v1 codec table has no `protocol` entry (`mobile-analysis-codec.md:197-211`), and in this lane the graded `ANS-` code is normally computed in the dex via `Release.code`, not decoded from a `data` field — so that assumption is unsupported here.
- **Carrying a codec across modes or days.** A lane's single-solve codec never predicts its time-trial or mastery codec (`mobile-analysis-codec.md:213-218, 239-245, 357-360`). Treating the day-28 single-solve as the same mechanic as its time-trial sibling, or as another day's, is exactly the trap those notes warn against.

## Result

The single-solve challenge was accepted, and the arena cache holds the flag for `mobile-android-day-28-protocol-reconstruction`:

```
8419225b3e97013618a501f8b297a43b
```

Solve time: 2026-10-28T13:02:34Z (`ctf_cache.json`).

The **accepted answer code for the single-solve is not recorded in the run notes.** No answer file for the single-solve draw survived, and the artifact bytes it was derived from are gone (`x/` empty). The only mobile answer value kept that day is the *time-trial* sibling's, `ANS-195095C38146A010` (`mob_tt_ans.json`), which belongs to case `MOB-28-839BF49C69` and its own flag `21a821c8637817108352c4d1e48205eb` (`ctf_cache.json`) — it is not this challenge's code. So: the flag and the solve time are on the record; the intermediate answer code and the decompilation behind it are not recorded in the run notes.

## Takeaways

- Keep the artifact bytes. A CTF writeup for a static-decode mobile challenge is only as good as the extraction tree it can point at; an empty `x/` erases the decompilation, the constants, and any chance to re-derive the value (`mobile-analysis-codec.md:15-38`, `:39-47`).
- Name answer files by lane *and* mode. A `mob_tt_ans.json` is a time-trial file (`mobile-analysis-codec.md:237`); reading it as the single-solve value is a silent mis-attribution that survives unless the naming spells out the mode.
- In this lane, read whether the code is computed or decoded before assuming a codec. A version-1 codec table with no `protocol` row (`mobile-analysis-codec.md:197-211`) is a signal that the value is a `Release.code` computation, not an asset decode.
- The `ANS-` + 16-hex, exact-normalized format is the strongest static oracle available: any reconstructed protocol value can be filtered against that known shape before it is trusted (`mobile-analysis-codec.md:287-298`).

## Sources used

- `s4/day28/e-android-day-28-protocol-reconstruction__single_solve/start.json` (result, question, prompt, case, package, artifact, format), `.../q.json` (question object, answer format), `.../x/` (empty extraction tree).
- `s4/day28/protocol-reconstruction_tt/start.json` (time-trial case, package, artifact, sha256, start time, deadline), `.../q.json` (question object), `.../art.bin.lock` (zero-byte placeholder).
- `s4/day28/mob_tt_ans.json` (the only mobile answer value retained; time-trial code `ANS-195095C38146A010`).
- `s4/ctf_cache.json` (day 28, `mobile-android-day-28-protocol-reconstruction` single-solve flag and solve time; time-trial sibling flag).
- `security/huntress-ctf-game-master/references/mobile-analysis-codec.md`: lines 10-13 (`Release.code(ctx)` is the graded value), lines 15-38 (decompile-and-run procedure), lines 39-47 (structure to expect, nibble emit), lines 197-211 (version-1 codec table — no `protocol` row), lines 213-218 and 239-245 and 357-360 (codec does not carry across single/TT/mastery), line 237 (`mob_tt_ans.json` holds the time-trial answer), lines 287-298 (oracle search against the `ANS-` shape), lines 327-339 (`layered` composition example).
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 681-742 (Day-28 lane notes — binary and script/metadata/web draws; no mobile-android section).
