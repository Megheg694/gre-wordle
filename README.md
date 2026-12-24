# GRE Wordle

A browser-based vocabulary game that turns GRE definitions into active recall exercises. Players select starting letters, guess words with Wordle-style feedback, and can reveal two letter positions per round.

[Play the live demo](https://megheg694.github.io/gre-wordle/) · [Standalone offline version](standalone.html)

## Run locally

Open `index.html` in a modern browser. No server or backend is required. For a single-file version, open `standalone.html`.

## How it works

- Each round selects a random word matching the chosen initials. The number of attempts equals the word length.
- `script.js` manages input, game state, hints and rendering. `scoreGuess` first reserves exact matches, then counts remaining letters to handle duplicates correctly.
- `dictionary.js` validates guesses offline. Invalid words do not consume attempts.
- `style.css` provides responsive tiles and keyboard styling. `words.js` contains the game vocabulary, with a JSON copy in `words.json`.
- `parse_pdf.py` extracts numbered entries from the supplied two-column Manhattan Prep PDF using pdfplumber. Nonalphabetic entries are skipped and accents normalized for A–Z input. The source contains 995 numbered entries and yields 999 playable forms.

## Verification

Run `npm test` for scoring and vocabulary checks. For browser tests, run `npm install`, `npx playwright install chromium`, and `npm run test:browser`. Browser checks cover input, validation, hints, limits, filtering, wins and resets.

To rebuild vocabulary, install `pdfplumber` and run `python parse_pdf.py PATH_TO_PDF`.

Dictionary data comes from [dwyl/english-words](https://github.com/dwyl/english-words) under the Unlicense. See `DICTIONARY-LICENSE.md`.
