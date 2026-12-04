# Perilous Pier

An interactive dot-matrix printer for the Advent of Code 2026 Day 4 barcode puzzle. Drop a plain-text manifest with one barcode per line, or use **Run sample job**. The sample prints six barcodes and returns **16** instructions after 60 seconds.

## Run or publish

Open `index.html` directly in a current browser to run it offline. For GitHub Pages, copy `index.html` into a `perilous-pier/` folder inside your existing publishing directory and commit and push. On `toys.awwtools.com`, this places the app at `/perilous-pier/`. Keep the rest of this folder alongside it if you want the editable sources in the same repository.

The committed `index.html` contains the entire app. It works from a subdirectory and needs no server-side code, build step, installation, site configuration, or external assets. The **Puzzle source** link opens Advent of Code.

## Edit and rebuild

Edit the files in `src/`, then run `node build.mjs` with Node.js 18 or newer. The script regenerates `index.html` with the styles, scripts, and JPEG texture embedded. It uses only built-in Node.js modules. Commit the source changes and regenerated HTML together.

`src/solver.js` parses manifests and computes the shortest repeating sequences. `src/scene.js` renders the printer in WebGL with a Canvas 2D fallback. The 128 × 128 grayscale JPEG in `src/assets/` is the printer's surface grain. `src/sound.js` synthesizes the mechanical sounds with Web Audio. Voice announcements use the browser's speech synthesis. If the browser requires a click to play sound, use **Activate printer sound**. **Field manual** includes a sound test and volume control.
