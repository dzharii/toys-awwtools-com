# ChatGPT Browser Performance

An independent desktop guide for Firefox, Chromium / Chrome, Edge and Helium.
Find native changes first, optionally build a configuration, and check the
browser-visible result. This site never applies a setting or connects to ChatGPT.

## Local preview

From the repository root:

```sh
python3 -m http.server --bind 127.0.0.1 --directory docs 8000
```

Open `http://127.0.0.1:8000/public/2026-12-13-chatgpt-browser-performance-guide/`.
No build, runtime package, telemetry or remote asset is needed.

## Development and publishing

The sibling top-level `2026-12-13-chatgpt-browser-performance-guide/` directory
holds source specifications and development checks, outside the Pages tree.
The raw research is a private input, not a public deliverable. Do not stage it
for public distribution without independently reviewing and redacting it.

Change settings, variants and evidence together in `data/`; keep stable slugs
and document compatibility and rollback. Run `npm test` from the development
directory. See its `README.md` for browser, link and evidence checks.

The setting pictograms are original vector drawings in `assets/icons/settings.svg`.
A generated concept sheet informed the visual review; no generated raster
artwork from that sheet or third-party icon pack is shipped. The favicon is
an original SVG, and `assets/social-preview.jpg` is generated artwork converted
from PNG for link previews. It is not loaded by the guide itself.

For manual publication, review the public files and catalog entries, then
commit and push the intended public changes yourself. Use the intended branch
and `/docs` as the GitHub Pages source; the catalog already provides `.nojekyll`.
Verify HTTPS and load the project path on the deployed host. See
[GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
for the owner-managed publishing procedure.
