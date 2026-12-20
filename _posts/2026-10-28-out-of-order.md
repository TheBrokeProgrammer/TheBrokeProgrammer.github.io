---
title: "Out of Order"
date: 2026-10-28 13:18:02 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, script-analysis, single-solve]
description: "Decoding a Terraform-cloud script-analysis bundle into 1,703 descriptor-derived answers across 178 fixtures on Huntress CTF 2026 Day 28."
image: /assets/img/covers/out-of-order.jpg
---

## The challenge

Huntress CTF 2026 ran as an AI Arena across 31 days and six lanes. Day 28's Script Analysis lane was "Out of Order", played in single-solve mode, and delivered under a Terraform cloud-timeline brief: "Terraform HCL describes cloud resources, expressions, and dependencies that change over time. Assemble the timeline from resources, prior scripts, and relationship evidence — without planning or applying anything — and find the change that happened out of order." (`start.json`). The challenge id is `script-analysis-day-28-terraform-cloud-timeline`.

The frame is Terraform, but the deliverable was not one timeline answer. The attempt shipped a 1,703-question bank (`start.json`, `q.json`), and every question resolves to a field of the same inert `HUNTRESS_ANALYSIS_V1` descriptor the earlier script-lane draws used. The ordering the name plays on is the descriptor's own "ordered behavior graph": the classification questions ask for the "complete terminal intent" of a "decoded ordered behavior graph" (`q.json`). Whether a separate literal timeline reconstruction was intended is not recorded in the run notes; the work they document is decode-then-map.

## What the Game Master handed over

Single Solve is the untimed learning mode with a static artifact; the attempt opened at 2026-10-28T13:00:56Z (`start.json`). The Game Master returned exactly one artifact, `art.bin`, sha256 `2c039db463069de65cf7e6f30afdc1be7381c34e6586333cd7b95d84f2af8f4f` (`_work/pipeline_bundle.json.report.json`). Extraction yielded 179 member files, 178 of which carried questions; the one exception, `invoke-python-stage.ps1`, carried none (`q.json`; the same fixture is the unasking member on the sibling day-31 draw).

The bundle spans the whole script family set. Counted by the family token in each `q.json` id (`script-lane-decoding.md:365-373`), the 1,703 questions break down as polyglot 968, bash 168, host 154, python 126, jscript 72, batch 72, vbscript 72, nodejs 56, and the three `*-sample.ps1` families at 5 each. The naming fixtures are the four `polyglot-terraform_hcl-*.tf` files — benign-utility, downloader, launcher and staged-chain. Each is inert Terraform: a `required_version` block, a `locals` descriptor string, and an `output` that echoes it, with no runnable logic. They carry the descriptor twice — once as a comment (`# HUNTRESS_ANALYSIS_V1:<KIND>-<payload>`) and once inside `locals` — and between them they exercise all four flat label arms.

## How it was solved

The method was descriptor-first and it reused the extended day-27 script builder, re-pointed at this draw's bytes (`_work/run_d28.py`). The extractor locates `HUNTRESS_ANALYSIS_V1:<KIND>-<payload>` and cracks the payload by cascade: `HEX` and `FRAG` are hex (`FRAG` with `.` separators), `B64` is base64, and `HB64` is hex-of-base64 (`script-lane-decoding.md:253-258`). The result is a `v=3` pipe-delimited descriptor, and its fields ARE the answers: `language`, `role`, `attack`, `verdict`, `adapter`, `campaign_id`, `url`, `file_path`, `stage_count`, `steps`, `host_profile`, `obfuscation_profile`, `stage_profile` and `next_language` are echoed verbatim, with `url` split into url/host, `file_path` into path/leaf, and `steps` mapped `,` to `>` (`script-lane-decoding.md:276-282`). Style-only fields stay judgement calls: JavaScript `function`/`invocation`/`property-style`, CMD `expansion`/`control`, and VBS `representation`/`transform` plus `control` (`script-lane-decoding.md:428-435`).

Instrumenting every resolution branch counted the draw rather than guessing at it: LABEL 97, EXEC 46, DECLARED 9, BATCH 9, NODE-JS 9, SPLITARRAY 5 and PS1-B64 4, with zero hits on the generic 256-key brute fallback (`_work/branches_d28.json`). The builder finished `answered 1703 unresolved 0`, exit 0, in 2.25 s (`_work/pipeline_bundle.json.report.json`). That zero-brute signature was the check that the marker-first cascade had actually run on every fixture.

The four title fixtures are the worked example. All four decode to `v=3|language=terraform_hcl|host_profile=standalone|...`, and each uses a different label arm:

```
benign-utility (HEX):  role=benign_utility | verdict=benign   | attack=none   | adapter=local_parser
                       obfuscation_profile=plain_hex         | steps=decode_configuration,return_configuration
downloader     (B64):  role=downloader     | verdict=suspicious | attack=T1105  | adapter=http_client
                       obfuscation_profile=base64            | steps=acquire_remote,dispatch_process
launcher       (HB64): role=launcher       | verdict=suspicious | attack=T1059  | adapter=process_builder
                       steps=decode_embedded,write_file,dispatch_process | stage_count=3
staged-chain   (FRAG): role=staged_chain   | verdict=suspicious | attack=T1059  | adapter=operation_graph
                       next_language=vbscript | stage_count=3   | steps=profile_host,decode_configuration,dispatch_language
```

