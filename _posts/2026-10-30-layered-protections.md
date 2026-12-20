---
title: "Layered Protections"
date: 2026-10-30 13:16:06 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, mobile-android, single-solve]
description: "A metadata-only Android APK whose answer lived in a layered static decode, one XOR schedule stacked on a byte reversal, recovered by exhaustive search instead of by decompiling the app."
image: /assets/img/covers/layered-protections.jpg
---

## The challenge

Layered Protections was day 30 of Huntress CTF 2026 in the mobile-android lane, run in single-solve mode (`mobile-android-day-30-layered-protections`). The Game Master assigned case reference `MOB-30-FFC25D0C0D` in package `com.huntress.mobile.d30.vffc25d0c0db7`, with the prompt "Unwind obfuscation, native indirection, runtime decryption, and integrity checks while proving the same backend effect." The required submission format was strict: `ANS-` followed by exactly sixteen uppercase hexadecimal characters, no spaces or explanatory text (`q.json`). The attempt started at 2026-10-30T13:00:29Z and the flag was recorded at 2026-10-30T13:16:06Z.

## What the Game Master handed over

A single artifact, `layered_protections.apk`, sha256 `9fe069707063d13d6d722a1bd0e2b76517954b76dedfad97482405ee01ef8497`. Unpacked, it held an `AndroidManifest.xml`, a `classes.dex` of only 2612 bytes, `assets/huntress_puzzle.json` (112 bytes), and a `META-INF/` signature block (`MANIFEST.MF`, `FIXTURE-.SF`, `FIXTURE-.RSA`).

The shipped asset is a version-1 mobile puzzle descriptor:

```
{"schema":"huntress.mobile.puzzle.v1","day":30,"codec":"layered",
 "data":"TU49OyInJlUlJSQkKilcKDFOUF4=","key":12}
```

Decompiling `classes.dex` confirmed it was **metadata-only**. The `LayeredProtections` class carried `CODEC`, `CONTROL`, `DAY`, and a `describe()` string (`:DAY-30:layered_protections:composed clean-room protections`), and a WebView-based activity rendered the prompt and posted the answer back to a local evidence endpoint. No decode arithmetic shipped anywhere in the dex. The `layered` codec's transform existed only in the `data`/`key` pair.

For comparison, the same challenge's sibling time-trial artifact (`layered_protections_time_trial.apk`, case `MOB-30-941E778C14`, package `com.huntress.mobile.d30.v941e778c1420`) shipped a different descriptor entirely: `{"schema":"huntress.mobile.puzzle.v2","day":30,"codec":"analysis","build":"a287ea412be9"}` with no `data` and no `key`, and a 5372-byte `classes.dex` that actually computes the answer (`mobile-analysis-codec.md:213-218`).

## How it was solved

Because no decode logic shipped, "decompile and run the real code" was not available for the graded value: the dex could only be read, not executed, to yield an answer. The work split into confirming the dex was a dead end, then recovering the codec as an oracle.

First, unpack and read:

```
python3 -m zipfile -e layered_protections.apk x/
jadx -d x-jad x/classes.dex        # only CODEC/CONTROL/DAY/describe() + WebView plumbing
cat x/assets/huntress_puzzle.json
```

With the transform undetermined, the codec was treated as a search problem over a two-parameter linear schedule operating on the base64-decoded payload. A single schedule applied directly, in either direction, found nothing. The rule that fit was a **composition**: XOR each payload byte with a counter, then reverse the result.

```python
import base64
data, key = "TU49OyInJlUlJSQkKilcKDFOUF4=", 12
p = base64.b64decode(data)                                   # 20 bytes
ans = bytes(p[i] ^ ((key + i) & 0xff) for i in range(len(p)))[::-1]
# b'ANS-3F023201F46243CA'
```

The exhaustive search that pinned the parameters swept both the raw and reversed payload, each candidate checked against the `ANS-` + 16-hex pattern, with and without a trailing reversal:

```python
import base64, re
p = base64.b64decode(data)
for a in range(256):
    for b in range(256):
        for name, buf in (("raw", p), ("rev", p[::-1])):
            s = bytes((x ^ ((a + b*i) & 0xff)) for i, x in enumerate(buf))
            for c in (s, s[::-1]):
                if re.match(rb'^ANS-[0-9A-F]{16}$', c):
                    print(name, a, b, c)
# ('raw', 12, 1, b'ANS-3F023201F46243CA')
```

Exactly one parameter pair produced a format-valid answer. The rule was then proven invertible by re-encoding: reversing the output and re-applying the XOR schedule reproduced `data` byte-for-byte, and the base64 re-encoded to the original string.

