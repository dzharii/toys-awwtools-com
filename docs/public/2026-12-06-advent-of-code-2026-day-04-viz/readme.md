# Perilous Pier | Barcode Workshop

[Play the game](https://toys.awwtools.com/public/2026-12-06-advent-of-code-2026-day-04-viz/) |
[Social preview JPEG](https://toys.awwtools.com/public/2026-12-06-advent-of-code-2026-day-04-viz/perilous-pier-preview.jpg) |
[Advent of Code 2026, Day 4](https://adventofcode.com/2026/day/4)

Repair damaged cargo barcodes at a pixel-art harbor. Slide a wooden stamp,
imprint colored bubbles, and discover the shortest repeating pattern.

- Drag the stamp right, or use **Slide stamp** with a mouse or keyboard.
- Edit 1 to 12 cells using `r`, `o`, `y`, `g`, `b`, `v`, and `?`, or pick each
  cell's color. Letters identify colors without relying on color alone.
- Squashes confirm matches, imprints show memory, and splashes explain clashes.
- Synthesized effects and looping music start after interaction; **Sound off**
  mutes both. Restart and random-puzzle controls provide fresh attempts.

## How the stamp remembers

The barcode is an immutable target. Each candidate stamp width `k` starts with
a mutable copy of the first `k` cells, then advances by `k` cells per group.
A target `?` accepts anything without changing the stamp. An unknown stamp hole
learns a known target color and remembers it for later groups. Equal known
colors match; different known colors clash, discard the attempt, and reload
the original prefix with one additional hole.

The final group can be shorter than the stamp: `k` need not divide the barcode
length. The first width to reach the end is the minimum. Remaining unknown
holes can use any color; the game displays red as one concrete solution.

The default `o??v???y` takes **five instructions**:

| Width | Result |
| --- | --- |
| 1 | Orange survives two unknown cells, then clashes with violet at cell 4. |
| 2 | The second hole learns violet at cell 4, retains it, then clashes with yellow at cell 8. |
| 3 | Orange clashes with violet at cell 4. |
| 4 | The fourth hole clashes with yellow at cell 8. |
| 5 | Only three cells remain; the third hole learns yellow and the stamp succeeds. |

Other acceptance examples: `rgbrgbrgbr` -> 3, `?rv` -> 2,
`??bg?v??` -> 4, `??b?????` -> 1, and `???` -> 1.
Together with the default example, their minima total **16**.

## Static hosting and sharing

Open `index.html` locally or serve this folder with any static HTTP server.
There is no build step, runtime dependency, or external audio download.
CSS, JavaScript, harbor artwork, and audio synthesis are embedded in the page.
Keep `perilous-pier-preview.jpg` beside it: this separate 1200 x 630 JPEG is
used by social crawlers. Canonical, Open Graph, and Twitter image metadata
point to the public HTTPS URLs above.

The visualization follows the supplied C solution's `dirty_eq` and
`compute_min_instructions` behavior. The original input is background
material and is not loaded by the game.
