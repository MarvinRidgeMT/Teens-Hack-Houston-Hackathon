# Distribution: shipped unpacked, or the Chrome Web Store

Plan Phase 3. This file is the written decision. The recommendation is at the bottom; the choice is yours.

## What we do today

A zip on the GitHub release page. The user downloads `pickup-v1.0.1.zip` (70,352,999 bytes, published SHA-256), unzips it, turns on Developer mode and clicks **Load unpacked**.

- **Good:** no store review, no account, no fee, and the whole source is one `git clone` away, which the GPL obligation already needs.
- **Bad:** there is no updater. Every fix means asking the user to download 67 MiB again, remove the old copy and reload. Chrome also keeps the old shortcut keys until they do. A judge or a student who installs once will never see v1.0.2.

That last point is the largest trust gap left. A tool that cannot be updated is not a tool people keep.

## What the store would need

| Item | Our position |
|---|---|
| Single purpose | Clear: save your place when you leave work, hand it back when you return |
| Privacy policy page | **Missing.** Needs a public page; `SECURITY.md` is not one |
| Permission justifications | The `SECURITY.md` table is the draft for this; nine permissions (`tabs`, `tabGroups`, `idle`, `alarms`, `notifications`, `storage`, `scripting`, `contextMenus`, `sidePanel`) |
| Optional host permissions | Already opt-in per work site, which reviewers like |
| Remote code | None. Every library and the voice model are bundled. The CSP has `'wasm-unsafe-eval'`, which the reviewer must accept because the bundled ONNX runtime is WebAssembly |
| Cross-origin isolation | COOP/COEP are set for the panel; the store asks about these, and the answer is "our own extension page only" |
| Package size | 67 MiB, mostly the 88 MB voice model. The store limit is 2 GB, so size is not a blocker |
| Screenshots and copy | Site already has real screenshots; the store wants 1280×800 and 640×400 |
| Fee and review | One-time developer fee, then review, which can take days and can be rejected on the `wasm-unsafe-eval` CSP |

## The decision

**Recommended: stay unpacked until three things exist.** Then submit, in this order.

1. A privacy policy page on the site, one page, saying what is stored locally and that nothing leaves the device.
2. The permission justifications written out, one sentence each, from the `SECURITY.md` table.
3. One answered question from the store before we commit the work: does review accept `'wasm-unsafe-eval'` in the extension CSP for a bundled WebAssembly runtime? If the answer is no, the store path needs the voice feature removed from the store build, and that is a product decision, not a packaging one.

**Why not submit now:** the listing work is a day, and a rejection on the CSP would be rework on the same day. One question first is cheaper.

**Why not stay unpacked for good:** the updater gap never closes, and the plan's own risk list names it ("stale installs").

## Done when

A submitted listing, or this file updated to say "stay unpacked until X" with the date and the reason. Either way the zip keeps working: the store build and the zip build are the same folder.

- [ ] Privacy policy page live and linked from the site and the README
- [ ] Permission justifications written
- [ ] Store question on `'wasm-unsafe-eval'` answered
- [ ] Decision recorded here, with a date