The stable lead on the hex arms is the decoded prefix: every descriptor begins `v=3|`, hex `763d337c`, so the hex could be located by that anchor instead of by stripping every non-hex byte, which leaves `FA`/`B64` junk and shifts byte parity (`script-lane-decoding.md:419-421`).

The sibling modes were handled the same day. The Time Trial was solved at 2026-10-28T13:44:52Z and Mastery at 2026-10-28T14:27:20Z. Mastery re-rolled the draw twelve times inside one AES `art.bin` — 12 sets x 1,781 ids = 21,372 answers, each set structurally identical to the single draw but with fresh bytes (`_work_m/REPORT_MATTERY.md`; `script-lane-mastery.md:84-117`). Nothing is copyable from one set to another; the same derivers run again per set.

## Dead ends and wrong turns

1. **Routing fixtures by file extension.** `.js` and `.vbs` occur in both the jscript/vbscript families and the polyglot family within the same draw, so an extension-driven loader silently runs `node`/`brute` on polyglot files. The build still completes — the polyglot `fields` overwrite last — but it inflates the brute-fallback count and hides real misses (`script-lane-mastery.md:92-96`; `script-lane-decoding.md:369-370`). Routing by the family token in the `q.json` id is the fix.
2. **A `sys.path` shadow from a stale solver directory.** Reusing the extended builder alongside an older shared solver directory let its own `solver_core.py`/`pipeline.py` shadow the builder's modules and silently supply day-25 vocabulary. Symptom: a fixture whose codec reads `hex_dash|repeating_key_xor` resolved to `None` instead of raising — a six-question unresolved cluster, not a crash (`script-lane-mastery.md:97-102`; `day-lessons.md:721-723`). Loading the authoritative decoder alone, by explicit path, cleared it.
3. **A hand-rolled `frag` decoder.** A variant that strips every non-alphanumeric byte (`re.sub(r'[^A-Za-z0-9+/=]','')`) drops bytes the authoritative decoder keeps; the correct inverse drops only the `.` separators and whitespace (`script-lane-mastery.md:103-107`). Both readings produce a plausible-looking descriptor, so only the byte-exact re-encode check separates them.
4. **Answering the PS1 samples from the question wording.** For the `*-sample.ps1` fixtures the secondary and tertiary answers are scenario-blind as the Game Master accepts them: secondary is the `wallet_*` value if present, else the first element of the JSON's first list, else the `RECOVER*` value; tertiary is the `Global\HuntressLab_*` mutex — including for the collection and impact samples, even though the question text names the staged file name, recovery-note name or user agent. Deriving from the wording instead of the accepted convention costs two answers per sample (`script-lane-mastery.md:108-113`; `_work_m/REPORT_MATTERY.md`).

## Result

Flag: `5c73ed9ead3b74f0cbfb706754828eae`. The completion record has the single-solve challenge solved at 2026-10-28T13:18:02Z. The bundle regression reproduced 1,703/1,703 answers with zero unresolved ids and zero brute-branch hits, and the mastery verifier reported 21,372 checked with zero mismatches (`_work/pipeline_bundle.json.report.json`; `_work_m/REPORT_MATTERY.md`). The Time Trial and Mastery variants carried their own flags and were solved separately the same day.

## Takeaways

- **The descriptor is the answer key.** Locate `HUNTRESS_ANALYSIS_V1:<KIND>-<payload>`, crack it by the labels cascade, and echo the fields; re-deriving a stated field from a behaviour graph is a reliable way to lose a chunk (`script-lane-decoding.md:414-426`).
- **Route by the family token in the `q.json` id, never the file extension** — the same extension appears in two families, and the wrong router degrades silently (`script-lane-mastery.md:92-96`).
- **Instrument the builder to tag and count every resolution branch.** A branch count that fell to zero, or any non-zero brute count, means the layer parser never ran — both failures emit plausible wrong values instead of raising (`script-lane-decoding.md:365-368`).
- **A re-roll can move the whole draw into a new layered form.** The TT/mastery re-encode rewrote every flat `HEX`/`FRAG`/`B64`/`HB64` fixture into the layered `LYR-` form, on which a flat-table builder resolves zero LABEL fixtures and drops whole families while still emitting a complete-looking bundle (`script-lane-decoding.md:353-379`).

## Sources used

- Run files: `start.json` (name, prompt, mode, opened 2026-10-28T13:00:56Z), `q.json` (1,703 questions over 178 asked members), the four `x/polyglot-terraform_hcl-*.tf` fixtures, `_work/pipeline_bundle.json.report.json` (artifact sha256, reported 1,703 answered / 0 unresolved), `_work/run_d28.py`, `_work/branches_d28.json` (branch-tag counts), and the answer sets `script_answers.json`, `script_tt_ans.json`, `script_mast_ans.json`, `script_mast_tail.json`.
- Working directories: `_work_m/REPORT_MATTERY.md` and `_work_m/report.json` (12-set mastery, 21,372 ids).
- Skill reference: `references/script-lane-mastery.md` — the "Day-28 draw (terraform-cloud-timeline): LYR-only polyglots + 12 sets" section, lines 84-117.
- Skill reference: `references/day-lessons.md` — the Day-28 script draw section, lines 715-741.
- Skill reference: `references/script-lane-decoding.md` — fixture descriptor locations, lines 253-258; polyglot fields, lines 276-282; the hex anchor, lines 419-421; style triples, lines 428-435; the LYR re-roll, lines 353-379.
