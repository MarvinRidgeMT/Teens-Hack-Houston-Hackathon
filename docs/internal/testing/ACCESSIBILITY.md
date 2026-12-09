# Accessibility checklist

One pass per release, on a real Chrome profile. Tick a box only when you saw it.
`npm test` covers the numbers; a person has to cover focus, order and reading.

## 1. Automated evidence (run these first)

- [ ] `npm test` passes. The last run printed **186 contrast checks passed**, covering text, focus rings and badge glyphs, in the light, dark, Calm and Readable themes, and the site's glass backgrounds.
- [ ] `node test/check-integration.mjs` passes: **0 fail, 0 warn, 39 ok** on `main` at `c814d89`. It fails on a hard-coded shortcut label and on any network request, so the keys a person reads always match the keys they have.
- [ ] `node test/pages.test.mjs` (part of `npm test`) passes: an empty Add box shows no error, and a bad entry shows "Type a site like wikipedia.org." next to that field.

## 2. Colour is never the only signal

- [ ] The toolbar badge shows a glyph, not only a colour: `P` parked, `•` away, `☾` wrapped up, `✓` next step saved.
- [ ] The return card and the panel state being away in words ("Away 7 min"), not hue alone.
- [ ] Red is used only for Delete all. Being away is grey or neutral.

## 3. Motion

- [ ] `prefers-reduced-motion` removes the card and overlay motion, the panel's listening dot and the site's transitions.
- [ ] With reduced motion on, the card still appears, Enter still resumes, and nothing needs to animate to be usable.

## 4. Keyboard only (no mouse)

- [ ] On a work page: **Alt+P** → type a next step → **Enter** → toast "Parked".
- [ ] **Ctrl+Tab** to a distraction tab, stay past the threshold.
- [ ] **Alt+R**: the card opens with focus on Resume.
- [ ] **Enter**: back at the same tab and scroll position.
- [ ] On the next return, **Esc** closes the card ("Not now").
- [ ] **Alt+V** opens the panel. Tab reaches Ask, each quick question, the break timer and each task's Resume.
- [ ] Focus is visible at every step, in light and dark.
- [ ] While the card is open, Tab stays inside it and wraps.
- [ ] Every keyboard action also has a button (popup Park, Resume, Open panel; the panel's Ask box; right-click "Make this my next step").

## 5. Readability

- [ ] Readable card: larger text, higher contrast, no glass blur behind text.
- [ ] Calm colours: the low-saturation theme still passes contrast on every surface.
- [ ] Text over the V4 glass backgrounds stays above 4.5:1 at 100% and 200% zoom.
- [ ] The page works at 200% zoom and at 360 px wide without sideways scrolling.

## 6. Known gaps in this file

- No automated Tab-order test exists. The real-Chrome gate presses trusted Enter, T and Esc, but it does not walk the Tab order. Add a `test/dev/keyboard-path.mjs` if this keeps being missed by hand.
- Screen-reader output (VoiceOver on macOS, NVDA on Windows) is not recorded anywhere yet.

Write the result of a pass into `REAL_CHROME_LOG.md` as one line on that run, so this file stays the checklist and the log stays the evidence.
