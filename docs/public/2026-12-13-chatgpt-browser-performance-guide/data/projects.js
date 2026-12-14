export const projects = [
  { group: "Profile collections", name: "Betterfox", publisher: "yokoffing and contributors", browsers: "Firefox", maturity: "Community configuration, not a browser vendor preset",
    url: "https://github.com/yokoffing/Betterfox", description: "Publishes preference sets, including performance and feature overrides; review and adopt individual settings.",
    risk: "Importing the entire set can change behavior unrelated to energy. Back up an existing user.js and read the README before using it." },
  { group: "Profile collections", name: "Arkenfox user.js", publisher: "Arkenfox contributors", browsers: "Firefox", maturity: "Community privacy-focused configuration",
    url: "https://github.com/arkenfox/user.js", description: "Maintains a documented Firefox privacy and security preference collection with setup guidance.",
    risk: "Not a low-power preset. Privacy controls can change refresh behavior or site compatibility." },
  { group: "Website styling", name: "Stylus", publisher: "OpenStyles contributors", browsers: "Firefox and Chromium family", maturity: "Published extension",
    url: "https://github.com/openstyles/stylus", description: "Provides a per-site stylesheet manager and links to supported extension stores.",
    risk: "Inspect its site permissions and any imported styles. Page layout, focus and accessibility can break." },
  { group: "Streaming and history", name: "Butter for ChatGPT", publisher: "SimianW", browsers: "Chromium family", maturity: "Experimental ChatGPT integration; independent safety and maintenance not assessed",
    url: "https://github.com/SimianW/butter", description: "Targets streaming publication and offscreen rendering. The examined throttle defaults to a 250 ms interval.",
    risk: "The integration depends on ChatGPT internals and has site access. The author's combined benchmark is not an independent result.",
    more: { url: "https://github.com/SimianW/butter/blob/main/docs/benchmarks.md", title: "Butter's benchmark methodology",
      description: "Five full repetitions plus an extra interleaved typing/replay repetition, on Linux Chromium 156 without GPU acceleration. Alpha.11 versus control: 76.4 to 11.5 seconds total blocking and 317 to 50 ms p95 streaming frame duration. These are combined changes, not an independent measurement or an effect of batching alone." } },
  { group: "Streaming and history", name: "ChatGPT Virtualiser", publisher: "Nathan Barnard", browsers: "Chrome / Chromium family", maturity: "Community Manifest V3 extension; release and permission status should be rechecked",
    url: "https://github.com/NathanBarnard/chatgpt-virtualiser", description: "Documents reducing the amount of conversation history rendered at once.",
    risk: "Virtualization can affect in-page search, anchors and access to earlier turns; review permissions." }
].map(project => ({ ...project, reviewDate: "2026-12-13" }));
