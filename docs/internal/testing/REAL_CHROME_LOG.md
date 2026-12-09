# Real-Chrome log: engine lane (Anish)

Engine only, driven by the **dev stub** (`test/dev/stub-content.js`), not Sidd's content script.
Debug on: 10 s threshold, 30 s nudge. Force card on.

## Automated run, 2026-11-19 (Thu evening)

| | |
|---|---|
| Browser | Chrome for Testing **157.0.8103.78**, fresh profile. Branded Google Chrome (157.0.8103.79 here) can't load an unpacked extension from the command line, so the run uses Chrome for Testing |
| OS | macOS (Darwin 25.5.0), Apple silicon |
| Driver | `node test/dev/real-chrome-gate.mjs` (DevTools protocol, no npm deps). `ONLY=Xa` runs just one check plus setup |
| Raw evidence | `results.json` in the driver's scratch dir: per-step notes, `[Pickup]` worker log, a window-focus timeline that names the frontmost app at every focus loss, and a storage dump |
| Engine `npm test` | 39 checks passed (final run, run 7) |
| Final result | **17 pass, 0 fail, 1 not run (Docs: needs a Google login)**. Roblox was quit before runs 6 and 7 so no other app took focus |

**Test build, not the shipped folder.** The driver copies the extension and changes two things in the copy only:
1. `host_permissions` lists the work sites up front, because a script can't click the site-access prompt. The `permissions.request` path in dev setup still runs; it returns at once.
2. Placeholder `src/pages/popup.html` and `setup.html`, because Abhinav's pages don't exist yet.

**Workarounds (not real user actions):**
- Tab switches use `chrome.tabs.update` from an extension page. That fires the same `tabs.onActivated` as a click.
- Alt+P uses the popup's `park` message, which takes the same `requestPark` path. DevTools can't press browser shortcuts.
- Text selection is a DOM `Range` in the page. It fires the real `selectionchange`.
- The worker is stopped with the DevTools `ServiceWorker.stopAllWorkers`, the same thing as Stop in `chrome://serviceworker-internals`.
- The popup is opened with `chrome.action.openPopup()` and closed with `Target.closeTarget`.
- Focus loss is real: `osascript` activates Finder.

**Real user input:**
- Cmd-clicks on links, mouse-wheel scrolls, and the Enter and T keys are trusted input events.
- The stub's `prompt()` is answered through the DevTools dialog API.
- Chrome restart is a real quit followed by `--restore-last-session`.

### Results (run 7, final full run on the current engine)

| # | Check | Result | Notes |
|---|---|---|---|
| S2 | Dev setup Apply (real click): settings, register + inject stub | **PASS** | Settings saved (`anish-dev`, debug, force card). Stub registered with `allFrames` + `matchOriginAsFallback`. No matching tabs were open yet, so "Injected into 0 tabs": the `executeScript` path wasn't exercised |
| 1 | Start task makes a named tab group | **PASS** | Group "Drought Essay" (cyan) on `en.wikipedia.org/wiki/Drought`, the essay stand-in |
| 2 | Cmd-clicked links join the group as suggestions; a removed one leaves | **PASS** | Chrome put both new tabs in the group. Engine logged "suggested tab" ×2; `removeFromThread` ungrouped one and added it to `excludedUrls` |
| 3 | Scroll + highlight reach the engine (`state`, debounced) | **PASS** | `tabState`: scrollY 1200, highlight saved |
| 4 | Park with a next step: overlay prompt, break waits for you to leave | **PASS** | Prompt answered. Break `departed:false`; breadcrumb has the next step, scrollY 1200 and the highlight |
| 5 | Switch to YouTube: break starts; one nudge ~30 s later | **PASS** | Nudge alarm set; notification shown once ("nudge shown Drought Essay"); `nudged:true` |
| 6 | Return: event + card with task, next step, highlight | **PASS** | `park` event, pickup, 32 s, bucket 2-5. Card drawn with the task and next step. Notification cleared |
| 7 | Scroll away, press Enter (Resume) | **PASS** | Scrolled 0 → 1197 (saved 1200); group expanded; card closed |
| 8 | First work interaction recorded | **PASS** | 0.3 s after return (the step 7 wheel scroll) |
| 9 | Leave 12 s, return, press T | **PASS** | `tab` event, 2-5. YouTube tab still open, in a grey collapsed "Later" group |
| 10 | Chrome loses focus to Finder 15 s | **PASS** | `focus` event, 15.1 s away |
| Xa | Pickup popup open 15 s: no break, no event | **PASS** | No window focus change while open; popup seen by `getContexts` from page and worker (1/1) at 1, 5, 10 and 15 s; no break; Chrome for Testing frontmost throughout. Runs 4–5 were inconclusive because Roblox took focus |
| Xb | Worker stopped mid-break, then return | **PASS** | Worker restarted on the return; the event was logged |
| Xc | Focus lost and worker stopped before the 1 s check | **PASS** | The 1 s timer was lost with the worker. Engine logged "focus loss recovered after a worker restart" and a `focus` event (15.5 s) on return |
| Xe | Switch from the work tab to a window showing YouTube, stay 3 s | **PASS** | No break during the 1 s confirm; then a `tab` break dated 41 ms after the switch; the return logged a `tab` event |
| Xf | Pass through the YouTube window onto a neutral tab within 0.3 s | **PASS** | No break, no event |
| Xd | Chrome restart with a break open | **PASS** | Group id changed (437408862 → 984187892) and the thread re-linked by title. Break tab id changed (2021072037 → 2021072131) and was re-pointed by URL. The return after the restart logged the event |
| Docs | Steps 6–8 on a Google Doc (frames) | **NOT RUN** | Needs a Google login in the test profile. Do it by hand with the checklist below |

