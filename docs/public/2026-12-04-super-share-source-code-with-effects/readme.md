# Source Folio

Source Folio is a static, immediately editable source reader with a curated
comment-authored formatting library.

- Read in the familiar dark typography: bold keywords/types, italic strings,
  olive comments, yellow TODO markers, and mint line numbers.
- Choose Minimal Typography, Original color, Monochrome, or validated custom
  syntax JSON with literal comment-term customization and contrast warnings.
- Use 32 retained emphasis, review, pointer, print, and playful effects.
  Author formatting and animation can be switched off independently; operating
  system reduced motion takes precedence.
- Copy clean source or share the published file link. Raw source preserves
  authored markers; local edits never alter the published file.

There are no hidden code sections, relationship canvases, tours, note/badge
objects, illustration overlays, or companion metadata files. Editing, plain-text
clipboard handling, indentation, undo/redo, and unsaved-change guards remain.

Open [the detailed guide and effect builder](guide.html) for every supported
tag, style, profile, effect, URL parameter, keyboard action, and publishing rule.
Examples: [signals](index.html?id=signals), [bitwise expression](index.html?id=trick),
[event subscriptions](index.html?id=events), and
[Advent of Code comparison](index.html?id=aoc-day04).
The [shared overview](shared/README.txt) preserves the former examples'
explanations as ordinary text.

## Publish

Serve this directory over HTTP or place it in a GitHub Pages public folder.
Keep `index.html`, `guide.html`, `app.js`, `style.css`, `manifest.txt`, `fonts/`,
`shared/`, and license notices together. There is no build or runtime dependency.

Place UTF-8 source in `shared/` and append an ID and filename to `manifest.txt`.
An optional trailing tab date (`YYYY-MM-DD`) controls newest-first ordering.
Use `?id=signals` and optional `&line=12` for published links. Legacy view
parameters resolve to the one Reader; `view=clean` disables author formatting.

## Test

With a compatible `playwright` module available:

```sh
PLAYWRIGHT_MODULE_PATH=/path/to/playwright node --test tests/*.test.cjs
```

The approved contract is
[spec007](.specs/spec007-2026-12-05.html); the original illustrated review is
[archived as spec006](.specs/spec006-2026-12-05-review.html).
Third-party notices remain in `MICROLIGHT-LICENSE.txt` and `fonts/LICENSE.txt`.
