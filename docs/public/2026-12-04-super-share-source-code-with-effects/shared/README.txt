Source Folio examples
=====================

flow-story.js tells a short data-flow story with anchors, a note, an
illustrative value, scopes, connections, a tour, and a restrained light
effect.

trick.c combines a fold, a spoiler, a note, an illustrative value, and a
material effect without hiding the source from Copy code.

async-events.ts keeps longer presentation metadata in
async-events.ts.folio.json. Inline anchors connect source text to an external
note, pulse connection, badge, and ripple effect.

advent-of-code-2026-day04.c concatenates the supplied Part 1 and Part 2 C
solutions as chapters for comparison. Its companion metadata explains the
shared O(n^2) brute-force kernel and the Part 2 change from per-line search to
one realloc-grown input string. The original problem is linked in the file.

The older compare.c, signals.js, and annday03.js files remain useful examples
of the original text-only effect library.

Authoring and safety
--------------------

index.html is the editor. guide.html is the complete authoring reference.
Both load app.js and style.css. The browser fetches manifest.txt and static
files from this shared directory; there is no server-side component.

A tokenizer adapted from Microlight 0.0.7 identifies language structure. A
second parser recognizes paired directives, removes them from the editable
buffer, and tracks ranges through edits. Stable anchors and @folio
declarations create a presentation model for SVG and HTML overlay siblings.
Diagnostics report duplicate or unresolved IDs without blocking source display.

Annotation styles are allowlisted. Source is inserted as text, companion JSON
is limited to presentation definitions, and illustrations are loaded as
isolated images rather than injected SVG markup. Visual animations respect the
device's reduced-motion preference.

Font notices are in ../fonts/LICENSE.txt. Microlight's MIT notice is in
../MICROLIGHT-LICENSE.txt.
