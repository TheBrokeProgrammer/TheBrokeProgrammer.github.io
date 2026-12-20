---
title: "Dependency Surface"
date: 2026-10-27 13:03:26 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, mobile-android, single-solve]
description: "A metadata-only Android APK whose graded value was a single base64 decode of the shipped puzzle asset, not any app-side dependency-reachability computation."
image: /assets/img/covers/dependency-surface.jpg
---

## The challenge

Dependency Surface was day 27 of Huntress CTF 2026 in the mobile-android lane, run in single-solve mode (`mobile-android-day-27-dependency-surface`). The Game Master assigned case reference `MOB-27-7540D4374B` in package `com.huntress.mobile.d27.v7540d4374bc6`, with the prompt "Prove which generated dependency flaw is reachable from an exported mobile surface." The required submission format was strict: `ANS-` followed by exactly sixteen uppercase hexadecimal characters, no spaces or explanatory text (`q.json`). The attempt started at 2026-10-27T13:00:44.225Z and the flag was recorded at 2026-10-27T13:03:26Z.

## What the Game Master handed over

A single artifact, `dependency_surface.apk`, sha256 `b366fd1d3bc0a53ff20b57aea54b37c0eb2cbfa646ffa69d3c1a76548213d6df` (`start.json`). Unpacked, it held an `AndroidManifest.xml`, a `classes.dex` of only 2616 bytes, `assets/huntress_puzzle.json` (102 bytes), and a `META-INF/` signature block (`MANIFEST.MF`, `FIXTURE-.SF`, `FIXTURE-.RSA`).

The shipped asset is a version-1 mobile puzzle descriptor:

```
{"schema":"huntress.mobile.puzzle.v1","day":27,"codec":"base64","data":"QU5TLTgwMkE5MUMxRkNDQjJGN0U="}
```

It has exactly four keys — `schema`, `day`, `codec`, `data` — and no `key` field, so no keyed transform was in play.

The manifest declared two exported activities: `MainActivity` (the launcher) and `ChallengeActivity`. The latter was `android:exported="true"` with a BROWSABLE deep-link intent-filter for scheme `huntress27`, host `dependency-surface`, path prefix `/unlock`, and the application carried a `huntress.mechanic` meta-data value of "reachable challenge-owned dependency".

Decompiling `classes.dex` confirmed it was **metadata-only**. The `DependencySurface` class carried `CODEC = "base64"`, `CONTROL = "legacy_dependency"`, `DAY = 27`, and a `describe()` string (`DAY-27:legacy_dependency:reachable challenge-owned dependency`). No decode arithmetic shipped anywhere in the dex. `ChallengeActivity` read an `answer` and a `case_id` from the intent extras or the deep-link query parameters and loaded a loopback evidence URL through a WebView; `MainActivity` only rendered the prompt text.

## How it was solved

Because no codec logic shipped, "decompile and run the real code" was not available for the graded value: the dex could only be read, not executed, to yield an answer. The work collapsed to reading the shipped descriptor and applying the codec it names.

First, unpack and read:

```
python3 -m zipfile -e dependency_surface.apk x/
jadx -d x-jad dependency_surface.apk      # only CODEC/CONTROL/DAY/describe() + WebView plumbing
cat x/assets/huntress_puzzle.json
```

The descriptor's `codec` field named the transform, so the answer was one static decode of `data`:

```python
import base64, json
asset = json.load(open("x/assets/huntress_puzzle.json"))
print(base64.b64decode(asset["data"]))
# b'ANS-802A91C1FCCB2F7E'
```

The result matched the required `ANS-` + 16-hex shape. It was submitted under the exact `answer` id from the start response, and the Game Master accepted it.

The `base64` codec is the one the reference records for this exact artifact: the version-1 codec table lists `base64` as `b64decode(data)` and verifies it against `day27 single` among others (`mobile-analysis-codec.md:200`). The dex constants independently corroborated the asset: `CODEC = "base64"` agreed with the asset's `codec`, while `CONTROL = "legacy_dependency"` named the taught mechanic rather than the transform.

For contrast, the day-27 mobile mastery was a different shape entirely: delivery 10 shipped as a `.apks` zip of splits (`base.apk` + `feature.apk`), where the feature split held `assets/huntress_feature.json` with a `split` codec and a `part`/`part_index` merge, resolving to `ANS-068E2A063F10CE76` (`mobile-analysis-codec.md:343-349`; that value is `set10.answer` in `mob_mast_ans.json`). The lane's single-solve codec did not carry over.

