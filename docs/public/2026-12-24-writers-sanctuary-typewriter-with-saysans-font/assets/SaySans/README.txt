Say Sans, version 6 (early version, American English)

Say Sans shows how English is said, inside ordinary text.
Red shows a sound the spelling hides, grey letters are silent, bold carries the stress.

INSTALL
Mac: double-click SaySans.ttf, then Install.
Windows: right-click SaySans.ttf, then Install.
Then choose "Say Sans" in your app's font menu. Leave room between lines (about 1.7).
Apps without colour font support may show the hints in black, or not at all.
Tested with the Mac text system and the browser engines of Chrome and Safari. Not yet tested in
Word, Google Docs, or on Windows.

ON A WEBSITE
@font-face { font-family: "Say Sans"; src: url(SaySans.woff2) format("woff2"); }
.say { font-family: "Say Sans"; line-height: 1.8; }

LESS HELP
.say { font-variation-settings: "HELP" 60; }
100 is full help, 0 is plain text. Common hints leave first. No letter moves.

LICENCE
Copyright 2026 Adam Miribyan. Free and open source under the SIL Open Font License 1.1: see OFL.txt.
Credits for the pronunciation data are in credits.txt.
