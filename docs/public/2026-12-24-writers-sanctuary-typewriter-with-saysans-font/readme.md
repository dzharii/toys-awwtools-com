# The Writer's Sanctuary (Say Sans Edition)

The Writer's Sanctuary is a browser-based vintage typewriter for free writing
and guided transcription in an animated winter study, using the
[Say Sans](https://adam.am/saysans/) pronunciation font by Adam Miribyan.

- Write on a mechanical paper surface with configurable margins, carriage
  controls, sounds, weather, and lighting.
- Type with **Say Sans** inline pronunciation hints (red marks show sounds
  hidden by English spelling, grey letters are silent, and bold carries stress),
  rendered as whole lines on the canvas so contextual word shaping stays intact.
- Create or import text and DOCX passages for guided transcription with
  progress, accuracy, spelling, and basic grammar feedback.
- Save manuscripts automatically in the browser, organize them in a local
  tray, copy text, and export plain-text files.
- Track a session and manuscript journal with optional word, time, pace,
  accuracy, and progress measurements.

Open `index.html` in a modern browser and serve the folder over HTTP for the
most consistent browser storage and module behavior. There is no build step or
runtime dependency.

Writing is stored only in the current browser profile. Export text to keep a
separate backup.

## Third-party assets

- **Say Sans** (v6, early version, American English) — copyright 2026 Adam
  Miribyan (<https://adam.am/saysans/>), licensed under the SIL Open Font
  License 1.1 (`assets/SaySans/OFL.txt`). Pronunciation data credits (CMU
  Pronouncing Dictionary, Google Wikipedia Homograph Data, and wordfreq by
  Robyn Speer) are preserved in `assets/SaySans/credits.txt`.
- The bundled Caveat, Cormorant Garamond, and DM Mono fonts retain their SIL
  Open Font License notices in `assets/`.
- The English word list is distributed with the notices in
  `assets/dictionary-license.txt`.