### Popup evidence (Xa, run 5, `ONLY=Xa`)

- **The popup blurs the window on macOS.** About 0.1 s after `openPopup()`, Chrome fired `windows.onFocusChanged(WINDOW_ID_NONE)` while Chrome for Testing itself was the frontmost app. This is the Risk 4 case, and it does happen.
- **Under 1 s later, RobloxPlayer took OS focus** (on both attempts).
- **Probes at 1, 5, 10 and 15 s:**
  - the popup target existed;
  - `chrome.runtime.getContexts({contextTypes:['POPUP']})` returned **1 from the control page and 1 from the service worker**;
  - no break was open;
  - `focusLostAt` moved forward on every poll.

  So the engine saw the popup and held off the whole time.
- **The placeholder popup stays open** even when another app takes focus (15 s of probes).
- **After the driver closed the popup** with Chrome still in the background (Roblox frontmost), the next poll opened a `focus` break. Its `leftAt` was the last poll that saw the popup (21:05:37.325; break at 21:05:38.333). This is the designed "left Chrome from the popup" path, not a break while the popup was open.
- **Verified in runs 6 and 7** (Roblox quit): popup open 15 s with Chrome frontmost, no focus change, no break, no event.

### Driver problems found and fixed during the runs (not engine bugs)
- Wikipedia links are absolute (`https://en.wikipedia.org/wiki/…`), so the selector was changed.
- A regex inside a template literal lost its escapes, so the check is now a plain string check.
- One edit dropped the "switch to YouTube" action in step 9; it's restored.
- After a restart the driver used a stale tab id. Restart steps no longer retry, and they find tabs by URL.
- Run 6: a fast restart brought the driver back 9.8 s after leaving, under the 10 s debug threshold, so the engine (correctly) discarded the break. The restart check now stays away past the threshold.
- Added Xe and Xf (window switches) for review item 4.
- Other apps taking focus (RobloxPlayer, once Claude) made focus-dependent steps flaky. Each step now starts with Chrome in front and no open break, records the frontmost app at every focus loss, and retries. A step is marked inconclusive only when another app took focus.

## Runs 8–12, 2026-11-19/20 (night): tonight's features, then the voice merge

| Run | Build | Result | What happened |
|---|---|---|---|
| 8 | Features 1–5 | 6 pass, 17 fail | Invalid: the voice agent's Chrome for Testing was open too, and activating "Chrome for Testing" by bundle id focused that one. Driver now focuses its own browser by pid |
| 9 | Features 1–5 | **22 pass, 1 fail**, 1 not run (Docs) | Every Gate step and every older extra passed, plus N1 (Alt+R, `returnVia: resumeKey`, `chrome://extensions/shortcuts` shows ⌥P / ⌥R), N3 (menu item exists), N4 (badge P → • → empty), N5 (event fields), N2d (debug Start here at 60 s). **N2 failed: a real engine bug.** In debug mode "Pretend it's tomorrow" did nothing, because debug ignored `dayKey`. Fixed in `checkStartHere` with a failing check first |
| 10 | review fixes | stopped | Stopped at Anish's request |
| 11, 12 | **voice merged** (785c4cd) | 12 and 13 pass; every focus-needing step from 10 on failed | Steps 1–9, N3 and N5 passed. After the Finder step, Chrome came back on its own (10 s into a 15 s pause), then the driver could never get a focused Chrome window again, though Chrome for Testing was the frontmost app. The Mac had user input 1 s before I checked, so I think someone was using it during the run. **Inconclusive, not counted.** Run on its own, Xa passed. Needs one clean full run with hands off the Mac |
| **13** | **voice merged + review fixes** (7f701d7) | **23 pass, 0 fail**, 1 not run (Docs) | Clean run with nobody using the Mac. All 11 Gate steps, Xa–Xf, N1–N5, N2d and the restart check Xd pass. **N2 now passes on the fixed engine:** one Start-here notification, the click resumes the task (scroll 641), the start-here card is drawn, no event, badge empty afterwards. `chrome://extensions/shortcuts`: park ⌥P, resume ⌥R, voice ⌥V, wrap-up unbound, with no clashes |

