# Validation and known limits — 2026-12-13

## Website verification

- Files were served under the actual nested Toys project path on local HTTP,
  not via `file:` or a server-side rewrite. The 4 browsers × 3 desktop targets,
  fragment precedence, history, search, disclosures, preset conflicts, opt-in,
  partial output, download bytes, clipboard success and fallback, keyboard
  focus, JS-disabled fallback and 320px forced-colors reflow were tested with
  Playwright Firefox 152.0.4 and Chromium 151.0.7922.10 on Linux. The 320px
  test approximates desktop 400% reflow; it is not a manual zoom audit.
  Final result: five unit tests, 14 browser scenarios and two native
  configuration checks passed.
- The existing headed ephemeral Firefox was tested in a separate local tab:
  all 12 views, search, exact `user.js`, lazy SVG, external directory and the
  reduced-motion verdict. The ChatGPT tab was not navigated or refreshed.
  At 1280 × 858 the second recommendation ended at y=444; the automated
  1366 × 768 runs also placed at least two actions above the fold.
- Asset upper bound: 121,570 bytes uncompressed and 45,119 bytes gzip
  summed per file across 28 runtime assets, including optional content.
  Python's preview server does not gzip response bodies. The gzip number
  is a size estimate, not a claim about host response encoding.
  The desktop runs checked first-party-only requests, fewer than 1,500
  initial DOM elements, LCP below 1.5 seconds where reported, no new requests
  while idle, and Chromium CLS at or below 0.05. Firefox did not expose CLS
  or Long Tasks entries in this check. The final run observed 439 initial
  elements and 245 ms LCP on Firefox, and 377 elements, 104 ms LCP, zero
  CLS and zero observed long tasks on Chromium. These are local engineering
  checks, not a broad benchmark or a claim about power use.
- The full catalog had 163 matching index and RSS items. RSS parsed and dates,
  titles, links and descriptions matched; 16 older missing catalog targets
  also occur in the unchanged baseline and were not edited. The new project's
  local links and assets resolved. All unique public links in the source
  register, project directory and main page passed the development HTTP check.

## Evidence and native configuration

The 50-entry source register identifies claims and provenance; 29 catalogue
entries were reviewed and non-equivalent platform options were kept separate.
One primary source can establish an exact internal code path, but cannot
establish an energy saving. Most preference branches do not have ten
independent validations. Visible evidence labels and version notes describe
the actual level of support. In particular:

| Mechanism | Evidence and limit |
| --- | --- |
| OS/browser motion | MDN, Mozilla configuration, Chromium graphics code and local native Linux probes. Firefox ESR 153.8.0 imported the generated preference and returned false → true → false with a controlled baseline and reset. Helium 0.22.5.1 with matching driver and Chromium 158.0.8127.88 returned false without and true with the generated switch. Neither test proves a site always honors it. |
| Frame cadence | Firefox refresh-driver implementation, Mozilla timing docs, platform bugs and MDN callbacks; Helium FPS override pinned to the upstream 0.22.5 release. No Linux display-backend, battery activation or power validation of the caps. Both rates are opt-in. No fingerprinting or vsync override is exported. |
| Media and background | Mozilla preference defaults/help, Chrome performance/policy docs and Edge performance/policy docs. Verified types, platform notes and mappings; not a per-device measurement of tab unloading, sleep, acceleration, autoplay or battery state. On Linux Firefox's current automatic low-memory default differs from Windows/macOS. |
| Managed policy | Official schemas and supported paths; generated JSON and selected values checked. No system policy was installed. Edge policy availability is not inferred from Linux UI availability. |
| Application experiments | Browser API documentation plus primary project source. Butter's stated release and benchmark conditions are attributed; no third-party extension was installed or tested with a signed-in account. |

Betterfox, Arkenfox, Stylus, Butter and ChatGPT Virtualiser were included
with upstream documentation and caveats. The remaining candidate directory
entries in K00 (low-resource Firefox gist, longchat-perf, GPT-Cleaner, Light
Session, GPTlagfixer, GPT Performance Optimizer, ChatGPT Lag Fixer, GPT Local
Speed Booster and ChatGPT Conversation Pruner) remain an editorial backlog
pending behavior, permissions and maintenance review. No whole profile is
recommended for import.

## Editorial review and responsive follow-up

- Compared the specification and the archived research with the actual guide.
  Two ChatGPT review passes informed, but did not decide, the changes.
  Kept the existing content depth, progressive disclosure, desktop layout and
  specified preset names. Added no decorative illustrations and did not turn
  research-only proposals into safe defaults.
- Distinguished Firefox's Linux runtime test from shared-source evidence on
  Windows and macOS, and reduced-motion benefit from the control's scope.
  Firefox graphics rollback now restores the recorded starting configuration.
  Chrome Memory Saver modes and the managed examples are qualified by build;
  Memory Saver must be enabled for the managed savings level to take effect.
  Foreground-compatible checks precede background savings. Existing advanced
  and troubleshooting disclosures now cover cache, extensions and timer
  throttling more explicitly.
