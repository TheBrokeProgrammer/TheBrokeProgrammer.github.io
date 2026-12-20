---
title: "Campaign Trail"
date: 2026-10-30 13:16:02 +0000
categories: [Huntress CTF 2026]
tags: [huntress, ctf, binary-reverse-engineering, single-solve]
description: "Day 30's Campaign Trail packed 30 toolchain specimens into one evidence.zip and hid a single cross-stage campaign graph behind CRC32-gated records."
image: /assets/img/covers/campaign-trail.jpg
---

## The challenge

The single-solve draw for Day 30 of the binary reverse-engineering lane was titled **Campaign Trail**, and its prompt was one sentence:

> One binary is a clue; a campaign is a story. Reconstruct the loader, library, and config graph across the whole set and map the operation end to end.

There was no single executable to defeat. One artifact arrived - `evidence.zip` - and 420 scored questions came with it: 30 numbered groups (`d01` through `d30`), exactly 14 fields each (`start.json`, `q.json`). The whole set grades to one value.

## What the Game Master handed over

A single `evidence.zip`, 35,982,918 bytes, sha256 `43e450ade9b73f8da3b5cedd3739c2319acb2f5f45b63d5392b4562f3ab4b9c1` (`start.json`). It holds 45 members in ZIP central-directory order, none zero-byte, deliberately spanning build toolchains: ELF64 x86-64 executables (`d01`, `d04`, `d05`, `d08`-`d14`, `d17`-`d20`); .NET PE assemblies with a sibling `sample.runtimeconfig.json` (`d03`, `d22`, `d23`, with `d22` also shipping `FSharp.Core.dll`); JAR containers (`d06`, `d07`, `d24`-`d26`); two WebAssembly modules (`d16`); an ELF loader plus an OCaml `plugin.cmxs` (`d21`); `gcc`/`tcc` and `O0`/`O3` ELF pairs (`d27`, `d29`); a `family-a`/`family-b`/`false-friend` trio (`d28`); and three NekoVM bytecode members - `sample-loader.n`, `sample-library.n`, `sample-config.n` (`d30`).

Each day's 14 fields follow one template: member SHA-256s in central-directory order; container/header fields (ELF class, `e_machine`, section names, symbols, the disassembly of a `recover_code` symbol, endianness, entry point); a structural pair (member count, plus an ordered-set digest that hashes each member, joins the digests with colons, and hashes the result); and, from `d02` onward, a configuration group. The bundle grows by one 14-field group per day and introduces no new file format (`day-lessons.md:745-749`).

## How it was solved

The work was **static only**. The loader/library/config members are malware-shaped staged artifacts, and they were never executed - reading section tables, symbol tables and raw bytes is sufficient, and running unknown staged components is exactly the boundary the handling notes draw (`malware-sample-handling.md:8-15`). The live-Windows capture route the day's other binary lane needed was not required here; that path is gated on confirming reachability before spending a capture (`live-windows-binary-capture.md:7-17`), and this bundle was pure file analysis.

The order of operations is the one the question text mandates - `q.json` is the real specification:

1. **Extract and place members by ZIP central directory.** The members are AES-encrypted (`compress_type 99`, `flag_bits 0x1`), so Python's `zipfile` refuses them and every central-directory CRC reads `0x0`. The recorded fix is to re-extract with `7z x -pinfected` into a fresh directory and SHA-256-compare it against the delivered tree - the only proof the derived bytes are the shipped bytes (`day-lessons.md:757-762`).
2. **Classify each member by final bytes, not extension.** The vocabulary was fixed - `elf`, `pe`, `pe_cli`, `jar`, `wasm`, `neko_bytecode` - dispatched by magic and parsed container (`q.json`, `d27_analysis_gcc_format`). In the accepted bundle the `.n` trio classified `neko_bytecode`, `d03`/`d22`/`d23` `pe_cli`, `d06`/`d07`/`d24`-`d26` `jar`, and `d16` `wasm` (`bin_answers.json`).
3. **Decode the HCFG config record.** Parse the native section table, read the record at byte 0 of the `.hcfg` section, and locate the unique CRC32-valid record: bytes 0-3 magic, byte 4 version, byte 5 single-byte XOR key, bytes 6-7 little-endian payload length, bytes 8-11 little-endian CRC32, payload from byte 12; XOR every payload byte with the key and verify CRC32 before parsing UTF-8 JSON. Confirmed on the `d02` ELF: magic at offset 8576, version 1, key `0x31`, length 367, CRC32 `0x6149aa00` valid, decoding to `campaign` `BR02-000`, `domain` `node-000.day02.example.invalid`, `url` `https://node-000.day02.example.invalid/api/BR02-000`.
4. **Decode the day-30 HGRF graph record.** The three Neko members carry the campaign graph as an appended record scanned backward from the end, with the same 12-byte layout as HCFG. `loader.n` holds it at offset 20173, `library.n` at 20182, `config.n` at 20209, each key `0xf1` and CRC32-valid.
5. **Read the graph's config and fill the fields.** For the day-30 group the graph `config` object supplies `graph.config.campaign/domain/mutex/url`, and `d30_analysis_*_format` comes from the container classifier.