Driver fixes tonight (not engine bugs): focus by pid (run 8); the frontmost-app probe had an AppleScript syntax error and always said `?` (fixed after run 11); on a focus failure the driver now logs every window's type/state/focused and saves a screenshot in its scratch dir.

**Still to verify in real Chrome:** the voice panel with a real microphone (`docs/internal/testing/VOICE_SPIKE.md`, 9 manual steps), the manual rows below (Docs, right-click, the real ⌥R key), and Sidd's and Abhinav's code once it lands.

## Pickup panel, 2026-11-20 (Fri, branch `feature/panel`)

`node test/dev/panel-check.mjs`: Chrome for Testing 157.0.8103.78, fresh profile, debug on (a "10 min" break = 100 s). The panel opens in its own small, unfocused popup window at 360x800, so it doesn't count as leaving the task. Screenshots are in `docs-shots/panel-*.png`.

**Final run (run 6, after the review fixes): 6 pass, 0 fail.**

| # | Check | Result | Notes |
|---|---|---|---|
| P0 | Setup; opening the panel window opens no break | **PASS** | |
| P1 | Typed "where was I" | **PASS** | "You were on Drought Essay." (falls back to the last work tab's task, like Alt+R). Task list shows it |
| P2 | Typed "back in 10, next step …" | **PASS** | Parks the essay with `plannedMin` 10; `breakend:` alarm and no nudge alarm; clock 1:39 and counting down; badge `2m` "Pickup: back to Drought Essay at 12:14 PM" |
| P3 | Leave for YouTube; break ends; click the notification | **PASS** | One notification (`breakend:<id>`), click via `notifications.onClicked.dispatch` in the worker. Event `returnVia: timer`, `plannedBreakMin: 10`, away 97 s |
| P4 | Leave; Resume from the task list | **PASS** | Chip "Away 1 min"; event `returnVia: panel` |
| P5 | Edit next step in the list; Today strip | **PASS** | Saved as typed ("you wrote this"). Today strip: "No breaks logged today.", correct because debug events are left out |

Earlier runs: run 1 never started (the test copy skipped itself, because the `.claude` path filter matched the worktree's own path); runs 2 and 3 found the wrong extension (Chrome for Testing has two built-in extensions with their own workers); run 5 lost P3 and P4 because a second test Chrome, the site screenshots, was running at the same time and took focus. All were driver problems. **Engine bugs found:** none in real Chrome; the code review found the notification-order bugs, fixed with checks first.

## Engine bugs found in real Chrome

None so far. Every focus loss the engine acted on traces to a real `WINDOW_ID_NONE` in the timeline. With another app frontmost, the engine opened a `focus` break after 1 s and discarded short absences (< 10 s), which is correct.

---

## Manual checklist (real Google Chrome, for the Docs rows)

Load unpacked on a fresh profile, open `chrome-extension://<id>/test/dev/dev-setup.html`, click Apply and allow access.
Then open `inspect.html` in its own window, plus the service worker console.

| # | Do | Expected (engine log / inspector) | Result | Notes |
|---|---|---|---|---|
| 1 | Open a Google Doc. On the dev setup page click Refresh list, pick the Doc, click Start task | Doc is in a tab group "Climate Essay" | | |
| 6–8 on the Doc | Park with a note, switch to YouTube 15 s, come back, press Enter, type in the Doc | Breadcrumb URL is the Doc URL (not `about:blank`), card drawn once, typing in the Doc records first interaction | | |
| Popup | Click the Pickup toolbar icon, leave the popup open 20 s, close it by clicking the page | No open break, no new event | | |
| Alt+R key | `chrome://extensions/shortcuts`: Pickup "Jump back to your task" shows ⌥R. On YouTube during a break, press ⌥R | Back on the task tab; event `returnVia: resumeKey` in the inspector | | |
| Right-click | On Wikipedia select a sentence → right-click → "Make this my next step" | Badge flashes ✓; inspector breadcrumb next step = the sentence, source `selected` | | |
| Right-click, not work | On YouTube select text → right-click | No "Make this my next step" item | | |
| Right-click, Docs | In the Google Doc select text → right-click | If the item shows and nothing saves, the badge flashes `!` (Docs hides selection text) | | |
| Load | Load unpacked on the **repo folder** (no test-build changes): note any error about the missing `src/pages/popup.html` / `setup.html` | | | |

## Panel run 7 (Fri 2:16 PM, redesign/engine-panel, Chrome for Testing 157.0.8103.78)

Restyled panel on the design system, screenshots in both themes (`docs-shots/panel-*.png` and `panel-*-dark.png`).
- **P0 FAIL, environmental:** `chrome.idle` reported idle when the panel window opened (signal `idle`): no one had touched the Mac for over 3 minutes. The panel window itself opened no break; P0 passed in run 6.
- **P1 to P5 pass:** typed Ask; "back in 10" timer 1:40 (debug); one "Break's over" with `returnVia: timer`, `plannedBreakMin: 10`; Resume from the list gives `returnVia: panel`; next step edit is saved as typed.
- **Found and fixed:** task rows replayed their rise-in animation on every refresh, so a screenshot caught them half-faded. Only new rows animate now.

## Run 14 + pages shots (Fri afternoon, local test merge: redesign/engine-panel + origin/sid/content + redesign/pages + redesign/site)

Local branch `redesign/integration-test` (never pushed), Chrome for Testing 157.0.8103.78.
- **First Gate run: 15 pass, 8 fail.** Sidd's dev setup now pre-ticks "Use Sid's real content scripts", so the harness's stub prompt never answered Park (step 4), and steps 5–9, N4 and the N2 card text followed from that. Not an engine fault: the harness now unticks it, because it drives the stub.
- **Run 14: 23 pass, 0 fail** (1 inconclusive, as before). Steps 6–8 pass: return, card with task, next step and highlight, Resume restores scroll, first interaction recorded.
- **`test/dev/pages-shots.mjs`:** popup (360 wide) and setup/dashboard (1280×800 @2x) in both themes, plus the receipt PNG. These use made-up events in a throwaway profile; they are not results. No request left `chrome-extension://` on any page.
- **Found and fixed:** `.pk-card { display: flex }` beat the `hidden` attribute, so the popup's "Add your work sites first" card stayed visible. `pk.css` now makes `[hidden]` always win.
- `check-integration` on the merged tree: no FAIL, no WARN.

## Treatment change: notification copy v2 + Paper badge colours (Fri Nov 20, 8:23 PM ET)

`redesign/engine-panel`, `redesign/pages` and `redesign/site` merged into local `main` at **8:23 PM ET**. For **both** conditions, the nudge, break-over and Start here notifications now read "Your next step for <task>" / "Next: … · Alt+R takes you back", and the badge uses the Paper colours. A pilot laptop gets this when it pulls and reloads the extension; note each laptop's reload time here. The return card is unchanged: **no "card v2" yet**.

## Run 15: release/v1 with the palette and Calm colours (Fri evening)

Branch `release/v1` = `main` + palette "Warm Desk, Teal Spark" + Calm colours. Chrome for Testing 157.0.8103.78.
- **Gate (palette commit):** 23 pass, 0 fail. **Gate (with Calm):** 23 pass, 0 fail. Steps 6–8 pass in both: return, card, Resume, first interaction.
- **Palette screenshots** (light, dark, Calm) are generated into `docs-shots/palette/` by `node test/dev/palette-shots.mjs` (not committed). The dashboard and receipt use made-up events.
- **The card is unchanged** (Sidd hasn't signed off), so there's no "card v2 (palette)" line. The badge colours change for both conditions when `release/v1` merges.
- **Review fixes:**
  - `--shadow-tile` restored;
  - Calm also softens the parked and saved colours;
  - the site's old shadow tint replaced;
  - the meadow's middle hill is violet again;
  - the panel's listening dot is still under Calm;
  - the contrast test's spark/reward check also catches raw hex values.
- **Known:** with Calm on, the saturated colours flash briefly before the setting loads. That's accepted for tonight.

## Treatment change: palette badge colours (Fri Nov 20, 9:43 PM ET)

`release/v1` (the "Warm Desk, Teal Spark" palette, Calm colours) merged into `main` at **9:43 PM ET** and tagged `v1.0-rc`. For **both** conditions the toolbar badge colours change: `P` violet, `•` neutral grey, `☾` ink, `✓` teal. The glyphs are unchanged, as are the notification text and the return card (**no "card v2 (palette)"**). A pilot laptop gets this when it pulls and reloads; note each reload time here.

## Run 16: redesign/v3 (Sat Nov 21)

Branch `redesign/v3` at `88e60cb` (the v3 palette, badge colours and extension surface restyle). Chrome for Testing 157.0.8103.78, visible run.
- **Gate: 23 pass, 0 fail, 1 skipped** (the Docs row still needs a Google login in the test profile). Steps 6–8 pass: return after 32 s, card with task, next step and highlight, Resume restores scroll (0 → 1197, saved 1200), first interaction 0.3 s after return.
- **N4 badge:** `P` → `•` → empty, with the same tooltips as before; only the colours changed.
- **N1 shortcuts unchanged:** park-task ⌥P, resume-task ⌥R, toggle-voice ⌥V.
- **What this run does not cover:** the gate drives `test/dev/stub-content.js`, not Sidd's content scripts, so the restyled return card and park overlay were not drawn here. Those were exercised headless with `site-shots` (park, pill, panel, card, Resume with scroll restore).

## Treatment change: card v2 (palette) from Sat Nov 21, 9:38 AM ET

`redesign/v3` (PR #1) merged into `main` at **9:38 AM ET** (14:38 UTC) as `5335a58`. This is **"card v2 (palette)"** for **both** conditions:
- **Return card and park overlay:** teal on black becomes lime on midnight, with the task name on a lime highlighter. Colours only; no behaviour, timing, IDs or event schema changed.
- **Toolbar badge colours:** `P` violet, `•` neutral grey, `☾` midnight, `✓` deep teal. Glyphs, tooltips and notification text are unchanged.

A pilot laptop gets this when it pulls and reloads the extension; note each laptop's reload time here.

**Pilot laptop reloads:**
- (none yet)

## Run 17: redesign/v4 (Sat Nov 21, late morning)

Branch `redesign/v4` (V4 extension restyle: calm pastel tokens, v4 badge colours, restyled card/overlay CSS; no behaviour change). Chrome for Testing 157.0.8103.78, visible run, isolated profile.
- **Gate B: 23 pass, 0 fail, 1 skipped** (Docs row: needs a Google login). Return after 31 s, card with task, next step and highlight; Resume restores scroll (0 → 1197, saved 1200); first interaction 0.3 s after return; Tidy into "Later"; focus loss; worker stop; Chrome restart recovery; Alt+R via the resumeTask message (CDP can't press browser shortcuts); badge `P` → `•` → empty with unchanged tooltips.
- **Which content script:** this harness drives `test/dev/stub-content.js` by design (its dev setup unticks "real content scripts"). Sidd's real `card.js`/`overlay.js` from this branch were exercised separately, headless (Gate A): `PANEL_REF=redesign/v4 CONTENT_REF=redesign/v4 PICKUP_HEADLESS=1 node test/dev/site-shots.mjs` (park overlay with a typed next step, parked pill, panel, return card, Resume with scroll restore: "event pickup tab scroll now 135"), and `palette-shots.mjs` (card and overlay on Sidd's preview page, plus a loud dark page). A real-script run of *this* gate is not available without changing the harness.

## Treatment change: card v3 (V4 visuals) from Sat Nov 21, 11:19 AM ET

`redesign/v4` (PR #4) merged into `main` at **11:19 AM ET** (16:19 UTC) as `49b9655`. **"card v3 (V4 visuals)"** for both conditions: the return card and park overlay move to a near-opaque pearl surface with plum text and a green Resume; badge colours `P` `#5a3cc4`, `•` `#554868`, `☾` `#302545`, `✓` `#2c6b4c` (glyphs and tooltips unchanged). Colour, type and layout only. The pilot closed at 10:00 AM, so no pilot data is affected; logged for traceability of the submitted build and video. Gate run 17 (above) is on this code.

**Laptop reloads:**
- (none yet)

## Run 18: main after the V4 merge (Sat Nov 21)

`main` at `8a675d9` (V4 merged in PR #4, plus the site-only story framing fix). Chrome for Testing 157.0.8103.78, visible run, isolated profile.
- **23 pass, 0 fail, 1 skipped** (Docs row: needs a Google login). Return after 32 s with card, task, next step and highlight; Resume restored scroll 0 → 1713 (saved 1758, within the step's tolerance; run 17 was 1197 of 1200); first interaction 0.3 s after return; Tidy into "Later"; focus loss; worker stop; Chrome restart recovery; Alt+R via the resumeTask message; badge `P` → `•` → empty.
- Same caveat as run 17: this harness drives `test/dev/stub-content.js`; Sidd's real card and overlay were exercised headless (`site-shots.mjs`, `palette-shots.mjs`).

## Run 19: release/v1.0 (Sat Nov 21, ~12:30 PM ET)

Branch `release/v1.0` at `b3e0dfc` (per-platform shortcuts, `getShortcuts`, labels from `chrome.commands`; manifest 1.0.0). Chrome for Testing 157.0.8103.78 on macOS, visible run, isolated profile.
- **Gate: 23 pass, 0 fail, 1 skipped** (Docs row: needs a Google login). Return after 32 s with card, task, next step and highlight; Resume restored scroll 0 → 1197 (saved 1200); first interaction 0.3 s after return; Tidy into "Later"; focus loss; worker stop; Chrome restart recovery; resume via the resumeTask message.
- **N1 shortcuts (fresh install on a Mac):** park-task ⌃⇧P, resume-task ⌃⇧R, toggle-voice ⌃⇧V, wrap-up none. Run 16 on the old manifest showed ⌥P / ⌥R / ⌥V.
- **N4 badge tooltip** now reads "Pickup: away from Drought Essay · ⌃⇧R takes you back" (the key comes from `getShortcuts`).
- Same caveat as runs 17–18: this harness drives `test/dev/stub-content.js`.

**Release smoke (real content scripts):** `scripts/make-release.sh && node test/dev/release-smoke.mjs` on the unzipped `pickup-v1.0.0.zip` (only change: test host_permissions so CDP needn't click the site-access prompt). 13 ok, 0 fail: setup page opens on install; real Save click registers Sidd's content scripts; start task; park overlay with typed next step; leave 12 s; Sidd's real card shows task and next step; Enter restores scroll 0 → 159 (saved 161); popup and setup show ⌃⇧R / ⌃⇧P / ⌃⇧V; **0 console errors**. Screenshots in `docs-shots/release/` (including `chrome://extensions/shortcuts`). `node test/check-integration.mjs --root <clean unzip>`: 0 fail.

## Run 20 (live): the judge's path on the published site and release (Sat Nov 21, ~12:35 PM ET)

`main` at `c182e58`, GitHub Pages site https://marvinridgemt.github.io/Teens-Hack-Houston-Hackathon/ and release `v1.0.0` (`pickup-v1.0.0.zip`, 807,878 bytes, SHA-256 `6423bc585b802b5ed1f32516ddbee4e6b5383ed9e7aab259faca2e1d880ca62f`). Chrome for Testing 157.0.8103.78 on macOS, visible run, brand-new profiles, nothing local: the zip came from the site's Download button. Script: `test/dev/judge-path.mjs`.
- **19 pass, 0 fail.** 1) the live site opens (0 page exceptions); 2) the hero **Download Pickup** button downloads `pickup-v1.0.0.zip` from the latest release, and its size and SHA-256 match; 3) unzip, and `check-integration --root` on it: 0 fail, 39 ok; 4) `chrome://extensions` with Developer mode on shows Pickup 1.0.0; 5) the setup page opens on install, shows ⌃⇧P / ⌃⇧R / ⌃⇧V, and a real Save click registers the content scripts; 6) dashboard **Load sample data** fills it with the sample banner; 7) start task → park with a typed next step → leave 12 s → return: the real card shows task, next step and highlight → Enter resumes, scroll 0 → 160 (saved 162). Popup keys match `getShortcuts`. 0 console errors from the extension and the work page.
- **What is not literally a judge's clicks:** step 4 loads the folder with `--load-extension` (what Load unpacked does; CDP can't drive the native folder picker), and the work and distraction sites are local stand-ins (`essay.test`, `video.test`) added to the unzipped copy's `host_permissions`, because CDP can't click Chrome's site-access prompt. The extension code is the downloaded zip, unchanged otherwise.
- Live site, separately (E4): page, JS, CSS, lazy 3D chunk, fonts and laptop poster all 200 with the right types; at 1440 and 375, with and without reduced motion: 0 console errors, 3D laptop at 1440 and the poster fallback at 375, all 20 in-page anchors resolve, no horizontal scroll, Download goes to the release zip.
- Screenshots: `node test/dev/judge-path.mjs` writes `docs/v4/after/judge-path-*.png` (not committed since the repo cleanup; this run's set is in git history before it).

## Run 21: ux/declutter, v1.0.1 (Sat Nov 21, ~1:50 PM ET)

Branch `ux/declutter` at `9da300d` (setup in three steps, side panel reordered, word keycaps, Pickup's own voice, COOP/COEP + CSP `'wasm-unsafe-eval'`, `tts` permission removed). Chrome for Testing 157.0.8103.78 on macOS (Apple M5 Pro, 18 cores), visible runs, isolated profiles.
- **Gate (`real-chrome-gate.mjs`): 23 pass, 0 fail, 1 skipped** (Docs row: needs a Google login). Stub content scripts, as in runs 17–19.
- **Release smoke on `pickup-v1.0.1.zip` (real setup Save click, Sidd's real content scripts): 14 ok, 0 fail.** Card shows task and next step; Enter restores scroll 0 → 106 (saved 161); popup and setup show keys in words ("Control Shift P"); 0 console errors. One earlier attempt failed at the Save click with an empty status and did not reproduce on two reruns (diagnostics added to that step).
- **Panel check (`panel-check.mjs`): 6 pass.** One earlier run failed P0 because a break opened with signal `idle` (the machine's idle state while nobody touched it); the rerun passed P0.
- **Pickup's voice (`voice-out-check.mjs`): 7 pass, 0 fail.** Talking back is off by default; turning it on loads and warms the bundled model in about 1.7 s; Hear a sample plays both sentences through a running AudioContext; **"Where was I?" with a parked task: first sound 1385 / 1390 / 1404 ms** from the ask (threaded WASM, cross-origin isolated); Esc stops it; **zero network requests left the extension** (CDP Network domain: only chrome-extension:, data:, blob:); a forced load failure turns talking back off, shows "Pickup's voice needs a newer computer. Replies are shown as text." and typing still answers.
- **Measured, not guessed:** int8 model on **WebGPU** stalled (the 2-sentence sample's second sentence took over 60 s; "Where was I?" gave no sound in 60 s), single-thread **WASM** gave 2.78 s, **threaded WASM** 1.39 s. So the panel uses threaded WASM.
- **Anish's Mac:** listening check still to do (time to first sound there not measured yet).

## Run 22 (live): v1.0.1 on the published site and release (Sat Nov 21, ~2:30 PM ET)

`main` at `ca20de6` (PR #5 merged as `b652d19`, then the site's Download link moved to the v1.0.1 file name). Release `v1.0.1`: `pickup-v1.0.1.zip`, 70,352,999 bytes, SHA-256 `1116fbe7a1a5c04e7a046cfbe39c41dd7a3d6b18b116caa996805a21f4f1e590`. Chrome for Testing 157.0.8103.78, brand-new profiles.
- **Release smoke on the zip built from merged `main`: 14 ok, 0 fail** (real Save click, Sidd's real content scripts, card, Enter restores scroll 0 → 160 of 162, keys in words, 0 console errors).
- **Judge's path on the live site (`judge-path.mjs`): 19 ok, 0 fail.** The hero Download button fetches `pickup-v1.0.1.zip` from the latest release and its SHA-256 matches; `check-integration --root` on the unzip: 0 fail; setup, sample data, park → leave → real card → resume; 0 console errors. Same caveats as run 20 (`--load-extension` for Load unpacked; local stand-in sites).
- Between publishing the release and the site deploy (a few minutes), the site's old link to `latest/download/pickup-v1.0.0.zip` would have 404ed; `site.ts` now says to update the file name with every release.

## Run 23: `main` after the cleanup and the v1.0.1 notes (Wed Dec 9, ~11:45 PM ET)

`main` at `c814d89` (PR #6 and PR #10 merged; both are docs, CI and test changes, so the code is v1.0.1 as tagged). Chrome for Testing 157.0.8103.78 on macOS 27.0.1 (Apple M4 Pro, 12 cores), fresh profiles, visible runs.
- **Gate (`real-chrome-gate.mjs`, debug on, force card on): 22 pass, 1 fail, 1 skipped.** Steps 1–10 passed (task group, suggested links, scroll + highlight, park with a next step, one nudge, return card, Enter resumes, first interaction, Tidy into "Later", a 16 s focus break), and so did the engine extras Xa, Xb, Xe, Xf, N1, N2, N2d, N3 and N5. The skip is the Docs row, which needs a Google login in the test profile.
- **The one failure is Xc**, focus lost with the worker stopped before the 1 s check. The engine wrote "focus loss recovered after a worker restart" and then "short absence discarded 7 s": Chrome took the focus back about 7 s after losing it, under the 10 s debug threshold, so no event was written. That is the product behaving as designed; the test's 15 s absence did not hold. The step passed in runs 19–21, so treat it as a flaky test premise, not a lost break. Fix idea, not done: the driver should check at +2 s that Finder is still frontmost and activate it again.
- **Release smoke on the zip built from `main` (`pickup-v1.0.1.zip`, 70,352,999 bytes, 84 files): 14 ok, 0 fail.** Real Save click, Sidd's real content scripts, card on return, Enter restores scroll 0 → 169 (saved 173), keys in words on the popup and the setup page, 0 console errors.
- **Judge's path on the live site and the live release (`judge-path.mjs`): 19 ok, 0 fail.** The hero Download button fetches the zip and its SHA-256 matches; `check-integration --root` on the unzip is 0 fail; Developer mode, Load unpacked, setup, sample data, park → leave → real card → Resume, 0 console errors.
- **Two fixes came out of this run.**
  - `src/pages/setup.js`: the settings read that starts on page load could land after the first Add, and `fillForm()` emptied the list again, so Save answered "Add your work and distraction sites, then click Save and start." with both sites on screen. Fast typing, or any script, can hit this on a first run. The load now leaves the form alone once it has been touched (`touched`). The release smoke and the judge's path both failed at the Save click before this change and both passed after it: the 14/0 and 19/0 above are from the run after the fix, 8 ok / 1 fail from before it.
  - `test/dev/judge-path.mjs`: it now creates the gitignored `docs/v4/after/` folder (a fresh clone does not have it, so the first attempt died on a missing screenshot path), and it scrolls the hero Download button into view before clicking. The capybara above the headline moved that button below the fold, and the old click missed it.
- **Not run: debug off (Run B).** No script supports it. The gate is built around the dev stub with debug on, and the smoke and the judge's path tick Debug and Force card on the setup page. So this entry covers Run A only; the 2-minute threshold with the card unforced is still a manual pass. Adding a real-threshold mode to the release smoke is the next step if the pilot numbers have to hold up.
- **Machine noise, kept for honesty.** An open Chrome window took the focus in two earlier attempts: 8 steps came back INCONCLUSIVE, one attempt failed every step after 1 with "could not focus the test Chrome window", and one with "Cmd-click opened 0 tabs" after the display slept. Only the pass above is counted. That is one machine and one run, which is what the checklist asks of each laptop, not the three laptops the team plan wanted.
- **Manual rows still open:** the right-click menu item (N3), the Google Docs rows, and the keyboard-only and panel Tab-order items in `ACCESSIBILITY.md`.

## Run 24: debug off, the real 2-minute threshold (Wed Dec 9, ~12:05–12:40 AM ET)

`main` at `f2a1ea1` (PR #12 merged: dashboard backup export and import). The zip came from `scripts/make-release.sh` on that tree: 70,355,587 bytes. It is **not** the published v1.0.1 file (70,352,999 bytes), because `main` now carries the backup feature on top of the tag; the published file is unchanged and still matches its own SHA-256.

New in this run: `test/dev/release-smoke.mjs` takes **`PICKUP_REAL=1`**. It then leaves Debug and Force card off, sets the threshold to 2 minutes and the nudge to 5, waits 130 s before the return, and checks the event against what the page shows, so a control return with no card is a pass, not a failure.
- **Release smoke in real mode (`PICKUP_REAL=1`): 14 ok, 0 fail.**
  - Setup saved from a real Save click with `debug: false`, `forceCard: false`, `awayThresholdMs: 120000`.
  - The break departed after 130 s away, with no debug shortcut in the path.
  - The event came back `pickup`, 130 s away, `debug: false`, `cardShown: true`, and the page agreed: one `pickup-ui` host, with the task name and the next step inside it.
  - Resume with Enter restored the scroll 0 → 169 (saved 173), `returnVia: tab`.
  - Popup and setup show the keys in words; 0 console errors.
- **Release smoke in real mode, a second run on the same zip: 14 ok, 0 fail — the control return.**
  - Same zip, same settings through the real Save click (`debug: false`, `forceCard: false`, threshold 120 s), a fresh profile.
  - The break departed after 130 s away. The event came back `control`, 130 s away, `debug: false`, `cardShown: false`, and the page had no `pickup-ui` host, so nothing was drawn over the essay.
  - The Resume step reported "no card on this return (control); Resume is covered in Run A", and the run went on: popup and setup show the keys in words, 0 console errors.
  - So a control return logs its event and shows nothing: no card, no prompt, no false pickup. That is the training arm the pilot compares against.
- **What this does not cover.** The eleven-step gate still runs with debug on, because its badge and event evidence uses the forced card and its waits are built around the 10 s debug threshold. On the checklist this is one machine's Run B for the core loop, not the three-laptop Run B.
