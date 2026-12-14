# ChatGPT Browser Performance Guide — development

The published site is in
[`../docs/public/2026-12-13-chatgpt-browser-performance-guide/`](../docs/public/2026-12-13-chatgpt-browser-performance-guide/).
No build is needed. This directory holds the canonical `.specs/` input,
development tools and evidence notes; it is outside the `/docs` publishing
tree. The supplied raw research is preserved verbatim and Git-ignored
because it discusses the motivating private investigation. Do not force-add it.

## Preview and check

From the repository root, start a loopback-only server:

```sh
python3 -m http.server --bind 127.0.0.1 --directory docs 8524
```

Open
[`http://127.0.0.1:8524/public/2026-12-13-chatgpt-browser-performance-guide/`](http://127.0.0.1:8524/public/2026-12-13-chatgpt-browser-performance-guide/).
From this development directory, use a supported Node.js version:

```sh
npm test
npm run check:links
npm install
npx playwright install chromium firefox
npm run test:browser
```

`npm test` needs no npm packages. The link checker needs `curl` and network
access; an HTTP success alone does not verify a claim. If using an existing
compatible Playwright installation instead, set `PLAYWRIGHT_MODULE` to its
`playwright/index.js` and skip installation. `GUIDE_URL` overrides the preview
URL for testing an alternative subpath. Set `FIREFOX_EXECUTABLE` for the
optional native Firefox test, and set both `HELIUM_EXECUTABLE` and
`HELIUM_DRIVER` for the optional Helium/ChromeDriver test on Linux. These use
temporary profiles and do not require or modify a signed-in profile.

## Maintain or publish

Edit a setting in the corresponding `data/settings-*.js` module; update the
source register, presets and allowlisted exporters as needed. Check every
applicable view, including any export and rollback. Keep stable IDs; record
unsupported or retired instructions rather than inventing a replacement.
Update the whole canonical specification when approved changes need a new
section revision. See [TEST-REPORT.md](TEST-REPORT.md) for review and gates.

The owner can review, commit and push only the intended files, select the
branch and `/docs` in GitHub Pages settings, then verify HTTPS, the project
subpath and catalog/RSS links. Never stage raw research. There is no
publishing script. The existing catalog supplies `docs/.nojekyll`.
[GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
explains the manual settings.
