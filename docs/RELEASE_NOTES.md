# Pickup — release notes

## Pickup v1.0.1

### What changed

- **Setup is three steps.** The setup page now asks **1 Where do you work?**, then **2 What pulls you away?**, then one **Save and start**. More settings and For testing are folded away.
- **The panel puts your tasks first.** One status line at the top, then Your tasks, then Ask, then Take a break, then Today, then Voice settings.
- **Pickup has its own voice.** Kokoro-82M int8 with the `af_heart` voice is bundled and runs on your device in the panel. Nothing is downloaded. Talking back is off by default. The system voices (`speechSynthesis`, `chrome.tts`) and the `tts` permission are gone.
- **Shortcut keys in words.** Keycaps read in words: Control Shift P on a Mac, Alt P elsewhere. Pickup says "Control" and "Shift", never a symbol.
- **Licence: GPL-3.0-or-later.** The bundled phonemizer includes espeak-ng (GPL-3.0), so Pickup is now GPL-3.0-or-later. v1.0.0 and earlier stay MIT.

### Install

1. Download `pickup-v1.0.1.zip` below and unzip it.
2. Open `chrome://extensions` (Edge: `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and pick the unzipped `pickup-v1.0.1` folder (the one that contains `manifest.json`).

Updating from v1.0.0: remove the old Pickup first, then load v1.0.1. Chrome keeps the old shortcut keys until you do.

The setup page opens: add your work sites and distraction sites, then **Save and start**. Chrome 123 or newer, on Windows, Mac, Linux or ChromeOS (also Edge). Not on phones: mobile browsers don't support extensions.

### Checksum

`pickup-v1.0.1.zip` is 70,352,999 bytes. SHA-256:

```
1116fbe7a1a5c04e7a046cfbe39c41dd7a3d6b18b116caa996805a21f4f1e590
```

Check it with `shasum -a 256 pickup-v1.0.1.zip` (Mac, Linux) or `Get-FileHash pickup-v1.0.1.zip` (Windows PowerShell).

A rebuild of tag `v1.0.1` with `scripts/make-release.sh` gives the same 84 files and the same bytes, but the zip file's own SHA-256 differs, because zip records the time of each file.

### Licence

Pickup is GPL-3.0-or-later from v1.0.1. The corresponding source for each release is this public repository. v1.0.0 and earlier were MIT.

## Pickup v1.0.0

The first release. It installs the same way, from `pickup-v1.0.0.zip` instead of `pickup-v1.0.1.zip`. It was released under MIT.

### What's in it

- **Park before you go.** One key saves your place and, if you like, one line: your next step. Esc skips it; your place is saved either way.
- **The return card.** Come back to the task and a small card shows the task, how long you were away, your next step and the sentence you highlighted. Enter resumes at the same tab and scroll position.
- **Resume from anywhere.** One key takes you back to your task from any tab.
- **Task tab groups.** Each task is a named Chrome tab group; links you open from it are suggested for the group.
- **Tidy, never close.** T on the card folds break tabs into a collapsed "Later" group. Nothing is closed.
- **Drift nudge.** At most one quiet notification per break, and only if you wrote a next step.
- **Your next step, three ways.** Type it when you park, right-click a sentence and choose "Make this my next step", or say it in the panel with voice on.
- **Wrap up, then Start here.** Save your place at night and get one "Start here" reminder the next morning.
- **The Pickup panel.** Ask "where was I?", set a break timer ("back in 10"), see your tasks. Optional push-to-talk voice, recognised on your device.
- **Lecture video.** On resume, a top-level video jumps back 10 seconds and waits, paused.
- **Dashboard.** Your comebacks, the pilot event log, CSV export, Load sample data, and Delete all.

### Checksum

`pickup-v1.0.0.zip` is 807,878 bytes. SHA-256:

```
6423bc585b802b5ed1f32516ddbee4e6b5383ed9e7aab259faca2e1d880ca62f
```

Check it with `shasum -a 256 pickup-v1.0.0.zip` (Mac, Linux) or `Get-FileHash pickup-v1.0.0.zip` (Windows PowerShell).

### Licence

Pickup v1.0.0 was MIT.

## Shortcuts

<!-- shortcuts-table:start (check-integration allows key names inside this table) -->
| What it does | Mac | Windows, Linux, ChromeOS | Without the keyboard |
|---|---|---|---|
| Park before you go | Control Shift P | Alt P | Park in the toolbar popup |
| Back to your task from any tab | Control Shift R | Alt R | Resume in the popup |
| Open the Pickup panel | Control Shift V | Alt V | Open Pickup panel in the popup |
| Wrap up for today | not set | not set | Wrap up in the popup |
| Resume, on the return card | Enter | Enter | Click Resume |
<!-- shortcuts-table:end -->

Change them at `chrome://extensions/shortcuts`; Pickup's pages always show the keys you actually have. If you had an earlier Pickup build installed, Chrome keeps its old keys: remove Pickup and load v1.0.1, or set them there.

## Privacy

Everything stays in `chrome.storage.local`. No account, no servers, no analytics, no network requests. At most 200 characters of a highlight; never the page's text. Voice is off by default and recognised on-device; talking back is off by default too. Delete all removes everything.

## Limits

- Pickup can't see your phone; it only knows what happens in Chrome.
- It can't read Google Docs text, so in Docs it saves your place without a highlight.
- "Time to first interaction" is a stand-in for getting back into work, not a measure of focus.
- Our pilot is the 3 people who built it, over about a day: a starting point, not proof.
