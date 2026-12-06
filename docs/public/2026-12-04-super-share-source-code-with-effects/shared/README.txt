Source Folio examples
=====================

One immediately editable reader, 32 comment-authored effects, reader-owned
syntax profiles, and clean source copying. There are no relationship canvases,
hidden code sections, note/badge objects, tours or companion metadata.
The detailed publishing guide and effect builder live in ../guide.html.

The seven source examples retain their clean code after removal of the
former structural presentation markers and trailing-whitespace cleanup.
The explanations below preserve the useful context from that metadata without
introducing another annotation system.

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

Use paired b/strong, i/em, u, s, mark, font or span tags inside C-style or HTML
comments. Only validated pairs are removed from displayed/copied source.
Unknown or unmatched markers stay literal. Typed/pasted markers in an open
editor remain ordinary text. See the guide for the exact 32 effect names and
allowlisted colors/sizes/weights/decorations/cycles.

Syntax profiles remain reader-owned; author formatting and motion have separate
switches. Green comments and yellow TODO markers are preserved in Monochrome.
Custom JSON supports base/category styles, inheritance and literal comment
terms; contrast warnings help identify unreadable combinations. Motion is off
by default and operating-system reduced motion always wins.

The reader loads manifest.txt and UTF-8 source only. No server-side component,
build, save/upload, execution, debugger, real diff or companion JSON is required.
Copy code includes local edits; Raw source and shared links refer to published
files. Undo/redo, indentation, plain-text paste and unsaved-change guards remain.

Font notices: ../fonts/LICENSE.txt.
Microlight MIT notice: ../MICROLIGHT-LICENSE.txt.
