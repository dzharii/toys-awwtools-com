import { setting } from "./records.js";

function pref(id, category, title, summary, key, value, fields, meta = {}) {
  const literal = JSON.stringify(value);
  return setting(id, category, title, summary, {
    ...meta,
    variants: [{
      browsers: ["firefox"], settingKey: key, value, address: "about:config", undo: `Remove any matching user.js line and restore or reset \`${key}\` in about:config.`,
      steps: ["Paste `about:config` in the address bar.", `Find \`${key}\` and set it to \`${literal}\`.`],
      exportMappings: { userjs: { [key]: value }, firefoxPrefs: { [key]: value } }, ...fields
    }]
  });
}
const net = [
  ["link-prefetch", "Disable link prefetch", "network.prefetch-next", false, "Skips advance downloads requested by supported link hints.", "Skip advance downloads that websites request for links they expect you to follow. Firefox may download less for pages you never open, but a link you do click may load more slowly."],
  ["dns-prefetch", "Disable DNS prefetch", "network.dns.disablePrefetch", true, "Skips early website address lookups through DNS prefetching.", "Skip early lookups that turn website names into network addresses. Firefox can still look up a site when you open it, so a first visit may take longer."],
  ["network-predictor", "Disable the network predictor", "network.predictor.enabled", false, "Skips early network preparation based on previous visits.", "Stop Firefox from using its network predictor to prepare for likely requests, such as to sites a familiar page often connects to. Those requests may take longer when needed."],
  ["speculative-connections", "Stop speculative HTTP connections", "network.http.speculative-parallel-limit", 0, "Skips early connections made through this Firefox mechanism.", "Stop this Firefox feature from opening HTTP connections ahead of a request. Firefox can still connect when you navigate, but you may wait longer while it opens the connection."],
  ["addressbar-connections", "Stop address-bar speculative connections", "browser.urlbar.speculativeConnect.enabled", false, "Skips early connections to address-bar suggestions.", "Stop Firefox from opening an early connection to a suggested site while you type in the address bar. Following a suggestion may take longer; other connection features are unchanged."]
];
export const firefox = [
  pref("smooth-scrolling", "motion", "Turn off smooth scrolling", "If scrolling through a long chat feels distracting, try turning off the browser's scroll animation. Page Down may jump instead of gliding. ChatGPT can still follow the latest text automatically.", "general.smoothScroll", false, {
    effect: "Makes browser-controlled scrolling jump instead of glide.", limitations: "A site can still request smooth scrolling or move the page as a reply appears.",
    tradeoffs: "Scrolling can feel abrupt.", verify: "Use Page Down on a long static page and compare. Check the saved Boolean if the input device behaves differently.", sourceIds: ["ffprefs", "ffconfig"]
  }, { scope: "active-tab", searchTerms: ["scroll", "animation"] }),
  pref("firefox-refresh-rate", "advanced", "Test a lower refresh-driver rate", "Test whether Firefox updates page visuals less often. Compare 30 Hz with Automatic before trying 15 Hz. This does not set your monitor's refresh rate or control when ChatGPT adds new text.", "layout.frame_rate", 30, {
    versions: "Source-reviewed Firefox desktop. Confirm effective behavior on your build, display backend and privacy configuration.", prerequisites: ["Use a dedicated profile. Record its initial value, usually -1."],
    steps: ["Paste `about:config` and find `layout.frame_rate`.", "Start with `30` as a Number. Compare `15` only if reduced smoothness is acceptable.", "Use `-1` for automatic. Never use `0` for power savings; it selects ASAP testing behavior."],
    effect: "Requests software refresh scheduling at the chosen positive rate (30 Hz gives about 33 ms between ticks; 15 Hz about 67 ms).",
    limitations: "Not a guarantee about compositing or React publication. Native vsync, Wayland and fingerprinting protection can change behavior. Do not disable privacy protection or change `widget.wayland.vsync.enabled` to force it.",
    tradeoffs: "Scrolling and video may look less smooth, and on-screen changes may feel delayed.", restart: "conditional",
    verify: "Compare the guide's visible callback measurement before and after. Relaunch if behavior did not change. If the change is not observable, restore Automatic.",
    sourceIds: ["ffrefresh", "silk", "wayland", "rfp", "raf"], evidenceStatus: "source-verified"
  }, { scope: "active-tab", status: "experimental", priority: "advanced", searchTerms: ["FPS", "frame rate", "vsync", "wayland", "x11", "cpu"] }),
  pref("animated-images", "network", "Stop animated image loops", "Make supported animated images, such as looping GIFs, stay still or play once. This does not stop videos or ChatGPT's text animation. A still image can hide part of an animation that explains a step.", "image.animation_mode", "none", {
    steps: ["Paste `about:config` and find `image.animation_mode`.", "Set the String to `none` for still images or `once` to play one iteration."],
    effect: "Makes supported animated images stay still or play once.", limitations: "Does not stop videos, CSS motion or streamed text.", tradeoffs: "A still image may hide a step in an animated tutorial.", verify: "Open a known looping GIF and verify it stays still with none.", sourceIds: ["ffprefs", "ffimage"]
  }),
  pref("autoplay", "network", "Block audio and video autoplay", "Stop audio and video from starting on their own unless you allow an exception. You can still press Play when you want. This does not affect ChatGPT text replies.", "media.autoplay.default", 5, {
    address: "about:preferences#privacy",
    steps: ["In Settings > Privacy & Security > Permissions, open Autoplay settings.", "Choose Block Audio and Video. The integer value is `5`."],
    effect: "Stops audio and video from starting automatically unless allowed for that site.", limitations: "Media can still play when you click Play. This does not affect text replies.", tradeoffs: "You may need to press Play.", verify: "Check the Autoplay default in Settings and test on a media page without an exception.",
    undo: "Restore the prior Autoplay default and any site exceptions you changed. Remove the related startup preference if present.", sourceIds: ["ffmedia", "ffstatic"]
  }),
  setting("tab-unloading", "background", "Unload inactive tabs", "Free memory by unloading tabs you are not using. An unloaded page has to reload when you return. Avoid unloading ChatGPT while it is still writing a reply.", {
    scope: "background", searchTerms: ["RAM", "memory saver", "discard", "sleep"],
    variants: ["linux", "windows", "macos"].map(platform => ({
      browsers: ["firefox"], platforms: [platform], value: platform === "linux" ? "Unload spare tabs manually" : "On / default",
      settingKey: "browser.tabs.unloadOnLowMemory",
      steps: ["Use `about:unloads` or an inactive tab's Unload Tab menu where offered.", platform === "linux" ?
        "Leave the Linux low-memory preference at its packaged default; Firefox source defaults it to false here." :
        "Retain `browser.tabs.unloadOnLowMemory=true` to permit supported automatic unloading under memory pressure."],
      effect: "Frees memory from tabs you are not using.", limitations: "It does not speed up an active reply. Automatic unloading depends on your platform.",
      tradeoffs: "Unloaded pages reload when you return. Avoid unloading a tab while it is generating a reply.",
      verify: "Unload a spare tab and check that opening it reloads. The preference alone does not prove automatic unloading happened.",
      undo: "Restore any preference override and revisit a manually unloaded tab to reload it.", sourceIds: ["ffunload", "ffbrowser"],
      exportMappings: platform === "linux" ? {} : { userjs: { "browser.tabs.unloadOnLowMemory": true }, firefoxPrefs: { "browser.tabs.unloadOnLowMemory": true } }
    }))
  }),
  ...net.map(([id, title, key, value, effect, summary]) => pref(id, "network", title, summary, key, value, {
    effect, limitations: "Other advance network features still work. This does not change how ChatGPT displays incoming text.",
    tradeoffs: "Pages may take longer to open.", verify: `Check \`${key}\` in about:config. For network-level confirmation, compare a controlled page with only this mechanism enabled.`,
    sourceIds: ["ffnet", "ffprefs"]
  }, { scope: "browser", searchTerms: ["speculative", "network", "preload", "battery"] })),
  pref("firefox-site-css", "chatgpt", "Test a scoped Firefox stylesheet", "Try removing background blur and some scroll animation on ChatGPT only. The site can still move the page during a reply. Test in a separate profile and check that the message box and keyboard controls still work.", "toolkit.legacyUserProfileCustomizations.stylesheets", true, {
    steps: ["In a disposable Firefox profile, enable `toolkit.legacyUserProfileCustomizations.stylesheets`.", "Create `chrome/userContent.css` under that profile, or back up and manually merge into the existing file.", "Use the scoped stylesheet output in the profile builder. Restart Firefox."],
    effect: "With the optional stylesheet, removes background blur effects and CSS smooth scrolling on ChatGPT.", limitations: "ChatGPT can still move the page itself, lay out new reply text, and index the conversation after the reply.",
    tradeoffs: "Site updates may affect how it looks or works; check keyboard controls and the message box.", restart: "browser", prerequisites: ["Dedicated profile and a backup if a file exists."],
    verify: "After restart, check smooth scrolling, composer, keyboard focus, menus, code and responsive layout.", undo: "Remove only the added CSS and reset the preference if you enabled it solely for this test. Restart.",
    sourceIds: ["ffconfig", "ffstatic", "ffprofiles"], evidenceStatus: "experimental",
    exportMappings: { userjs: { "toolkit.legacyUserProfileCustomizations.stylesheets": true }, css: true }
  }, { scope: "active-tab", status: "experimental", priority: "advanced", searchTerms: ["stylesheet", "userContent.css", "paint"] })
];
