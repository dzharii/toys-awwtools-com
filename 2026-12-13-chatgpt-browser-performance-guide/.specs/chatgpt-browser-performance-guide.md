# **ChatGPT Browser Performance Guide**

**Product and implementation specification**

Status: Initial specification\
Date: 2026-12-13\
Canonical repository path: `.specs/chatgpt-browser-performance-guide.md`

## **A00 | Purpose, motivation and product objective**

ChatGPT runs as a complex interactive web application. Long conversations, lengthy streamed responses, rich Markdown, code blocks, tables, animation, automatic scrolling and other frontend features can place significant demands on browser resources. On some systems, the result is high CPU utilization, increased energy consumption, fan noise, delayed input, uneven scrolling or temporary stalls. The severity depends on the browser, operating system, hardware, conversation, application version and enabled features.

The product is a public, independent, browser-specific guide to reducing those costs. It combines a concise reference, actionable configuration instructions, evidence, and small in-page tools that prepare configuration files and commands. It is not a benchmark leaderboard, a browser installer, a replacement ChatGPT client or an official OpenAI product.

The guide must distinguish work that is actually eliminated from work that is deferred, moved to another processor or restricted by scheduling. Reduced animation, a lower frame rate, fewer background tasks and fewer application updates are different mechanisms. A reduction in CPU utilization is not by itself proof of lower energy use or improved responsiveness. Browser settings cannot be presented as a universal repair for ChatGPT's application-level rendering or conversation-indexing costs.

**Primary objective: minimize the time from opening the guide to identifying and correctly applying a useful setting for the user's browser, operating system and performance problem.** Completeness is important, but it must not delay discovery of the first useful action. The site is a solution-oriented reference, not a long article that readers must read from beginning to end.

The user should be able to arrive, recognize their environment, identify what to change, understand the principal trade-off, apply the change and verify it. Advanced readers should be able to inspect exact preference names, source code, compatibility, automation and evidence without leaving the relevant setting.

## **B00 | Scope and release boundaries**

The initial release supports desktop Firefox, Chromium/Google Chrome, Microsoft Edge and Helium. Platform variants are Linux, Windows and macOS. A browser/platform combination is supported only to the extent that its individual instructions have been verified. Do not manufacture equivalent settings for unsupported combinations. Mobile and ChromeOS visitors may read the guide but receive an explicit desktop-scope notice and a manual desktop target selector.

In scope: native browser settings; operating-system reduced motion; browser preferences, flags and managed policies; isolated profiles; ChatGPT-specific styling and supported automation; documented third-party extensions and repositories; verification, rollback, and carefully separated experimental techniques. General browser resource savings remain relevant but must be distinguished from improvements to an actively streaming ChatGPT tab.

The deliverable is a complete, organized static HTML/CSS/JavaScript website. The repository owner publishes it manually to GitHub Pages. No server, account system, database, browser extension installation service, telemetry, automatic browser modification, remote command execution, automatic deployment, repository push or GitHub Pages configuration is authorized by this specification.

The implementation must not include the motivating user's private conversation, profiler archives, identifiers, local paths, transcripts, or private links. Generalize the problem and use public, independently checkable evidence. Public reproduction examples must be synthetic or properly authorized.

## **C00 | Success metrics and information architecture**

The primary metric is **time to first correct actionable instruction (TFAI)**: elapsed time from arrival until the visitor identifies an applicable setting, its required value and where to change it. A complementary metric, time to successful application (TSA), ends when the visitor applies and verifies the selected change. These are usability metrics, not analytics to be collected from production visitors.

Use moderated or local usability tests with at least five representative desktop users and record browser/platform, task, elapsed time, correct completion and navigation errors.

Initial acceptance targets:

| Metric                                                                              | Target              |
| ----------------------------------------------------------------------------------- | ------------------- |
| Median TFAI for a common setting                                                    | ≤ 15 seconds        |
| Median TFAI for an advanced setting or automation route                             | ≤ 45 seconds        |
| Correct identification of applicable instructions                                   | ≥ 90% of test tasks |
| Successful application and verification of a safe native setting within two minutes | ≥ 80% of test tasks |

Exclude browser download, restart and OS-imposed delays from the two-minute target. Report excluded delays and sample size. These are design targets, not established measurements. Revise based on actual testing.

Every page follows a solution-first hierarchy: environment selection; immediate recommended changes; complete settings catalogue; profile builder; advanced ChatGPT-specific techniques; external projects and references. In-page navigation links permit jumping directly to any section. Do not put a lengthy motivation, legal statement, tutorial, welcome screen, modal, onboarding or marketing banner before the recommended actions.

The primary navigation labels are:

- Start here
- Settings
- Build a profile
- ChatGPT-specific
- External projects
- Verify & troubleshoot

Shared explanations are linked or shown in a short contextual disclosure rather than duplicated in full on every browser tab. All useful information remains available without selecting a profile or answering questions.

## **D00 | Page composition and layout**

Use a single content-oriented page, not a dashboard. On desktop the principal reading column and interactive content must occupy the majority of available width. Browser navigation is horizontal across the top, followed immediately by platform selection. No persistent advertising, decorative hero, left-side application navigation, dashboard charts, or promotional sections.

At a 1440px viewport, use a centered shell with a maximum width of 1248px and 32px horizontal padding. Below the environment controls, use a 208px optional left table of contents, a 32px gap, and the remaining space for the main content.

The table of contents is a lightweight anchor list, not a second browser selector. Prose within the main area has a maximum comfortable reading width of approximately 76 characters; code, comparison tables and the profile builder may use the full main width.

At widths below 1100px the table of contents becomes a native disclosure above the content. Below 720px, use 16px padding and a single column.

### **Desktop composition**

```
+-----------------------------------------------------------------------+
| ChatGPT Browser Performance                 About       Copy page link |
| Reduce CPU usage, animation and browser overhead.                     |
|                                                                       |
| [ Firefox ] [ Chromium / Chrome ] [ Edge ] [ Helium ]                 |
| Platform: [ Linux ] [ Windows ] [ macOS ]   Detected / Selected         |
+-----------------------------------------------------------------------+
| On this page       Firefox on Linux                                  |
| Start here         Start here                                         |
| Settings           1. Reduce motion              On     [How to apply] |
| Build a profile    2. Limit rendering cadence    30 Hz  [How to apply] |
| ChatGPT-specific   3. Keep graphics acceleration On     [How to check] |
| External projects  [View all settings]          [Build a profile]    |
| Verify             -------------------------------------------------  |
|                    Settings                                          |
|                    [Find a setting...] [All] [Active tab] [Advanced]  |
|                    Motion and rendering                              |
|                    Setting / value / effect / instructions / sources |
|                    ...                                               |
|                    Build a profile                                   |
|                    ...                                               |
+-----------------------------------------------------------------------+
```

The figure is structural, not a requirement to duplicate the exact example settings or show unverified values.

The active browser heading must include its name and platform. The header is compact, with a single sentence of explanation. Browser tabs and platform controls may be sticky as one compact bar only if the combined sticky height is ≤ 112px and does not obscure focused elements or fragment targets. On small screens, do not use a sticky bar that consumes substantial reading space.

The first viewport at 1366 × 768 must show the active environment, the `Start here` section and at least two actionable recommendations without scrolling.

Every start recommendation has a value or concrete action and a link to its full instructions. Show two to four high-value recommendations, not an exhaustive checklist. Make the order browser/platform-specific and evidence-driven.

## **E00 | Visual design, typography and illustrations**

The visual identity is a calm, light, technical reference. Use the browser's system UI font stack; do not load remote fonts.

### **Typography**

| Element                           | Specification               |
| --------------------------------- | --------------------------- |
| Body text                         | 16px                        |
| Body line height                  | 1.6                         |
| Page title                        | 26-30px                     |
| Section headings                  | 22-24px                     |
| Setting headings                  | 17-19px                     |
| Secondary labels                  | 13-14px                     |
| Commands and configuration values | 14px monospace              |
| Code line height                  | 1.5                         |
| Body font weight                  | 400                         |
| Emphasis font weight              | 600-650                     |
| Prose width                       | Approximately 76 characters |