For the time-trial sibling, by contrast, the answer had to be computed in code. Its release path was `token() = PeelStack.mixStack0d(LayerKit.peelStack67(Util.mixLayer64(6335381668636147072L)))` and `code() = Util.finPeelcb(Mix.f1(token())) ^ (-8602376142503676710L)`, emitting nibbles from bit 60 down to 0 in steps of four. `LayerKit.peelStack67` is a byte-XOR schedule (`^ ((4+i)&255)`), a byte reversal, and then an addition of `LayeredProtections.layeredGate(b0,b1,b2) * 4225323071727454139L`, where `layeredGate(i,i2,i3) = ((i ^ i2) + i3) % 31` is a plain int 0..30 whose product wraps int64 (`mobile-analysis-codec.md:220-231`). That path was handled the pipeline way, by compiling the decompilation and running it on the JVM rather than hand-porting (`mobile-analysis-codec.md:15-38, 233-237`).

## The insight that made it tractable

Two observations collapsed an open-ended key hunt into a filterable oracle. The first is structural: the decoded value always begins `ANS-`, so any candidate is regex-checkable against `ANS-` + 16 hex, which turns "find the key schedule" into "test the schedule's output for a known shape." The second is that one sweep returning nothing is a signal to **compose the obvious layers** (XOR schedule plus byte reversal) before widening the parameter space; the single layer was never the whole rule (`mobile-analysis-codec.md:337-339`). The reversed-side view of the same composition reports different parameters (`a=31, b=255` versus `a=12, b=1`), which is a trap if you fix on the wrong orientation.

## Result

The submitted backend answer code was `ANS-3F023201F46243CA`, recorded against the exact `answer` id from the start response. The Game Master accepted it and returned the challenge flag:

```
80766868c5dfd7232f0fda981c357a90
```

That flag is what the arena cached for the challenge (`ctf_cache.json`, day 30, `mobile-android-day-30-layered-protections`, solved 2026-10-30T13:16:06Z).

## What made it hard

- **No decode logic in the artifact.** `classes.dex` was metadata-only, so the answer could not be produced by executing the app; the rule had to be reconstructed from the `data`/`key` pair alone (`mobile-analysis-codec.md:329-331`).
- **The rule was layered, not linear.** A single schedule over the raw payload, the reversed payload, or a nibble-swapped payload found nothing. Only a composition — XOR-then-reverse — reproduced a valid answer (`mobile-analysis-codec.md:332-336`).
- **The orientation decoy.** Viewed from the reversed side, the identical transform presents as `(a=31, b=255)`; an analysis that fixed on that view would report the wrong parameters.
- **Advertised depth that did not apply here.** The prompt promised obfuscation, native indirection, runtime decryption, and integrity checks, but the single-solve instance collapsed to a pure static decode. Those layers lived in the day-30 analysis-codec family, not in this instance.

## Takeaways

- A version-1 mobile-puzzle asset ships the payload but never the decode. Recover the codec as an exhaustive oracle filtered by the known `ANS-` prefix, and prove it by re-encoding back to `data`.
- When a single sweep over the obvious input variants finds nothing, compose the two obvious layers before widening the parameter space.
- Read the shipped asset before assuming a codec. A lane's single-solve codec does not predict its time-trial or mastery codec: day 30's time trial swapped the v1 `layered` descriptor for a v2 `analysis` descriptor computed in the dex.
- When the decode does ship, run the compiled decompilation rather than hand-porting it, and keep a hand port and a bytecode interpreter as independent readings so a transcription slip shows up as a disagreement.

## Sources used

- `security/huntress-ctf-game-master/references/mobile-analysis-codec.md`: lines 327-339 (`layered` codec, day-30 single-solve and its derivation), line 211 (`layered` rule table row), lines 213-237 (day-30 time-trial shape), lines 15-38 (decompile-and-run procedure), lines 39-59 (structure to expect), lines 93-104 (parsing traps), lines 182-187 (validation anchor), lines 287-298 (oracle-search derivation method), lines 357-388 (day-30 mastery family).
- `security/huntress-ctf-game-master/references/day-lessons.md`: lines 771-811 (Day 30 lane section; it carried the unrelated binary `sha1-hulud` and the `reader.php` web masteries, and recorded no layered-protections decode detail).
- Local run artifacts (read-only): `s4/day30/obile-android-day-30-layered-protections__single_solve/` (`start.json`, `q.json`, `art.bin`, `x/classes.dex`, `x/assets/huntress_puzzle.json`), `s4/day30/layered-protections_tt/` (`start.json`, `q.json`), `s4/day30/mob_answers.json`, `s4/day30/mob_tt_ans.json`, `s4/ctf_cache.json`.
