# Source Folio

Source Folio is a static source viewer for sharing real, editable code with a
removable presentation layer.

- Keep copied and edited text clean while notes, folds, spoilers, scopes,
  values, illustrations, and data-flow connections render outside the editor
  buffer.
- Route connections through clear margins with a dark halo so crossing effects
  do not obscure the code.
- Choose reading, review, diagram, clean, showcase, or guided views, including
  independent layer and motion controls.
- Use Minimal Typography, Monochrome, Original Color, or a validated custom
  syntax profile without
  changing the author's annotations.
- Author inline with comment directives, or keep longer presentation metadata
  in a same-named `.folio.json` companion.

Open [the formatting guide](guide.html) for the complete syntax, effect gallery,
readability rules, and publishing workflow. Start with
[the data-flow story](index.html?id=flow-story&view=guided),
[the bitwise puzzle](index.html?id=trick&view=showcase), or
[the event example](index.html?id=events&view=showcase). For a longer
side-by-side revision story, open
[the Advent of Code 2026 Day 4 comparison](index.html?id=aoc-day04&view=guided).

## Publish

Serve this directory directly or place it in a GitHub Pages `public/` folder.
Keep `index.html`, `guide.html`, `app.js`, `style.css`, `manifest.txt`, `fonts/`,
and `shared/` together. The application has no build step or runtime dependency.

To add a source file, place UTF-8 content in `shared/` and append an ID and
filename to `manifest.txt`. A trailing tab date (`YYYY-MM-DD`) controls newest
first ordering.

## Test

With `playwright` available, run:

```sh
PLAYWRIGHT_MODULE_PATH=/path/to/playwright node --test tests/*.test.cjs
```

Third-party notices remain in `MICROLIGHT-LICENSE.txt` and `fonts/LICENSE.txt`.
