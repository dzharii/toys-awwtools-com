Source Folio
============

Source Folio publishes a collection of source files that readers can open by
link, explore with a keyboard, and copy as plain text. An author can point out
one expression in a long function and still give readers the complete file to
work with.

How this collection uses it
---------------------------

The Advent of Code Day 4, Part 1 solution is the opening example. Open
?id=day04 to read the original C file. Search for compare.c to see an annotated
comparison loop. Its condition appears in larger type and its false result has
a marker behind it. Copying the example yields ordinary C. The Go parser in
day03.go shows the editor's minimal syntax theme, and signals.js demonstrates
a JavaScript subscription with two highlighted calls.

Publishing a file
-----------------

Put a UTF-8 source file in shared/. Add its ID and relative filename to
manifest.txt, separated by a space. To show when you added it, append a tab
and a date in YYYY-MM-DD format. The file picker lists newer dates first.
An ID gives you a stable link even if you later rename the file.

The formatting guide at guide.html includes a snippet builder. Choose a
preset, enter the code to emphasize, and adjust the typography or animation.
Copy the generated snippet into the shared source file and publish the update.
When a reader opens the file, Source Folio turns matched comment markers into
formatting. Readers can edit the code in their own tab. To keep those edits,
they can use Copy code. Shared links always open the published source.

Technical overview
------------------

index.html contains the editor. guide.html contains the guide and builder.
Both pages load app.js and style.css. The project uses browser JavaScript,
HTML, and CSS and can be served from a GitHub Pages repository subdirectory.
The browser fetches manifest.txt and the selected file from the same site.
Publishing requires only the static files in the distribution.

A tokenizer adapted from Microlight 0.0.7 identifies comments, keywords, and
strings. A separate parser accepts paired formatting markers from a small
allowlist. It records their ranges against plain source text. The editor
builds DOM text nodes and styled spans, and tracks changes to those ranges
as a reader edits. Line numbers and decorations stay outside clipboard text.
The builder previews its output with the same parser and renderer.

The theme uses locally bundled DejaVu Sans Mono, a charcoal background,
mint line numbers, and olive comments. CSS supplies the decorations and
animations and honors the device's reduced-motion preference. Font notices
are in fonts/LICENSE.txt. The Microlight license is in MICROLIGHT-LICENSE.txt.
