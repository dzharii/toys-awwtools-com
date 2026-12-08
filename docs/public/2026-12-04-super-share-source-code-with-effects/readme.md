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
- Switch between View and Edit. In Edit, select source and open the floating
  Effects picker to search live previews, nest effects, or clear formatting
  from just the selection. Alt+Down opens it on Windows/Linux; Cmd+Shift+E on
  macOS, with Ctrl+Shift+E retained as an alternative. Search, arrow keys and
  Enter work without a mouse; Escape restores source focus and selection.
  Invalid selections show a quiet red explanation instead of opening a picker.
  Text and formatting share undo/redo.
- Start a named local scratch document with New, paste code or begin on an
  empty canvas, and optionally import formatting comments from an earlier
  download. PowerShell uses native `<# ... #>` formatting comments.
- Select a word or passage and choose Comment (Ctrl/Cmd+Alt+M) for a plain-text
  side comment. Anchored cards stack without overlapping, track source edits,
  and support edit/delete/undo. No accounts, author identities or timestamps.
- Toggle Wrap without changing source. Line numbers live in a separate fixed
  gutter, including wrapped rows. On narrow screens, code retains the available
  width; horizontally pan to the comment rail or use Comments in the status bar.
- Copy clean code, copy source with formatting comments, or Save an immediate
  local download. The optional Source drawer previews the exported text.
  Raw source and Share still refer to the published file, never local edits.

There are no hidden code sections, relationship canvases, tours, badge
objects, illustration overlays, or companion metadata files. Editing, plain-text
clipboard handling, indentation, undo/redo, and unsaved-change guards remain.
Formatting-only changes also trigger those guards. Save starts a download and
sets the local saved baseline; copying does not. Local edits are not uploaded or
automatically restored after closing the page.

Refresh/leave protection compares actual text, formatting and comments against
the loaded or last-downloaded document, not the number of editing actions.
Reverting to that content clears the warning; reader preferences do not cause
one. Meaningful unfinished Comment/New drafts and active input-method text are
protected too. Browser-controlled confirmation is not autosave or crash recovery.

Side comments are independent of the 32 effects. Save and Copy formatted include
a versioned, URI-encoded JSON footer inside a native source comment; Copy code
omits it. Anchors may target part of a word or string because this metadata never
splits executable tokens. A source fingerprint and exact anchor quotes reject
stale metadata after external edits; invalid footers remain literal source.
Reopen with New's explicit formatting import. Use reader settings to hide side
comments without deleting them. Deleting all anchored text deletes its note;
undo restores both. Supported export languages match inline formatting.

Inline formatting preserves the existing source-comment format. Select complete
tokens, strings, or comments (including the newline after a line comment).
Unsafe boundaries and unsupported comment languages produce an explanation
without changing the document. Arbitrary substrings inside strings/comments
cannot be exported as formatting comments. Export checks are conservative,
not a language compiler; review downloaded source before executing it.

Open [the detailed guide and effect builder](guide.html) for every supported
tag, style, profile, effect, URL parameter, keyboard action, and publishing rule.
Examples: [signals](index.html?id=signals), [bitwise expression](index.html?id=trick),
[event subscriptions](index.html?id=events), and
[Advent of Code comparison](index.html?id=aoc-day04), plus the
[Day 7 PowerShell walkthrough](index.html?id=aoc-day07), with original ASCII
diagrams, invented sample input, and annotations authored through the editor UI.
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

The range/serialization tests also run without browser dependencies:

```sh
node --test tests/formatting.test.cjs
```

The approved contract is
[spec007](.specs/spec007-2026-12-05.html); the original illustrated review is
[archived as spec006](.specs/spec006-2026-12-05-review.html).
Third-party notices remain in `MICROLIGHT-LICENSE.txt` and `fonts/LICENSE.txt`.