The standalone deriver that produced the accepted bundle was not retained in the run notes; the artifact of record is the accepted set `bin_answers.json` (420 id-to-value strings).

## The insight that made it tractable

Two things.

**The config records are gated, so a magic grep is not enough.** The question text asks for the *unique CRC32-valid* record, which means every candidate occurrence must pass version, bounds, CRC32 and JSON parse before it is accepted. A reader that stops at the first literal `HCFG`/`HGRF` hit - or a linear disassembler that silently truncates - returns a decoy (`anti-analysis-gated-binaries.md:8-25`, `125-142`). This is the same discipline the notes give for verdict-gated binaries: enumerate the gate and validate mechanically rather than trusting the first plausible value, and assert "exactly N literal candidates" so a decoy cannot slip through (`day-lessons.md:763-769`).

**The three day-30 members are one graph written three ways, and they are validated by invariance.** All three decode to schema `huntress.binary.campaign_graph.v1`, `campaign_id DAY30-000`, `nodes [loader.n, library.n, config.n]`, `edges [loader.n->library.n, library.n->config.n]`, and an identical `config` object, differing only in `this_role` (`loader`/`library`/`config`). Strip `this_role` and the three JSON objects are byte-identical - verified directly against the extracted members. The graph is confirmed by invariance, not by a forward decode; a derived quantity is validated by requiring it not to move across independent sources (`anti-analysis-gated-binaries.md:181-187`). Once that holds, `loader.n`'s `graph.config` is authoritative, and the graph *is* the end-to-end map the prompt asked for: a loader that pulls in a library and a config capsule, wired in one load order.

## Result

```
b06c082dbd08d57ad1933223b1b7fe93
```

accepted 2026-10-30T13:16:02Z (`ctf_cache.json`).

## What made it hard

- **Breadth, not one puzzle.** 30 toolchains and 45 members had to be classified and read in their own native formats - ELF section/symbol tables, COFF symbol tables, JAR class files, WebAssembly magic, Neko bytecode - before the campaign story existed at all.
- **Classification is by final bytes, never extension,** and a re-seeded draw rolls a member's container (`day-lessons.md:661-666`), so a name-anchored reader silently answers the wrong question.
- **The records are hidden and gated:** an XOR-plus-CRC32 record in a named section (`.hcfg`) or an overlay at the end of a Neko member, invisible to a strings pass, and the *unique valid* record must be selected, not the first hit.
- **The campaign values are re-seeded per draw.** Only structural fields and name-derived digests legitimately repeat; an identical config value is a derivation bug, not a coincidence (`day-lessons.md:675-679`, `704-709`).
- **Second opinions matter.** An awk column filter over `readelf -sW` over-reported symbol counts (747 vs 771) because readelf's columns shift per row; a Python split agreed (`day-lessons.md:710-713`).

## Takeaways

- When a challenge says "the unique *valid* record", the record check (CRC32 + bounds + JSON) is the challenge; a magic-grep returning the first hit is a decoy generator.
- Validate a graph by invariance: drop the per-member discriminator and require the residue to be byte-identical across members.
- Keep the sample boundary - staged loader/library/config artifacts were read statically and never run.
- Confirm the artifact's own bytes are the shipped bytes (AES-zip re-extract plus SHA-256) before trusting any derived answer (`day-lessons.md:757-762`).

## Sources used

- `the day's solve directory/q.json`, `start.json` - prompt, the `evidence.zip` artifact and its sha256, and all 420 question texts (HCFG/HGRF layout, container vocabulary, structural definitions).
- `the day's solve directory/art.bin` and `x/` - the 45 delivered members; HGRF decoded from `d30--sample-loader.n`/`-library.n`/`-config.n` (offsets 20173/20182/20209) and HCFG from `d02--sample.elf` (offset 8576).
- `the day's solve directory/bin_answers.json` - the accepted 420-field bundle; `the local workspace` - challenge metadata, flag, solve time.
- `references/anti-analysis-gated-binaries.md` - 8-25 (enumerate/validate the gate); 125-142 (static sweeps that silently truncate); 181-187 (validate by invariance).
- `references/malware-sample-handling.md` - 8-15 (never execute the sample); 115-141 (reading a record statically; map VA to offset from the section table).
- `references/live-windows-binary-capture.md` - 7-17 (gate the decision before spending a capture).
- `references/day-lessons.md` - 661-666, 675-679 (container roll; config re-seeded); 745-749 (one 14-field group per day); 757-762 (AES zip re-extract + sha); 763-769 (central-directory order, shared config, one CRC32-valid overlay); 793-795 (read the prompt field).