## Dead ends and wrong turns

- **No decode logic in the artifact.** `classes.dex` was metadata-only — `CODEC`/`CONTROL`/`DAY`/`describe()` plus two activities and WebView plumbing — so the answer could not be produced by executing the app. A solver expecting a version-2 `analysis` artifact, where the code is computed inside the dex and there is no `data` field at all (`mobile-analysis-codec.md:1-6`), would find nothing to run for a graded value.
- **The reachability story was flavour, not the mechanic.** The prompt and the manifest's `huntress.mechanic` meta-data advertise crossing "the reachable challenge-owned dependency boundary" from an exported surface, but no component-reachability or inter-module reasoning contributed to the value. It was a single static decode of the shipped asset.
- **`CONTROL`/`legacy_dependency` was not the codec.** The exported `ChallengeActivity` is the "surface" the prompt refers to, and the descriptor's own `codec` field is authoritative. Treating the dex literal `legacy_dependency` as a codec name sends the search the wrong way; the constant that actually classes the transform is `CODEC = "base64"`.
- **No keyed transform to hunt for.** Unlike the `xor`, `caesar`, or `layered` version-1 codecs, this descriptor shipped no `key` field — only `schema`/`day`/`codec`/`data` — so any attempt to recover a key schedule was misdirected from the start.
- **The competing mastery reading was not rejected.** Two independent readings of the mastery field set were produced (`mob_mast_ans.json` and `mob_mast_ans_readingB.json`); they came out byte-identical (444 bytes each, the same eleven `setN.answer` values), so neither reading was rejected. Reading A was the accepted one, and reading B confirmed it rather than diverging. A rejected reading would have been a genuine dead end here; none arose.

## Result

The submitted backend answer code was `ANS-802A91C1FCCB2F7E`, recorded against the exact `answer` id from the start response. The Game Master accepted it and returned the challenge flag:

```
a149bd196d63072fe612587f16baa698
```

That flag is what the arena cached for the challenge (`ctf_cache.json`, day 27, `mobile-android-day-27-dependency-surface`, solved 2026-10-27T13:03:26Z).

## Takeaways

- Read the shipped asset before assuming a codec. A version-1 mobile-puzzle descriptor ships the payload in `data` and names the decode in `codec`; when `codec` is `base64`, the answer is a single decode.
- A metadata-only dex means the answer cannot be produced by running the app. Recover it from the asset, as with the `table` and `layered` version-1 codecs.
- Separate the mechanic label from the codec. `CONTROL`, `describe()`, and the manifest meta-data describe what the challenge teaches; `CODEC` and the asset's `codec` field name the transform.
- An exported activity with a BROWSABLE deep link is scaffolding and flavour. It signals the challenge theme but is not evidence that the graded value needs a component-reachability argument.
- The lane's single-solve codec does not predict its mastery or sibling codecs. Day 27's mastery swapped the version-1 `base64` descriptor for a `.apks` split delivery; read each artifact's own asset.

## Sources used

- `security/huntress-ctf-game-master/references/mobile-analysis-codec.md`: line 200 (`base64` codec rule, verified against `day27 single`), lines 189-211 (version-1 codec table), lines 1-6 (version-2 `analysis` shape with no `data` field), lines 327-339 (metadata-only dex means static decode; "read the shipped asset before assuming a codec"), lines 343-349 (day-27 mastery `.apks` split delivery, `ANS-068E2A063F10CE76`).
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 631-655 (Day 27 lane section — it recorded the day's binary lane, "Compiler Says What", and its AES-encrypted `art.bin` extraction; it carried no mobile-lane decode detail).
- Local run artifacts (read-only): `s4/day27/mobile-android-day-27-dependency-surface__single_solve/` (`start.json`, `q.json`, `x/classes.dex`, `x/AndroidManifest.xml`, `x/assets/huntress_puzzle.json`, `x/META-INF/`), `s4/day27/mob_answers.json` (`ANS-802A91C1FCCB2F7E`), `s4/day27/mob_mast_ans.json` and `mob_mast_ans_readingB.json` (byte-identical, 11 sets), `s4/day27/mob_mast_gate.json` (no errors or warnings), `s4/day27/mob_tt_ans.json` (single-solve time-trial answer), `s4/ctf_cache.json` (day 27 flag).