Avoid all-caps headings, thin body fonts and unnecessarily large headlines.

Use an 8px spacing scale: 8px between related elements, 16px inside setting sections, 24px between setting groups, and 40px between major sections.

Prefer white surfaces, subtle borders, generous whitespace, and 6-8px corner radii. Avoid shadows, gradients, glass effects, animated backgrounds, large rounded cards and decorative icon collections.

### **Color system**

| Token          | Value     |
| -------------- | --------- |
| Text           | `#20242B` |
| Secondary text | `#555E6A` |
| Surface        | `#FFFFFF` |
| Neutral border | `#DDE2E8` |

Browser-specific themes:

| Browser  | Background tint | Accent    |
| -------- | --------------- | --------- |
| Firefox  | `#FFF8F3`       | `#A34217` |
| Chromium | `#F4F8FE`       | `#1D4E89` |
| Edge     | `#F2FAF8`       | `#14685B` |
| Helium   | `#F7F6FB`       | `#5F4A91` |

Firefox

Motion and rendering

Reduce unnecessary browser work.

Configuration instructions

Chromium / Chrome

Motion and rendering

Reduce unnecessary browser work.

Configuration instructions

Microsoft Edge

Motion and rendering

Reduce unnecessary browser work.

Configuration instructions

Helium

Motion and rendering

Reduce unnecessary browser work.

Configuration instructions

Illustration of the intended restrained browser-specific color treatment.

Use the tint only on the page background and restrained environment accents; keep the reading surface mostly white. Active browser tabs have a visible selected border and text, not color alone. Links are recognizable and underlined in prose. Keyboard focus is a clearly visible outline. Warnings have text labels, not merely colored badges. A dark mode is optional for a later release; native forced colors must work now.

### **Browser logos**

Use a small, approximately 22px browser logo alongside each browser name. Store assets locally and document their license, attribution and trademark provenance.

Do not imply endorsement. If a logo cannot be lawfully reused, show the browser name with a neutral icon until an appropriate asset is available.

### **Illustrations**

Illustrations must clarify an action: annotated settings screenshots, small diagrams showing rendering versus application publication, or a static explanation of frame intervals.

Prefer simple SVG line illustrations with accessible descriptions. Screenshots must identify browser, platform and version or review date; redact personal data; never be the only instructions.

Lazy-load below-the-fold raster images, specify dimensions and keep assets compressed. No animated demonstrations, video embeds, stock photos or large hero imagery.

The site should demonstrate the same resource-conscious design it advocates.

## **F00 | Environment detection and browser/platform navigation**

The four top-level browser tabs use these stable identifiers and labels:

| Identifier | Visible label     |
| ---------- | ----------------- |
| `firefox`  | Firefox           |
| `chromium` | Chromium / Chrome |
| `edge`     | Microsoft Edge    |
| `helium`   | Helium            |

Platform identifiers:

| Identifier | Visible label |
| ---------- | ------------- |
| `linux`    | Linux         |
| `windows`  | Windows       |
| `macos`    | macOS         |

Browser and OS selection must always be visible and manually changeable. Selecting an alternative environment changes documentation, not the visitor's actual browser settings.

On an unqualified URL, resolve the environment locally using available low-entropy `navigator.userAgentData.brands`, `platform` and `mobile`, then conservative `navigator.userAgent` token matching.

Check mobile and ChromeOS before Linux, and specific desktop browser identities such as Edge before generic Chromium tokens. Recognize Firefox and positively identified Chromium-family browsers.

Do not request high-entropy hints, fingerprint the visitor, probe installed software, or infer distro or browser package from uncertain signals. Browser detection is a convenience, never a prerequisite for reading.

### **Helium detection limitation**

Helium's upstream implementation deliberately advertises the Google Chrome UA brand. Therefore, a generic Chromium/Chrome identification cannot reliably distinguish Helium.

Do not invent detection heuristics based on timing, installed fonts, extensions or undocumented global objects.

Select the Chromium tab and display a brief contextual note:

> Using Helium? Select the Helium tab for its additional settings.

Use an explicit Helium signal only if documented and verified in a supported release.

### **Environment selection status**

The environment indicator reads `Detected` for high-confidence detection, `Selected` for URL/manual selections, or `Choose your environment` when detection is insufficient.

For an unknown browser, use Firefox as a visible documentation preview; do not label it detected or recommend applying its settings until the visitor chooses or confirms a target.

For an unknown or mobile OS, use a Linux documentation preview with a desktop-scope notice and require an explicit OS choice before generating commands.

Safari and other unsupported browsers must not be mislabeled as Chromium.

A browser switch retains the selected OS. An OS switch retains the selected browser. If no verified instructions exist for a combination, show a short availability message and alternatives; do not silently change either selection.

The guide may show browser-wide instructions that are valid on the selected OS even when platform-specific automation is unavailable.

### **Technical references**

