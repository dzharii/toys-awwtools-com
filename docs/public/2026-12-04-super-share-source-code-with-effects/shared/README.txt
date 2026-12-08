Source Folio examples
=====================

One immediately editable reader, 32 comment-authored effects, reader-owned
syntax profiles, scratch authoring, side comments, formatted downloads and clean source copying.
There are no relationship canvases,
hidden code sections, badge objects, tours or companion metadata files.
The detailed publishing guide and effect builder live in ../guide.html.

The seven original source examples retain their clean code after removal of the
former structural presentation markers and trailing-whitespace cleanup. The eighth
source example adds a UI-annotated PowerShell explanation.
The explanations below preserve the useful context from that metadata without
introducing another annotation system.

advent-of-code-2026-day07-part1.ps1
--------------------------------

Problem: https://adventofcode.com/2026/day/7
The supplied PowerShell solution is preserved, with original explanatory
comments and ASCII diagrams. Its large puzzle input is replaced by six invented
constraints; no puzzle prose or personal input is reproduced.

Read top to bottom: sentence-to-equation translation, the shared X/Y augmented
matrix, partial pivoting, normalization, elimination, consistency and uniqueness.
Marker connects the key equations and elimination update; Underline connects
the shared constants and pivot map. Warnings mark the unary-comma array trap,
floating-point tolerance, free columns and contradictions. Nested emphasis on 2
explains the midpoint coefficient; Ribbon marks the final SHOVEL result.

Run with PowerShell 7: pwsh -NoProfile -File advent-of-code-2026-day07-part1.ps1
Expected: SHOVEL = 10 14, four resolved locations and two unresolved locations.
U and V deliberately remain unanchored; their relationship alone is not unique.
Location print order can vary because hashtable enumeration is not ordered.
Native <# ... #> comments retain executable PowerShell. All visual annotations
were applied through the editor UI and the Save download is the shared source.

advent-of-code-2026-day04.c
-------------------------

Two original C solutions are concatenated as separate chapters for comparison.
Compile Part 1 or Part 2 separately, not the whole comparison as one program.
The source links the original problem.

- dirty_eq is not a pure comparison: matching candidate ?b against ab learns a,
  so the candidate becomes ab before the next chunk is checked.
- Part 1 tries every candidate width from 1 to n - 1 and checks later chunks.
  Repeated chunk work has O(n^2) worst-case behavior for one line.
- Part 1's final-line guard reports "buffer too small" for a last line without
  CR/LF even when there was no overflow.
- Part 2 strips CR/LF, reallocates a growing buffer, and appends line fragments.
  The search no longer respects the original line boundaries.
- The search loop is unchanged, but its N now covers the joined file, not one
  line of length L. The same quadratic shape can therefore cover much more data.
- copy[source_len + 1] is a variable-length array on the stack. A whole-file
  copy can exhaust the stack even though the accumulated source is heap-backed.

Read the comparison in this order: candidate-width loop, wildcard mutation,
later-chunk checks, fgets, line-ending removal, realloc/append, final whole-input
search, and the file-sized stack copy. All source is now visible.

flow-story.js
-------------

Read the file once, parse at the boundary, validate records, then aggregate.
Converting raw bytes once keeps later stages from reinterpreting text.
An illustrative input had 12 valid records; this is explanation, not runtime
debugger output. Follow the pipeline in source order without relationship lines.

trick.c
-------

A positive power of two has one set bit. Clearing its lowest set bit produces
zero; for example, 64 satisfies the expression. The explicit zero guard remains
visible along with the bitwise test. There is no fold or spoiler.

async-events.ts
---------------

Returning an unsubscribe function keeps registration and cleanup together,
making leaks easier to avoid. One emitted event visits every current listener.
This is a source explanation, not a measured event trace.

compare.c, signals.js and annday03.js
----------------------------------

These retain supported inline formatting and ordinary source. Removed effect
markers were stripped without changing the displayed clean code. The larger
annotation example still demonstrates additions, warnings, debt and Big arrow.

Authoring and reader behavior
----------------------------

Use paired b/strong, i/em, u, s, mark, font or span tags inside C-style, HTML,
or native PowerShell comments. Only validated pairs are removed from displayed/copied source.
Unknown or unmatched markers stay literal. Typed/pasted markers in an open
editor remain ordinary text. See the guide for the exact 32 effect names and
allowlisted colors/sizes/weights/decorations/cycles.

Syntax profiles remain reader-owned; author formatting and motion have separate
switches. Green comments and yellow TODO markers are preserved in Monochrome.
Custom JSON supports base/category styles, inheritance and literal comment
terms; contrast warnings help identify unreadable combinations. Motion is off
by default and operating-system reduced motion always wins.

The reader loads manifest.txt and UTF-8 source only. No server-side component,
build, upload, execution, debugger, real diff or companion JSON is required.
Copy code includes local edits; Raw source and shared links refer to published
files. New starts a named empty/pasted scratch document; optional explicit import
recognizes existing formatting comments. Copy formatted and Save retain those
comments. Save downloads locally, never uploads. Undo/redo, indentation,
plain-text paste and unsaved-change guards cover text and formatting.
Select text and choose Comment for an anchored side note; cards track edits and
stack without collisions. Save/Copy formatted preserve notes in a native-comment
footer, not a companion file. Clean copying excludes it. Reimport explicitly with
New; stale or invalid metadata stays literal. Notes also participate in history
and unsaved-change guards. Wrap is a reader preference, not a source edit.
Numbers stay in a separate gutter. On narrow screens, use the outer horizontal
scrollbar or Comments in the status bar to reach the side rail without covering code.

Font notices: ../fonts/LICENSE.txt.
Microlight MIT notice: ../MICROLIGHT-LICENSE.txt.
