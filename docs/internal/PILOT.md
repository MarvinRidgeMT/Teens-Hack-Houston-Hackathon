# Pilot: what we measured, and what it is worth

The plan asks for the real numbers or a plain "there are none". This is the plain version.

## What we have

- **Sample size: 3.** The three people who built Pickup, on their own laptops, over about one day (Nov 20–21, 2026).
- **Assignment:** the card was shown or skipped at random on each return, so each participant had both conditions. Debug was off for the pilot; the forced-card runs were test runs only and do not belong in the numbers.
- **Metric:** time from coming back to the task to the first real interaction with it (a click, key or scroll), plus the away bucket and whether a card was shown.
- **Where it lives:** the extension's own event log in `chrome.storage.local`, exportable as CSV from the dashboard.

## What it is worth

Nothing that can be called a result. Three builders are not students, one day is not a term, the sample cannot support a comparison between the two conditions, and everyone knew what the card was meant to do. We have not computed an effect and will not put one on the site.

The honest sentence, already in `README.md` and the release notes, is: our pilot is the 3 people who built Pickup, over about a day, with the card shown or not at random on each return. It is a starting point, not proof.

## Rule from here

No number goes on the site, in a release note or in a pitch unless the raw CSV behind it is in the same repo or linked from it, with the date it was exported. If the export is not there, the sentence stays qualitative.

## What would make it evidence

1. Students who did not build it, recruited outside the team.
2. Two weeks or longer, so the novelty wears off.
3. A pre-registered measure and a stated sample size before the first event.
4. The raw export, unfiltered, including the returns where nothing happened.