| Resource                                                                                                                                        | Description                                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| [MDN browser detection](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Browser_detection_using_the_user_agent?utm_source=chatgpt.com) | Explains browser detection pitfalls and alternatives. |
| [MDN User-Agent Client Hints](https://developer.mozilla.org/en-US/docs/Web/API/User-Agent_Client_Hints_API?utm_source=chatgpt.com)              | Describes the relevant browser identification API.    |
| [Microsoft Edge detection guidance](https://learn.microsoft.com/en-us/microsoft-edge/web-platform/user-agent-guidance?utm_source=chatgpt.com)   | Documents Edge browser identifiers.                   |
| [Helium UA brand patch](https://github.com/imputnet/helium/blob/main/patches/helium/core/spoof-chrome-ua-brand.patch?utm_source=chatgpt.com)    | Demonstrates the compatibility spoof.                 |

## **G00 | Shareable URL state and navigation behavior**

Use the URL fragment as the canonical shareable state. The GitHub Pages path never changes during interaction.

Example URLs, relative to the site root:

```
./

./#browser=firefox&os=linux

./#browser=edge&os=windows

./#browser=edge&os=windows&section=settings&setting=reduced-motion

./#browser=helium&os=linux&section=profile&preset=aggressive

./#browser=firefox&os=macos&section=chatgpt
```

### **URL schema**

Canonical parameter order:

```
browser
os
section
setting
preset
options
```

| Parameter | Required                       | Meaning                            |
| --------- | ------------------------------ | ---------------------------------- |
| `browser` | For explicit environment links | Browser identifier                 |
| `os`      | For explicit environment links | Operating system identifier        |
| `section` | No                             | Target content section             |
| `setting` | No                             | Specific catalogue entry           |
| `preset`  | No                             | Selected configuration preset      |
| `options` | No                             | Explicit custom profile option IDs |

Section identifiers:

| Identifier | Section               |
| ---------- | --------------------- |
| `start`    | Start here            |
| `settings` | Settings              |
| `profile`  | Build a profile       |
| `chatgpt`  | ChatGPT-specific      |
| `projects` | External projects     |
| `verify`   | Verify & troubleshoot |

`setting` is a stable catalogue identifier. `preset` is a supported profile identifier.

`options` is an optional, sorted, comma-separated list of validated option IDs representing the full custom selection, not a list of changes to a preset. The preset is `custom` when options is used.

No arbitrary executable text, file paths, secrets, profile directories or private data may enter the fragment.

### **State resolution**

State precedence is:

1. Explicit valid URL value.
2. Best-effort local detection.
3. Disclosed preview default.

An explicit URL browser and OS override the visitor's actual environment, including when a Linux/Firefox link is opened on Windows/Edge.

Validate parameters independently. Ignore unknown or invalid values and use the documented fallback. The first occurrence of a duplicate parameter wins.

An invalid setting ID must not prevent the rest of the page from loading. Display a small inline notice for an invalid target or unsupported combination; never redirect away.

### **Navigation behavior**

The bare URL remains bare on initial detection, so it can be shared as an adaptive entry point.

A manual browser/OS change commits both resolved target values to the fragment.

`Copy page link` always produces the explicit current browser and OS and the current section/setting/profile state where applicable; disable this action until an uncertain preview target is confirmed.

`Use my browser` returns to the bare URL and re-runs detection.

In-page links, setting permalinks and profile selection produce stable fragments. Browser/OS/section navigation creates history entries. Profile checkbox changes replace the current history entry to avoid creating one entry per checkbox.

Handle Back/Forward and `hashchange` without a reload or a second history entry.

On a deep link, render the target environment first and scroll immediately to the requested section or setting, then expose its heading to keyboard focus when appropriate. Open a setting's details when explicitly deep-linked. Do not animate the scroll.

Reset incompatible filters and profile selections on environment switch; never silently generate commands for the previous OS.

Search text and transient disclosure state are local UI state and are not shared. Do not persist a hidden preference that overrides the URL or detection.

No cookies or localStorage are required.

## **H00 | Settings catalogue and instruction design**

The settings section is a compact, grouped, searchable reference.

Default group order:

| Group                          | Purpose                                                               |
| ------------------------------ | --------------------------------------------------------------------- |
| Motion and rendering           | Reduce animation, refresh frequency and rendering overhead            |
| Energy and background activity | Configure energy-saving modes, tab sleeping and background processing |
| Network and media              | Reduce unnecessary networking, autoplay and animated media            |
| Profiles and automation        | Apply reproducible browser configurations                             |
| ChatGPT-specific               | Address costs associated with the ChatGPT web application             |
| Advanced experiments           | Explore unsupported or experimental optimization mechanisms           |

Each entry is rendered once from a structured catalogue and identified by a stable slug. Do not list the same preference separately merely because several presets include it.

### **Setting summary**

Every entry displays, without expansion:

- Action-oriented title.
- Exact recommended value or action.
- Browser and platform applicability.
- One sentence explaining the expected effect.
- Scope: active tab, background tabs or whole browser.
- A `How to apply` link or disclosure.

An explicit `Experimental`, `Version-dependent` or `Not supported` label is required when relevant; routine verified settings do not need badges.

### **Expanded setting details**

The expanded detail contains the following, in this order:

1. Exact manual steps with copyable browser-internal address and preference name.
2. Expected effect and what it does not solve.
3. Principal trade-off, compatibility and restart requirement.
4. Verification method and expected observation.
5. Undo instructions.
6. Available automation formats.
7. Primary documentation and supporting sources.

Do not put source lists between a setting's value and its instructions. Show two or three direct sources first, with an expandable remainder where appropriate.

### **Example setting**

The following illustrates the required content structure.

#### **Reduce motion**

**Recommended value:** `On`

Firefox preference: `ui.prefersReducedMotion = 1`

Scope: Active webpages in this profile.

Requests less motion from websites that honor the preference.

**How to apply**

1. Open `about:config`.
2. Find or create `ui.prefersReducedMotion` as an Integer/Number.
3. Set the value to `1`.

**Verify:** The reduced-motion media query reports `true`.

**Limit:** Does not stop every animation or React update.

**Undo:** Reset the preference to its prior value or default.

**Automation:** Include the preference in a Firefox `user.js` configuration.

**Documentation:** [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion?utm_source=chatgpt.com). Explains how websites detect and respond to the browser's reduced-motion preference.

This example must be checked against supported Firefox releases before publication.

Browser-internal URLs such as `about:config`, `chrome://flags`, `edge://policy` and `helium://...` must be shown as selectable/copyable text.

Do not assume that a normal website can open privileged internal pages. Give paste-into-address-bar instructions rather than broken or misleading links.

### **Search and filtering**

Provide a compact search field matching titles, descriptions, exact preference keys, flag names and synonyms such as `lag`, `scroll`, `CPU`, `battery`, `FPS`, `animation`, `RAM` and `buffer`.

Provide filters `All`, `Active tab`, `Background`, and `Advanced`.

Scope search to the selected browser and platform; a no-results message offers clearing filters or switching environment.

Search performs no network requests and does not rebuild the entire page on every keystroke. Filtering must preserve stable setting IDs and not hide a directly selected deep-linked entry.

## **I00 | Required initial research and content inventory**

The following is the minimum editorial inventory, not a claim that every candidate works on every current release.

Implementation includes verifying each exact key, type, value, default, version and platform before marking it actionable.

An unavailable mechanism gets an explanation and an alternative, not an invented equivalent. Keep native and experimental options separate. Do not publish an unverified command in a recommended preset.

### **Shared desktop guidance**

Cover OS reduced-motion controls on Windows, macOS and supported Linux desktop environments, and how to verify the web media query.

Cover graphics acceleration and how to inspect the actual rendering backend; explain that disabling it can move work to the CPU and is a troubleshooting experiment, not a universal optimization.

Cover foreground frame limits versus compositor presentation, background timer throttling, tab sleeping/discarding, autoplay, animated media, speculative loading, cache considerations, extension overhead, and the limitations of CPU or network throttling.

Distinguish starting a new conversation as a practical workaround from deleting conversation data; never recommend data deletion as a routine step.

### **Firefox inventory**

| Candidate setting or mechanism                        | Initial recommendation or research target                                                    |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `ui.prefersReducedMotion`                             | Integer `1`; native reduced motion                                                           |
| `layout.frame_rate`                                   | Auto/default control, 30 Hz conservative test, 15 Hz aggressive test; verify actual behavior |
| `general.smoothScroll`                                | `false`; browser smooth scrolling, not all JavaScript scroll work                            |
| `image.animation_mode`                                | String `none`; animated images                                                               |
| `media.autoplay.default`                              | Candidate integer `5`; validate blocking behavior and exceptions                             |
| `layers.acceleration.disabled`                        | `false` or normal default; keep acceleration available, verify backend                       |
| `browser.tabs.unloadOnLowMemory`                      | `true` where supported; background memory pressure                                           |
| `network.prefetch-next`                               | `false`; link prefetch                                                                       |
| `network.dns.disablePrefetch`                         | `true`; DNS prefetch                                                                         |
| `network.predictor.enabled`                           | `false`; network predictor                                                                   |
| `network.http.speculative-parallel-limit`             | `0`; speculative connections                                                                 |
| `browser.urlbar.speculativeConnect.enabled`           | `false`; address bar speculative connections                                                 |
| `widget.wayland.vsync.enabled`                        | Research-only compatibility workaround; not a default                                        |
| `toolkit.legacyUserProfileCustomizations.stylesheets` | Enable only for explicitly selected custom stylesheet                                        |
| Profile `user.js`, AutoConfig, enterprise policies    | Reproducible configuration; distinct scope and rollback                                      |
| Firefox StreamFilter                                  | Experimental site-specific buffering, not a native preference                                |

Investigate X11/Wayland differences, OS refresh behavior and fingerprinting-resistance interactions.

Do not silently disable fingerprinting protections to enforce a frame rate. Explain that browser smooth-scroll settings need not suppress ChatGPT's programmatic scroll corrections.

`layout.frame_rate=0` must not be recommended for saving power.

### **Chromium / Google Chrome inventory**

Cover the native Performance settings: Energy Saver, Memory Saver modes, site exceptions, page preloading and graphics acceleration.

Cover background application behavior where available, reduced-motion flag `--force-prefers-reduced-motion`, browser profile isolation with `--user-data-dir`, managed policies and supported OS deployment paths.

Research the following managed policies with exact current semantics:

| Policy                            | Subject                                  |
| --------------------------------- | ---------------------------------------- |
| `BatterySaverModeAvailability`    | Energy Saver availability and activation |
| `HighEfficiencyModeEnabled`       | Memory-saving functionality              |
| `MemorySaverModeSavings`          | Memory Saver configuration               |
| `NetworkPredictionOptions`        | Predictive networking                    |
| `HardwareAccelerationModeEnabled` | Hardware acceleration                    |

Clearly differentiate Chrome-specific controls from generic Chromium distributions that may not expose them.

Cover Chromium's internal `performance_tuning.battery_saver_mode.state` candidate value `3` only as an unsupported experiment, with source version, runtime verification, backup, full shutdown, and restore instructions.

Do not confuse internal values with policy values. Explain that energy-saving throttles do not necessarily reduce application publication frequency.

Do not put undocumented preferences or process flags in a standard safe profile.

### **Microsoft Edge inventory**

Cover Energy Saver/Efficiency Mode, maximum savings and plugged-in operation when supported, sleeping tabs, timeout, site exceptions, Startup Boost, background applications, graphics acceleration, native reduced motion and isolated command-line profiles.

Explain changing policy names and version boundaries.

Research the following policies:

| Policy                         | Subject                                  |
| ------------------------------ | ---------------------------------------- |
| `EfficiencyMode`               | Legacy efficiency mode configuration     |
| `EfficiencyModeEnabled`        | Legacy efficiency mode activation        |
| `EfficiencyModeOnPowerEnabled` | Efficiency mode while connected to power |
| `BatterySaverModeAvailability` | Replacement battery-saving policy        |
| `SleepingTabsEnabled`          | Sleeping tab activation                  |
| `SleepingTabsTimeout`          | Sleeping tab timeout                     |

Keep obsolete policies in historical compatibility notes only; do not generate policy files from a mixture of incompatible generations.

Do not assume Windows policy support also applies to Linux or macOS.

### **Helium inventory**

Cover applicable Chromium-family settings, reduced-motion launch flag, profile isolation, Energy Saver activation and Helium's custom `--energy-saver-fps-limit` candidate.

Verify the accepted argument values and activation requirements in the exact source revision and installed release.

Present 30 Hz and 15 Hz as proposed tests, not proven optimal limits.

Clearly state that a frame-rate argument alone does not activate Energy Saver.

Research unconditional activation separately, and do not present inherited Chromium preferences or policy support as guaranteed in Helium.

### **ChatGPT-specific and advanced inventory**

Cover native reduced-motion behavior, avoiding unnecessary smooth motion, fixed-view versus automatic bottom-follow experiments, simple CSS overrides, offscreen rendering suppression, conversation DOM virtualization/pruning, application publication batching, and Firefox response-stream buffering.

Cover Playwright's reduced-motion and persistent profile facilities as developer tools, and Linux `systemd-run` CPU weight/quota as system-protection experiments.

Cover DevTools CPU and network throttling as diagnostic simulations, not optimization recommendations.

Include the separate possibility of completion-time application work, such as conversation indexing, without claiming that it can be disabled through a browser setting.

Application batching is distinct from transport buffering: 100, 250 and 500 ms are candidate experimental publication intervals. Neither lower rendering FPS nor larger network chunks guarantees fewer React updates.

CSS overrides must preserve accessibility, composer operation and message readability; do not globally override JavaScript APIs or disable all motion without explaining breakage risk.

No signed-in ChatGPT traffic interception, script injection or third-party installation is performed by this website.

## **J00 | Profiles and configuration builder**

The builder is an optional in-page helper, not an onboarding requirement.

It must allow visitors to choose a coherent set of changes and inspect exactly what will be applied.

It is placed after the native settings catalogue, with a prominent jump link from `Start here`. Use a compact single-column form with a profile selector, grouped checkboxes, a short summary and output.

Do not introduce a multi-step wizard.

### **Configuration presets**

Provide the following preset IDs and visible names:

| ID            | Name                       | Intent                                                                                     |
| ------------- | -------------------------- | ------------------------------------------------------------------------------------------ |
| `recommended` | Recommended                | Verified, reversible, low-risk changes targeting ChatGPT responsiveness                    |
| `balanced`    | Balanced energy saving     | Recommended plus verified general media/background/speculative savings                     |
| `aggressive`  | Aggressive low power       | Verified lower rendering cadence and stronger savings where available; explicit trade-offs |
| `background`  | Background resource saving | Sleeping/unloading and related verified background settings; preserve streaming exceptions |
| `custom`      | Custom                     | Explicit user-selected options                                                             |

The initial profile is `recommended`; it never applies itself.

Presets are defined independently by browser and OS, and may have different option counts.

For example, Firefox may offer a verified 30 Hz refresh setting while Edge offers an official energy-saving control rather than an arbitrary FPS preference. Unsupported features are not simulated.

Candidate 15 Hz limits belong to Aggressive only after compatibility verification, and experimental items require an additional explicit opt-in.

No unverified experimental option is checked by default. Avoid claiming that a profile improves ChatGPT until the stated mechanism or benefit is supported.

### **Builder interaction model**

Each checkbox has a title, value and short trade-off.

Related selections are grouped under Motion, Rendering, Media, Networking, Background and Advanced.

Selecting a preset replaces the selection and updates the output. Changing a checkbox switches the displayed preset to Custom. The user can return to a named preset or clear all.

Incompatible combinations cannot be exported: explain the conflict and offer the compatible alternative rather than silently discarding a selected setting.

A selected rate of 15 Hz and 30 Hz cannot coexist; implement mutually exclusive choices as radio buttons/selects, not independent booleans.

The following wireframe illustrates the intended structure:

```
Build a profile
Firefox / Linux

Profile: [ Balanced energy saving           v ]

Motion
[x] Reduce motion
    Suppress motion on websites that support this preference.

[x] Disable smooth scrolling
    Reduce browser-controlled scrolling animation.

Rendering
Refresh rate:
( ) Automatic
(o) 30 Hz
( ) 15 Hz - aggressive

Media
[x] Disable animated images
[x] Block media autoplay

Networking
[x] Disable speculative connections

Background
[ ] Unload inactive tabs under memory pressure

Advanced
[ ] Include experimental settings

------------------------------------------------

Configuration summary
Profile-specific changes.
Browser restart required.
No administrator access required.

Output format: [ Firefox user.js             v ]

[ Generated configuration text               ]
[                                             ]
[                                             ]

[ Copy ] [ Download ] [ Copy profile link ]

Where to save this configuration
Verification
Rollback
```

This is an illustrative layout, not a verified preset definition.

Show a concise change summary, for example:

> 4 settings, profile only, browser restart required. No administrator access.

Show scope, prerequisites, risks and reversibility derived from the selected options.

If a selection requires administrator rights or installation-wide changes, separate that output and require explicit selection of a managed configuration mode.

Do not default to machine-wide policy changes.

### **Supported output formats**

Provide the relevant output formats:

| Format                          | Applicability                                |
| ------------------------------- | -------------------------------------------- |
| Manual checklist                | Every verified action                        |
| `user.js`                       | Firefox profile preferences                  |
| `userContent.css`               | Optional Firefox website-specific styles     |
| Command-line arguments          | Chromium, Edge, Helium                       |
| Shell commands                  | Platform-specific dedicated profile creation |
| Policy JSON                     | Supported managed browser configuration      |
| OS-specific policy instructions | Where verified                               |
| Playwright configuration        | Developer-oriented browser automation        |

A format is shown only when the selected settings have a verified mapping to it.

If the chosen actions span multiple formats, show which actions are included in each and which must be completed manually.

Never label a partial export a complete profile.

### **Generated configuration presentation**

Output uses selectable monospace text with `Copy`, `Download`, and a brief `Where to save/run` instruction.

Downloads use local Blob generation; no server.

Generated filenames are predictable, for example:

```
user.js
userContent.css
firefox-linux-low-power.sh
```

Copy success is announced unobtrusively; on clipboard failure, expose a selectable text fallback.

A copied command is never executed by the site.

### **Configuration safety**

All generated commands use fixed trusted templates and allowlisted data.

Default to a dedicated, clearly named profile directory rather than editing a user's normal profile.

Never delete existing browser data, overwrite an existing configuration without an explicit backup/check, bypass sandboxing, use `curl | sh`, embed credentials, or launch a signed-in browser remotely.

Windows commands use correct PowerShell syntax, Linux and macOS shell commands use correctly quoted POSIX paths, and package-dependent executable names and locations are explained.

Internal JSON edits require the browser to be closed, a backup, and validated parsing.

Undo instructions cover existing preferences that persist after deleting a `user.js` line.

System-wide policy effects must be clearly disclosed.

## **K00 | External resources and evidence policy**

Every setting, supported value, platform limitation and material performance claim must have direct evidence.

Prefer official documentation and primary implementation source; supplement with issue trackers, reproducible investigations and independent technical reports.

Record the exact claim each source supports. A repository that merely contains a preference is not evidence of an energy-saving effect. A source-code mechanism is not a runtime benchmark.

### **Evidence coverage**

For each broad mechanism, seek approximately ten genuinely relevant corroborating sources where available, and aim for ten sources per material claim when the evidence ecosystem supports it.

Do not pad obscure preference claims with unrelated or derivative pages.

One authoritative implementation may be sufficient to describe a specific code path, but not to establish its practical effect.

Where ten independent validations are unavailable, record the actual evidence count and limitation in the editorial record and show the appropriate confidence in the guide.

Never fabricate sources or publish unsupported claims to satisfy a quota.

Evidence categories:

| Category                  | Meaning                                                             |
| ------------------------- | ------------------------------------------------------------------- |
| Official documentation    | Documented behavior from the responsible browser or platform vendor |
| Implementation source     | Behavior established by inspecting the relevant source code         |
| Runtime verified          | Behavior reproduced on an identified browser and platform           |
| Community report          | Independently reported observations or configurations               |
| Experimental / hypothesis | Proposed mechanism or optimization requiring further validation     |

A recommendation can have multiple evidence categories; record runtime verification separately from documentation review.

Display browser version or source revision and last-reviewed date where relevant.

Benchmark claims must identify author, conditions, sample size when known, measured metric and whether independently reproduced.

Use permanent commit links for source-sensitive claims when possible.

A source must not be described as verified until the implementation team has checked its actual content.

### **External link presentation**

All external links have a descriptive title and one concise sentence explaining what the visitor will find and why it is relevant.

Use meaningful link labels rather than `here`, naked URLs or unexplained icons.

Example:

[**Chromium command-line switches**](https://peter.sh/experiments/chromium-command-line-switches/?utm_source=chatgpt.com)

Lists recognized browser flags and explains their purpose; consult it when evaluating a launch argument.

Show publisher/type and review date as quiet metadata, not a competing headline.

External HTTPS links open in the same tab by default, allowing normal browser behavior for opening a new tab.

No third-party previews, remote logos or automatic GitHub API calls.

### **Initial source discovery queue**

The initial source discovery queue includes the following. These URLs are leads from prior research; verify existence, content, currency and applicability before using them as public evidence.

| Resource                                                                                                                                                                             | Editorial purpose                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| [Mozilla AutoConfig](https://support.mozilla.org/en-US/kb/customizing-firefox-using-autoconfig?utm_source=chatgpt.com)                                                               | Installation-wide preference configuration and its scope |
| [Mozilla automatic connections](https://support.mozilla.org/en-US/kb/how-stop-firefox-making-automatic-connections?utm_source=chatgpt.com)                                           | Firefox network behavior and supported controls          |
| [Firefox policy templates](https://github.com/mozilla/policy-templates?utm_source=chatgpt.com)                                                                                       | Managed preference schema and policy deployment          |
| [Firefox Silk architecture](https://source.firefox.dev/docs/gfx/Silk.html?utm_source=chatgpt.com)                                                                                    | Refresh-driver and vsync architecture                    |
| [Mozilla Bug 1771017](https://bugzilla.mozilla.org/show_bug.cgi?id=1771017\&utm_source=chatgpt.com)                                                                                  | Investigate Wayland refresh-rate limitations             |
| [MDN prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion?utm_source=chatgpt.com)                                                  | Website-visible reduced-motion behavior                  |
| [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame?utm_source=chatgpt.com)                                                    | Animation callback scheduling and its limitations        |
| [Chrome performance settings](https://support.google.com/chrome/answer/12929150?utm_source=chatgpt.com)                                                                              | Official Energy Saver and Memory Saver configuration     |
| [Chrome enterprise policies](https://chromeenterprise.google/policies/?utm_source=chatgpt.com)                                                                                       | Policy types, values and compatibility                   |
| [Chromium launch flags](https://www.chromium.org/developers/how-tos/run-chromium-with-flags/?utm_source=chatgpt.com)                                                                 | Command-line deployment instructions                     |
| [Chromium Battery Saver manager](https://github.com/chromium/chromium/blob/main/chrome/browser/performance_manager/user_tuning/battery_saver_mode_manager.cc?utm_source=chatgpt.com) | Battery Saver activation and throttling implementation   |
| [Chromium preference definitions](https://github.com/chromium/chromium/blob/main/components/performance_manager/public/user_tuning/prefs.h?utm_source=chatgpt.com)                   | Internal preference semantics                            |
| [Edge performance features](https://support.microsoft.com/en-us/edge/learn-about-performance-features-in-microsoft-edge?utm_source=chatgpt.com)                                      | Official user-facing performance controls                |
| [Edge policies](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies?utm_source=chatgpt.com)                                                                         | Current and obsolete managed settings                    |
| [Helium source](https://github.com/imputnet/helium?utm_source=chatgpt.com)                                                                                                           | Browser-specific implementation and supported releases   |
| [Helium FPS patch](https://github.com/imputnet/helium/blob/main/patches/helium/core/add-low-power-framerate-flag.patch?utm_source=chatgpt.com)                                       | Candidate configurable Energy Saver limit                |
| [MDN content-visibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/content-visibility?utm_source=chatgpt.com)                                            | Offscreen rendering behavior and caveats                 |
| [Chrome forced reflow](https://developer.chrome.com/docs/performance/insights/forced-reflow?utm_source=chatgpt.com)                                                                  | Synchronous layout cost                                  |
| [Firefox StreamFilter](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/webRequest/StreamFilter?utm_source=chatgpt.com)                                    | Response-stream filtering API and limitations            |
| [Playwright BrowserType](https://playwright.dev/docs/api/class-browsertype?utm_source=chatgpt.com)                                                                                   | Reproducible browser launch and profile options          |
| [systemd resource controls](https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html?utm_source=chatgpt.com)                                            | CPU weight and quotas on Linux                           |

### **External projects directory**

The directory is secondary to native settings and grouped by mechanism, not popularity.

Include independently maintained profile collections, browser-specific tools, and ChatGPT performance extensions that pass link and relevance checks.

For every project show its name, publisher, supported browsers, mechanism, last reviewed date, stated maturity, installation method as a link to its own documentation, key risks and a short description of what is actually implemented.

If permissions or maintenance status are unknown, say so.

Do not assign a security or quality rating without a defined assessment. Do not automatically load GitHub statistics or encourage installation as a prerequisite.

Initial project candidates, all requiring verification before publication:

| Project                                                                                                                  | What to investigate                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| [Betterfox](https://github.com/yokoffing/Betterfox?utm_source=chatgpt.com)                                               | Firefox preference collections; selective use rather than wholesale import                                  |
| [Arkenfox](https://github.com/arkenfox/user.js?utm_source=chatgpt.com)                                                   | Privacy-focused configuration and relevant preference documentation                                         |
| [Low-resource Firefox example](https://gist.github.com/nikescar/512208e99e10f0e1ce627afc8317edeb?utm_source=chatgpt.com) | Community low-resource configuration; audit individual preferences                                          |
| [Butter](https://github.com/SimianW/butter?utm_source=chatgpt.com)                                                       | Claimed streaming publication throttling and offscreen optimizations; inspect implementation and benchmarks |
| [longchat-perf](https://github.com/HanzheLee/longchat-perf?utm_source=chatgpt.com)                                       | Claimed long-chat rendering and streaming optimizations                                                     |
| [GPT-Cleaner](https://github.com/Navid-gh/GPT-Cleaner?utm_source=chatgpt.com)                                            | Claimed DOM virtualization                                                                                  |
| [ChatGPT Virtualiser](https://github.com/NathanBarnard/chatgpt-virtualiser?utm_source=chatgpt.com)                       | Claimed conversation virtualization                                                                         |
| [Light Session](https://github.com/RandomSasquatch/light-session-for-chatgpt?utm_source=chatgpt.com)                     | Claimed conversation DOM trimming                                                                           |
| [GPTlagfixer](https://github.com/imhansu13/gptlagfixer?utm_source=chatgpt.com)                                           | Claimed conversation-data reduction                                                                         |
| [GPT Performance Optimizer](https://github.com/sergey-pimenov/gpt_performance_optimizer?utm_source=chatgpt.com)          | Claimed frontend conversation-data restrictions                                                             |
| [ChatGPT Lag Fixer](https://github.com/blankTwo/chatgpt-lag-fixer?utm_source=chatgpt.com)                                | Claimed history-trimming technique                                                                          |
| [GPT Local Speed Booster](https://github.com/h1de0x/gpt-local-speed-booster?utm_source=chatgpt.com)                      | Claimed Firefox-specific conversation optimization                                                          |
| [ChatGPT Conversation Pruner](https://github.com/slhaf/ChatGPT-Conversation-Pruner?utm_source=chatgpt.com)               | Claimed turn-retention limits                                                                               |
| [Stylus](https://github.com/openstyles/stylus?utm_source=chatgpt.com)                                                    | Custom website styles; inspect extension permissions                                                        |

### **External resource disclaimer**

Use this concise notice at the beginning of the directory:

> External projects are maintained by third parties. Their availability, behavior and security may change. We do not control or endorse them. Review their source, permissions and documentation before use, especially extensions with access to ChatGPT conversations. Use at your own risk.

Repeat only a project-specific warning where needed.

The guide remains useful without installing any third-party extension.

Repositories that cannot be validated must be omitted from the public directory or explicitly recorded in the internal editorial backlog.

## **L00 | Content style and editorial cleanup**

Write simple technical English for a capable adult reader. Use short direct sentences, precise terms, familiar verbs and exact values.

Start instructions with the action. Explain jargon when its distinction matters, for example `frame rate` versus `application update rate`.

Do not infantilize, reassure unnecessarily, overexplain obvious UI actions or address the visitor as a novice. Avoid marketing language, exaggerated savings, generic introductions, repeated disclaimers, repetitive summaries and decorative commentary.

### **Content density**

A collapsed setting summary should normally fit in 25-60 words.

A typical manual procedure should use two to five numbered steps, followed by concise verification, trade-off and rollback text.

These are editorial targets; add detail when required for safe application.

Prefer a meaningful table or short prose to dozens of isolated cards. Commands and paths are exact and selectable. Use ASCII punctuation where it does not impair content fidelity.

### **Editorial cleanup**

Before release, perform an editorial pass for each browser/platform combination:

- Remove duplicate guidance.
- Place solutions above explanations.
- Remove irrelevant OS-specific material.
- Verify naming and values.
- Confirm each source description matches the linked page.
- Remove unsubstantiated claims.
- Ensure the steps can be followed independently.

Maintain a shared glossary only if terms actually recur.

Do not make a general background chapter mandatory reading.

## **M00 | Verification and troubleshooting experience**

Each platform view ends with a `Verify & troubleshoot` section. It consolidates common checks without replacing per-setting verification instructions.

### **Reduced-motion verification**

Provide a passive check of the guide's own current reduced-motion media query, initiated or displayed once, with clear text such as:

```
Reduced motion requested: Yes
```

Label it as a check of the current browsing environment, not a check of the selected documentation target or a guarantee about ChatGPT.

If the visitor selected a different browser/OS, disclose that discrepancy.

Do not read privileged settings, enumerate extensions, or attempt to inspect another site's DOM.

### **Animation callback measurement**

Provide an optional, user-initiated five-second `Measure animation callback rate` helper.

Count `requestAnimationFrame` callbacks using their timestamps; stop promptly on completion, cancellation, page hiding, or navigation.

Display the measured callback rate and actual elapsed interval.

Do not run automatically, continuously or while the page is hidden.

Explain that the measurement is not physical refresh rate, CPU utilization, actual compositor presentation or ChatGPT publication frequency.

Provide a copyable console equivalent for testing ChatGPT, with instructions to close DevTools before performance measurements. Do not inject it into another site.

### **Symptom-oriented troubleshooting**

Troubleshooting should be symptom-driven.

| Symptom                                | Troubleshooting subject                                            |
| -------------------------------------- | ------------------------------------------------------------------ |
| Reduced motion does not take effect    | OS preference, browser preference and website-visible media query  |
| Energy Saver activates only on battery | Browser-specific activation conditions                             |
| Frame-rate setting appears ineffective | Refresh driver, platform limitations and actual callback frequency |
| Hardware acceleration is unavailable   | Graphics backend, drivers and browser configuration                |
| Long ChatGPT replies still stall       | Application-level work, scrolling and conversation length          |
| Background generation is interrupted   | Tab sleeping, freezing and exceptions                              |
| An extension breaks the interface      | Extension isolation, disablement and rollback                      |

Each issue contains a short diagnosis, applicable checks and a conservative next action.

Include instructions for restoring defaults or the original backed-up settings and launching the original profile.

### **Advanced performance verification**

For advanced measurement, explain how to compare the same fixed streamed workload, conversation length, viewport, scroll behavior and browser version.

Use repeated measurements of CPU time, main-thread utilization, long-task time, visible update latency and final output equality.

Measure the active streaming phase separately from completion-time processing.

For energy claims, use an actual energy/power measurement when available; do not equate a lower CPU percentage or frame rate with a particular battery-life improvement.

Keep heavyweight inspection, screenshots and allocation profiling out of a clean CPU comparison.

Present this as optional methodology, not a prerequisite to following the native setting instructions.

## **N00 | Technical architecture and repository organization**

### **Technology stack**

Use native HTML5, CSS and JavaScript ES modules.

No React, Vue, Angular, runtime Markdown parser, component framework, bundler, remote runtime dependencies, service worker or build step is required for the published site.

Development-only validation tools and browser tests may use Node.js and Playwright.

Use static semantic HTML for the reading shell and a lightweight catalogue renderer for the selected environment.

Generate elements with DOM APIs and `textContent`; use trusted, structured content fragments for limited inline formatting.

Never insert untrusted URL state or catalogue text through `innerHTML`.

### **Repository structure**

Use the following repository structure. `docs/` is the self-contained publication directory; `.specs/` and development tooling remain outside it.

```
repository/
  .specs/
    chatgpt-browser-performance-guide.md

  README.md

  docs/
    .nojekyll
    index.html

    assets/
      icons/
      illustrations/
      screenshots/
      THIRD-PARTY-NOTICES.md

    css/
      tokens.css
      base.css
      layout.css
      components.css
      print.css

    js/
      app.js
      environment.js
      url-state.js
      catalogue.js
      render-settings.js
      profile-builder.js
      exporters.js
      verify.js
      clipboard.js

    data/
      browsers.js
      settings-shared.js
      settings-firefox.js
      settings-chromium.js
      settings-edge.js
      settings-helium.js
      presets.js
      sources.js
      projects.js

  tests/
    unit/
    e2e/
    fixtures/

  scripts/
    validate-content.mjs
    check-links.mjs

  package.json
```

### **Static hosting compatibility**

Use only relative asset, module and navigation URLs, including when the site is served at:

```
https://<owner>.github.io/<repository>/
```

No root-relative application assets and no server-side routes.

The default route is `docs/index.html`. The browser-specific view is selected by client-side state, not by a server rewrite.

The README documents local preview using a simple static HTTP server, development checks, content editing, and manual publication prerequisites.

It must not contain automated deployment instructions that are executed by development scripts.

### **Module responsibilities**

Keep module responsibilities narrow.

| Module               | Responsibility                                                |
| -------------------- | ------------------------------------------------------------- |
| `app.js`             | Application initialization, state coordination and UI updates |
| `environment.js`     | Pure browser and OS detection over supplied UA data           |
| `url-state.js`       | Validated URL parsing and serialization                       |
| `catalogue.js`       | Browser, OS and version applicability resolution              |
| `render-settings.js` | Rendering catalogue entries into semantic DOM                 |
| `profile-builder.js` | Preset resolution, selected options and configuration state   |
| `exporters.js`       | Deterministic configuration and command generation            |
| `verify.js`          | Independent, user-initiated browser verification helpers      |
| `clipboard.js`       | Clipboard interaction and fallback behavior                   |

The application controller coordinates these modules and updates only the affected content.

No polling, global animation loop, perpetual timers, background workers, or repeated environment detection after initialization except explicit reset.

### **JavaScript-disabled behavior**

The initial HTML includes a meaningful title, short explanation, browser/platform navigation shell, and a concise universal reduced-motion explanation with direct official references.

With JavaScript disabled, display this fallback and explain that platform filtering and configuration generation require JavaScript.

Do not display an empty shell.

The fallback must not present uncertain platform-specific commands.

## **O00 | Data model, content validation and extensibility**

Maintain a single source of truth for each setting and reference.

Shared settings may define browser/OS variants. Browser-specific settings override applicability and instructions rather than duplicating prose and evidence.

Store catalogue text in structured JavaScript data modules; do not embed presentation markup in configuration values.

The application must not need network requests to discover current settings or retrieve sources.

### **Setting record**

Minimum setting record fields, expressed as a conceptual schema rather than final runtime code:

```
id: stable string slug

category: known group identifier

title: short action-oriented label

summary: concise explanation

scope:
  active-tab
  background
  browser
  operating-system

status:
  verified
  version-dependent
  experimental
  unavailable

priority:
  recommended
  optional
  advanced

searchTerms: string[]

variants: browser/platform-specific records

  browsers: browser ID[]

  platforms: OS ID[]

  versions:
    supported/reviewed version or source revision

  value:
    typed setting value or explicit action

  settingKey:
    optional exact preference/flag/policy name

  steps:
    ordered instruction records

  effects:
    concise explanation

  limitations:
    concise explanation

  tradeoffs:
    concise explanation

  prerequisites: string[]

  restart:
    none
    browser
    operating-system
    conditional

  verify:
    procedure and expected result

  undo:
    procedure

  sourceIds: string[]

  reviewDate: ISO date

  evidenceStatus:
    documented
    source-verified
    runtime-verified
    experimental

  exportMappings:
    typed format-specific records

  optionIds:
    stable profile option IDs
```

### **Source record**

Sources have the following minimum fields:

```
id
title
url
publisher
type
description
reviewDate
versionOrCommit (optional)
claimsSupported
```

The source description explains what the visitor will find at the destination.

The supported claims identify which setting, behavior, compatibility restriction or performance statement the source establishes.

Projects reference sources and include the metadata required in K00.

### **Preset and option records**

Presets map browser/OS pairs to option IDs and typed values.

Option IDs are unique, stable and allowlisted; mutually exclusive options declare a group, dependencies and conflicts.

The same setting displayed in `Start here`, catalogue detail and the profile builder must resolve to the same underlying data.

### **Applicability resolution**

Define a deterministic resolver: exact browser/OS variant wins over explicitly supported browser-wide variants; exact version restrictions must not be ignored; overlapping variants with equal specificity are a content validation error.

If the running browser version is unknown, display the documented compatibility range and require the user to check it before applying a version-sensitive option.

Do not fabricate runtime confirmation.

### **Content validation**

Validation must reject:

- Duplicate IDs.
- Invalid browser/platform values.
- Unknown source references.
- Missing applicability.
- Conflicting variants.
- Missing rollback or verification.
- Recommended experimental/unavailable options.
- Unsafe or unrecognized export mappings.
- Malformed external URLs.
- Missing descriptive link text.

Validate that preset options exist and are mutually compatible.

Validate public references and catalogue entries before publication; network link checks run only during development.

A link returning a successful HTTP status does not establish that its content supports the claim.

### **Extensibility**

New settings should require catalogue data and source additions, not changes to page layout.

New browsers or operating systems may require an environment registration and new exporters but must not require restructuring the site.

Stable identifiers must be retained across content revisions; if a setting is retired, resolve its old permalink to an explanatory retired-entry notice or a documented successor.

## **P00 | Accessibility, responsiveness, privacy and security**

### **Accessibility**

Conform to WCAG 2.2 AA as an implementation target.

Use semantic landmarks, one H1, ordered heading hierarchy, accessible names, native form controls, a skip-to-content link, visible focus and logical keyboard order.

Browser navigation may be styled as tabs, but because each is a shareable documentation view, implement it as ordinary fragment links with `aria-current` rather than an incomplete ARIA tab widget.

Native disclosures must remain keyboard accessible.

The platform selector must be a clearly labeled native radio group or equivalent accessible control.

Do not require hover, color perception or a mouse to access explanations, instructions, sources or exports.

### **Responsive behavior**

Ensure usable layout at 320 CSS px, 200% browser zoom and 400% zoom/reflow.

Long code blocks may scroll horizontally within their own bounded region; the document must not overflow horizontally.

Tables may use a labeled scroll region on narrow screens, or convert to clear per-setting rows.

Controls need comfortable touch targets, at least 24px under WCAG minimum target-size rules and preferably 40px for primary actions.

Support screen readers, forced colors, browser text resizing and reduced-motion settings.

Do not use animated transitions even when the visitor has no reduced-motion preference.

### **Privacy**

Use only first-party local assets and catalogue data.

No cookies, analytics, tracking pixels, remote fonts, embedded third-party content, advertising or account integrations.

Do not store visitor browser data or send it to an external service.

URL fragments must not contain private values.

Do not initiate external requests except through a visitor's intentional navigation to a source.

GitHub Pages hosting may have its own normal infrastructure logging; do not claim that the hosting provider collects no data.

### **Security**

All external URLs must be reviewed HTTPS URLs.

Do not support arbitrary URL-supplied links, markup, scripts, custom command text or executable templates.

Prevent DOM injection through fragment state and search inputs.

Use safe DOM creation, typed option values, contextual output escaping and no `eval` or `Function` constructor.

If any link intentionally opens a new tab, use `rel="noopener noreferrer"` and indicate the behavior.

Apply a restrictive, compatible Content Security Policy using a meta element where practical on static hosting, with no reliance on unsupported header-only directives.

Generated downloads must be plain text/configuration files, not executables that run automatically.

## **Q00 | Resource budget and runtime behavior**

The website is itself a low-overhead example. It must not reproduce the expensive rendering, animations or continual updates it discusses.

Render only the currently selected browser/platform catalogue.

Use native disclosures, avoid a DOM subtree for each invisible browser view, and lazily construct substantial optional content on first request.

Do not repeatedly measure geometry or maintain an active scroll observer unless a concrete accessibility or navigation requirement warrants it.

Updating a checkbox should update the associated summary and output, not rebuild the catalogue.

### **Initial transfer budget**

Initial engineering budgets, to be measured on a cold static HTTP load:

| Resource                                                  | Budget               |
| --------------------------------------------------------- | -------------------- |
| HTML, CSS, JavaScript and initial catalogue data combined | ≤ 200 KiB compressed |
| Initial total transfer including above-the-fold graphics  | ≤ 300 KiB compressed |
| Required third-party requests                             | 0                    |
| Initial DOM elements                                      | Preferably ≤ 1,500   |

Investigate any significant excess in DOM size rather than hiding content solely to meet a count.

Optional screenshots and advanced documentation are excluded from initial transfer only when genuinely deferred.

If the initial budget cannot accommodate verified content, preserve content quality and split loading by browser or optional section; document the measured exception.

### **Runtime performance targets**

On a representative desktop browser:

| Metric                                                                                 | Target        |
| -------------------------------------------------------------------------------------- | ------------- |
| Largest Contentful Paint                                                               | ≤ 1.5 seconds |
| Cumulative Layout Shift                                                                | ≤ 0.05        |
| Application-caused tasks ≥ 50 ms during idle or ordinary selection/filter interactions | 0             |
| Recurring application work on a settled page                                           | None          |
| Unrequested network activity after settling                                            | None          |

Measure Largest Contentful Paint on a local or controlled fast connection.

Measure in a clean browser with a documented environment.

On a settled visible page, the application must perform no recurring JS work and initiate no network activity.

The optional frame measurement is the only expected short-lived recurring animation callback.

These are acceptance budgets, not promises for every machine or connection.

## **R00 | Test plan and release acceptance**

### **Automated unit tests**

Implement automated unit tests for environment detection, URL parsing/serialization, catalogue resolution, preset conflicts, and all export formats.

Include fixture UAs for Firefox/Linux, Edge/Windows, Chromium/macOS, generic Chromium-like Helium, Safari, Android, iOS, ChromeOS, missing hints and spoofed/ambiguous strings.

Test explicit Helium selection independently of auto-detection.

Unit tests must not depend on the host machine's current browser or OS.

### **Browser testing**

Run end-to-end browser tests for the following scenarios; document actual installed browser and version.

Playwright Firefox and Chromium are the minimum automation engines; perform manual checks on actual Edge and Helium builds when automation cannot represent product-specific UI or flags.

Browser settings outside the webpage cannot be validated by webpage E2E tests alone.

| Scenario                                      | Required result                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| Bare URL on Firefox/Linux                     | Firefox/Linux displayed; detection state identified; relevant actions first    |
| Bare URL on Edge/Windows                      | Edge/Windows displayed; no Firefox-only or Linux-only commands                 |
| Bare URL on Helium presenting Chrome UA       | Chromium documentation selected conservatively; visible Helium alternative     |
| Firefox/Linux fragment opened in Edge/Windows | Firefox/Linux remains selected; no environment override                        |
| Explicit Helium/Linux profile permalink       | Correct tab, OS, profile and options restored                                  |
| Unsupported/mobile browser                    | Clear scope notice and manual selector; no unsafe automatic command generation |
| Malformed or duplicated fragment              | Deterministic fallback; no exception, injection or broken page                 |
| Browser Back/Forward                          | Previous target and section restored without new history entry                 |
| Setting permalink                             | Correct setting expanded, visible and focusable                                |
| Search for exact flag or preference           | Applicable result visible; irrelevant platforms excluded                       |
| Change preset and individual options          | Custom state and output updated; conflicts handled explicitly                  |
| Copy/download generated configuration         | Exact selected values and correct format; no hidden additional settings        |
| Uncertain or unsupported exporter             | Manual guidance or explicit unavailable state, never an invented command       |
| No clipboard permission                       | Selectable output and useful fallback                                          |
| JS disabled                                   | Readable basic guidance and visible explanation of unavailable helpers         |
| Keyboard and screen reader                    | Navigation, disclosures, search, builder, copy and downloads usable            |
| Narrow viewport and zoom                      | Content readable, no page-wide horizontal overflow                             |
| Idle performance                              | No recurring application work or unexpected network requests                   |
| GitHub Pages repository subpath               | All local assets and fragment links resolve correctly                          |

### **Browser configuration validation**

Check every proposed native configuration against the supported browser/platform/version before release.

At minimum, validate exact menu/preference availability, value type, applied effect, restart behavior and rollback.

Test generated files and commands only in disposable or dedicated test profiles, not a user's existing signed-in profile.

Test that browser data is not removed or overwritten by default.

A source-verified but runtime-untested option must remain explicitly experimental or version-dependent and outside safe presets as appropriate.

### **Release acceptance**

Complete accessibility inspection, source/claim audit, external project review, usability testing from C00 and resource-budget measurement from Q00.

Record unresolved gaps honestly.

The release is not complete if any of the four browser tabs is a placeholder, if platform instructions are generic copies with incompatible commands, if any visible recommendation lacks evidence, or if the primary user tasks cannot be completed through the guide.

## **S00 | Implementation sequence, deliverables and manual handoff**

### **Implementation sequence**

Implement in this order:

| Phase | Work                                                                                |
| ----- | ----------------------------------------------------------------------------------- |
| 1     | Save this specification at the canonical `.specs/` path                             |
| 2     | Verify and normalize the research inventory and source register                     |
| 3     | Construct the static site shell and environment/URL state                           |
| 4     | Implement the native settings catalogue and editorial content for all four browsers |
| 5     | Implement the profile builder and validated exports                                 |
| 6     | Add ChatGPT-specific guidance, external projects and verification helpers           |
| 7     | Complete accessibility, usability, correctness and performance testing              |
| 8     | Perform the final editorial cleanup                                                 |

### **Required deliverables**

Deliver the complete repository-ready source tree described in N00, all local assets with provenance, the source catalogue, validation tests, README and a short test/known-limitations report.

Do not deliver only a visual mockup or a page with placeholder instructions.

No mandatory package installation or build is required to serve the published static files.

Development dependencies may be installed separately to execute tests.

### **Manual publication**

The README shall include the manual publication procedure for the owner:

1. Review the generated source.
2. Commit and push it manually.
3. Select the intended branch and `/docs` as the GitHub Pages publishing folder.
4. Confirm HTTPS and load the resulting repository-subpath URL.

The implementer must not execute those publication actions, create a deployment workflow, push commits or modify remote repository settings.

An empty `docs/.nojekyll` file disables the default Jekyll build for the plain static site.

Publication documentation:

| Resource                                                                                                                                                                               | Description                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| [GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site?utm_source=chatgpt.com) | Documents branch and folder selection.       |
| [GitHub Pages site creation](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site?utm_source=chatgpt.com)                                   | Documents static publishing and `.nojekyll`. |

### **Specification maintenance**

Maintain this specification at:

```
.specs/chatgpt-browser-performance-guide.md
```

Preserve each section's letter identifier.

When a section changes, increment only its revision suffix. For example:

```
A00 -> A01
G00 -> G01
G01 -> G02
```

Unaffected sections retain their existing identifiers.

New sections receive a new unused letter identifier and start at revision `00`.

Revisions must return or save the complete document with all unchanged sections retained.

## **T00 | Explicit design decisions and known limitations**

The initial design intentionally chooses a desktop-focused, light, single-page guide; a system font stack; native links and controls; a data-driven catalogue; an optional profile builder; GitHub Pages `/docs` publication; and no production telemetry.

These are implementation decisions made to optimize time to a usable solution and minimize the guide's own resource consumption.

The palette, size thresholds, usability targets and resource budgets are initial design parameters to be validated, not measured facts.

Browser and OS detection is inherently best-effort. Helium may be indistinguishable from Chrome, and privacy features may reduce or spoof identifiers. Manual selection and explicit fragment URLs are therefore necessary.

A regular webpage cannot reliably inspect or apply privileged browser settings. The site generates instructions, configurations and verification helpers only.

The source and project inventory in this specification is a research starting point inherited from the motivating investigation. The design references for UA detection and GitHub Pages have been checked during specification preparation; the entire performance-settings and external-project catalogue has not been revalidated or executed in this task.

Implementation must perform that verification before public claims or generated recommendations are released.

Ten independent validating pages may not exist for obscure implementation preferences; disclose the evidence gap rather than manufacture corroboration.

No website code, browser configuration or remote publication is created by this specification itself.

**End of specification.**