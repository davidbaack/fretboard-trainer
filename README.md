# Fretboard Trainer

A lightweight, adaptive guitar fretboard memorization app for standard six-string tuning (E2–A2–D3–G3–B3–E4), frets 0–24. The goal is rapid, bidirectional recall rather than counting frets or reconstructing scale shapes.

## Start practicing

Open `index.html` in a normal desktop browser for the dependency-free trainer. For the best experience (persistent origin storage, microphone access, offline installation), serve it locally:

```sh
npm run serve
```

Visit http://localhost:8000. Node 18+ and Python 3 are used for development only; the deployed app is plain HTML/CSS/JavaScript, with no libraries, backend, account or API key.

## Features

- **Identify:** name the highlighted fret position.
- **Locate:** tap a matching note on a requested string. Equivalent positions in the selected range are accepted; credit goes to the chosen position.
- **Find every occurrence:** select all matching positions across active strings, then submit.
- **Octaves:** find a note exactly twelve semitones above or below the starting pitch.
- **Mental fretboard:** answer a string/fret prompt without the diagram.
- **Play on guitar:** optional microphone pitch-class recognition, using local autocorrelation; single notes only.
- Seven guided stages, configurable strings, fret range, natural/accidental notes, exercise selection, and session lengths (10/20/40 questions or unlimited).
- Per-position, per-skill review history; a mastery heatmap, per-note breakdown and session history.
- Interactive reference fretboard, note playback, keyboard input, and sharp/flat spelling.
- Browser-local storage, JSON export/import for practice history, offline service worker and web app manifest when hosted securely.

## Mastery and scheduling

Each position/skill pair has an independent history. The default quick-recall target is 2.5 seconds. Three consecutive correct responses within the target earn mastery. A miss resets the streak; a slow answer is still correct but resets the fast streak. Fast streaks increase the review interval (from a minute to weeks), and questions are sampled with higher weights for missed, unseen, or due items. Mastery is not a clinical or validated learning score. The curriculum recommends moving forward when 85% of the relevant skill-position pairs are mastered; earlier stages remain available. The combined heatmap uses the lower of identification and location mastery. Multi-position exercises contribute individual position reviews; the session-level score counts whole questions.

## Development

```sh
npm test
npm run build
```

- `src/engine.js` — pure music theory, question generation, scheduler, scoring, pitch detection.
- `src/app.js` — views, practice flow, browser storage, audio and interactions.
- `src/style.css`, `src/template.html` — responsive UI and document shell.
- `build.js` — assembles the self-contained, deployable `index.html` (commit regenerated output).
- `tests/engine.test.js` — Node built-in unit tests; no npm install required.
- `manifest.webmanifest`, `icons/`, `sw.js` — optional installable/offline experience on HTTPS or localhost.

## Deployment

This repository contains the complete static app, including prebuilt `index.html`. To host via GitHub Pages, open **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/(root)`, and save. GitHub Pages availability for private repositories depends on the GitHub plan. A Pages site can be publicly accessible even when its source repository is private. Alternatively, connect this private repository to a static host and deploy the root directory without a build command. The app requires HTTPS for microphone access and offline installation. On iPhone, open the deployed URL in Safari and choose Share → Add to Home Screen. Do not make the repository public unless you intend to.

## Limitations / validation

This is a first version, not a hosted production deployment. The engine has automated tests; the UI was exercised in a headless Chromium document with a localStorage test stub because this environment blocked direct URL/file navigation. Live guitar microphone accuracy, installed PWA behavior, offline caching, real browser-origin persistence and Safari/iOS behavior have not been end-to-end verified. Pitch recognition cannot determine which string/fret produced a note; background noise, alternate tunings and polyphonic sounds can reduce accuracy. Browser data is device/origin-specific, and some private browsing modes may clear or block it. Export backups periodically. Real-time countdown sessions, interval/chord/scale drills, alternative tunings and cross-device sync are future enhancements.