- In the headed Firefox preview with Helium selected, the first action ended
  at **590 px instead of 711 px** at 320 × 667, and **590 px instead of 641 px**
  at 375 × 820. The desktop actions still ended at **353/413 px** at
  1366 × 768. The same illustration uses a compact SVG with larger rendered
  labels on narrow screens; its caption distinguishes callbacks from displayed
  frames. No horizontal overflow was observed at the tested widths.
- Six unit tests and all 16 Playwright scenarios passed after the review,
  including first-action visibility for all four Linux views at 320 px,
  keyboard access to environment reset, the responsive diagram and Chromium
  layout-shift checks. The two native Linux motion checks passed during the
  review; exported preference and switch values were unchanged. Final asset
  upper bound: 125,886 bytes uncompressed and 46,574 bytes gzip-estimated across
  29 runtime assets. These checks are not substitutes for the gates below.

## Browser settings shortcuts

- Real clicks from the loopback guide did not navigate to the tested Firefox,
  Chromium or Helium internal pages. The guide therefore copies addresses
  rather than linking to them or attempting navigation. The exact Firefox
  motion preference is separately copyable. Windows Visual effects uses the
  Microsoft-documented Windows Run URI, not an automatic OS app launch.
- Browser-controlled loads in Helium placed both published flag targets near
  the top of the flags page. No flag was changed. Chromium Settings search is
  supported by upstream source, but the full Settings WebUI was not validated
  in the headless probe, and Edge routes were checked against Microsoft docs,
  not a native Edge build. Firefox source and Mozilla bug 1501450 do not
  support relying on a prefilled `about:config` search.
- In Playwright Firefox and Chromium, a clicked text fragment on the guide
  found matching text and scrolled to it, opening the containing disclosure.
  That does not grant access to an internal page or fill its search field.
  Guide links use stable setting IDs instead of matching localized wording.
- Six unit tests and 18 Playwright scenarios passed on the existing port
  3000 preview, including keyboard activation, clipboard fallback and no
  navigation. Native motion configuration was unchanged and not rerun. The
  HTTP link checker received 429 for Apple's motion guide, whose indexed
  official text confirmed the current menu path.

## Setting pictograms

- Compared outline, solid, and outline-with-accent treatments in a generated
  concept sheet. Used a single original SVG sprite with 17 symbols for
  29 settings: related versions reuse their symbol. The sprite is 2,748 bytes
  uncompressed (849 bytes gzip-estimated); no raster artwork is shipped.
- A review of three real guide screenshots identified a heartbeat ambiguity
  in the first reduced-motion glyph and an add-window cue on background apps.
  Replaced these with slashed motion trails and a minus in layered windows.
  Kept the monitor, sleeping tab and battery distinct, and kept the numbered
  recommendations icon-free. Screenshot review is not a recognition study.
- Icon coverage is validated against the catalogue. Browser tests check that
  glyphs render in forced colors without changing heading names, keyboard
  focus, or 320px reflow. The visible text still carries every instruction.

## Plain-language settings copy

- Compared symptom-first and effect-first copy for six settings, then reviewed
  the other 23 against the same pattern. All 29 catalogue summaries now lead
  with a recognizable problem or practical effect, say what users may notice,
  and give a relevant limit or downside. Exact controls, values, evidence,
  verification and rollback still belong in the expanded instructions.
- Profile choices now describe both the effect and the trade-off. Refresh
  controls describe both the visual effect and the applicable prerequisite or
  limitation through their accessible help. No settings, presets or export
  values were changed.
- All 29 shared summaries are 26 to 39 words. At 1366 × 768, both of the first
  two recommendation links remained in view for all four Linux browser views;
  at 320 × 667, the first link remained visible with no horizontal overflow.
  Editorial review is not a substitute for human comprehension testing.

## Social preview and favicon

- The generated preview was converted to a 1200 × 630 JPEG (77,366 bytes).
  Its browser-and-battery motif is also used in the original SVG favicon.
  Page, Open Graph, catalog and RSS descriptions match.
- Both images decoded in the headed Firefox preview tab. The regular page
  load did not request the JPEG; Firefox and Chromium cold-load tests now
  guard this. Public link previews were not tested because the guide was
  not published.

## Outstanding release gates

- No panel of five desktop users was available. The C00 TFAI, TSA and
  completion targets are unmeasured. Recruit at least five participants,
  record browser/OS, elapsed time, correctness, navigation errors and excluded
  restart delays. Do not substitute automated timing for human outcomes.
- Review with actual Windows/macOS devices, a screen reader and 200%/400%
  browser zoom. Edge UA fixtures validate selection, not the Edge browser or
  its menus. Native Linux Firefox and Helium tests do not establish policy
  application, device-specific throttling or power savings.
- Recheck browser menu availability, preference application, platform-specific
  managed deployment, and rollback in disposable profiles on each supported
  build before claiming complete native coverage. Leave undocumented features
  off and never copy browser data or install a policy to run website tests.
