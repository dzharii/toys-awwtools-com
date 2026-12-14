import { setting } from "./records.js";

const chromePlatforms = ["windows", "macos", "linux"];
const memory = (browser) => ({
  browsers: [browser], value: "Balanced if offered", settingKey: "HighEfficiencyModeEnabled, MemorySaverModeSavings", status: "version-dependent", address: "chrome://settings/performance",
  versions: browser === "chromium" ? "Documented for Google Chrome. Generic Chromium packages can omit the UI or policies; verify the build before relying on either." : "Check your Helium build; inherited policy support is not assumed.",
  steps: ["Paste `chrome://settings/performance` in the address bar.", "If Memory Saver is absent, skip this setting. Otherwise, enable it and choose Balanced if offered.", "Use Always keep these sites active for ChatGPT only if background generation is affected."],
  effect: "Frees memory by unloading eligible tabs you are not using.", limitations: "Does not speed up the reply you are watching. Availability and exceptions vary by build.",
  tradeoffs: "Tabs may reload when you return.", verify: "Check the selected mode. Revisit an eligible inactive test tab after it is discarded and check whether it reloads.",
  undo: "Restore the prior Memory Saver mode and remove any test exception.", sourceIds: ["chromeui", "chromemem", "chromelevel", ...(browser === "helium" ? ["helium"] : [])],
  prerequisites: browser === "chromium" ? ["For a managed setup, MemorySaverModeSavings only applies when Memory Saver is enabled. Check policy support in the target build."] : [],
  ...(browser === "chromium" ? { exportMappings: { chromePolicy: { HighEfficiencyModeEnabled: true, MemorySaverModeSavings: 1 } } } : {})
});
const preload = (browser) => ({
  browsers: [browser], value: "Off", settingKey: "NetworkPredictionOptions",
  steps: [`In ${browser === "edge" ? "Edge" : "your browser"} Settings, search for \`preload pages\`.`, "Turn page preloading off if available."],
  effect: "Stops the browser from preparing some pages before you open them.", limitations: "Does not disable all advance network activity or change how ChatGPT displays incoming text.",
  tradeoffs: "Pages that would have been prepared may take longer to open.", verify: "Check that the control reads Off. For a managed rollout, check `chrome://policy` or `edge://policy` as appropriate.",
  undo: "Restore the previous preloading mode or remove the policy you set.", sourceIds: browser === "edge" ? ["edgectrl"] : ["chromeui", "chronet", ...(browser === "helium" ? ["helium"] : [])],
  ...(browser === "chromium" ? { exportMappings: { chromePolicy: { NetworkPredictionOptions: 2 } } } : { status: "version-dependent" })
});
export const chromium = [
  setting("chromium-launch-motion", "motion", "Force reduced motion at browser start", "Ask websites to use less animation in a dedicated browser session without changing your desktop settings. Where supported, it applies to every site in that session. A browser that is already running may ignore the option.", {
    scope: "active-tab", status: "version-dependent", searchTerms: ["flag", "prefers-reduced-motion", "animation"],
    variants: [{ browsers: ["chromium", "edge"], value: "--force-prefers-reduced-motion", settingKey: "--force-prefers-reduced-motion", changeScope: "Browser instance",
      versions: "Chromium 158 source; verified in Helium Linux, not every downstream product.",
      steps: ["Fully quit the target browser, or start a distinct user-data directory.", "Add `--force-prefers-reduced-motion` to its startup arguments using the actual packaged launcher.", "In Edge, prefer the OS setting if the flag does not work."],
      effect: "Asks websites to use less animation in a browser that supports the startup option.", limitations: "A browser that is already running may ignore the option. Sites can still animate.",
      tradeoffs: "Applies across sites in that browser instance.", restart: "browser", verify: "In the new instance, confirm the guide says Reduced motion requested: Yes.",
      undo: "Remove the argument, fully quit and reopen the target instance.", sourceIds: ["chromemotion", "chromeflags", "chromedir"],
      evidenceStatus: "source-verified", exportMappings: { args: ["--force-prefers-reduced-motion"], playwright: { reducedMotion: "reduce" } }
    }]
  }),
  setting("memory-saver", "background", "Use Balanced Memory Saver", "Free memory from tabs you are not using without choosing the strongest mode. Those tabs may reload when you return. This does not speed up the ChatGPT reply you are watching.", {
    scope: "background", priority: "recommended", searchTerms: ["ram", "sleep", "discard", "background"], variants: ["chromium", "helium"].map(memory)
  }),
  setting("memory-saver-maximum", "background", "Try Maximum Memory Saver", "Free memory sooner by unloading eligible unused tabs more aggressively than Balanced. Tabs may reload more often when you return to them, and background tasks may be interrupted.", {
    scope: "background", searchTerms: ["RAM", "maximum", "discard"],
    variants: [{ ...memory("chromium"), value: "Maximum if offered", steps: ["Open `chrome://settings/performance` and enable Memory Saver if this build offers it.", "Choose Maximum if available. Exempt an important generating site only if needed."],
      effect: "Frees memory sooner by unloading eligible unused tabs more aggressively.", tradeoffs: "Tabs may reload more often and background tasks may be interrupted.", exportMappings: { chromePolicy: { HighEfficiencyModeEnabled: true, MemorySaverModeSavings: 2 } } }]
  }),
  setting("preload-pages", "network", "Turn off speculative page preloading", "Stop the browser from preparing some pages before you visit them. This avoids work for pages you might never open, but a page you do open may take longer to appear.", {
    searchTerms: ["prediction", "speculative", "battery", "network prefetch"], variants: ["chromium", "edge", "helium"].map(preload)
  }),
  setting("chrome-energy-saver", "background", "Enable Chrome Energy Saver on battery", "On supported devices, Chrome can limit some background work and visual updates while Energy Saver is active. Animations and video may look less smooth. This is separate from how fast ChatGPT writes a reply.", {
    status: "version-dependent", searchTerms: ["battery", "fps", "energy"],
    variants: [
      { browsers: ["chromium"], platforms: chromePlatforms.filter(os => os !== "linux"), value: "On when unplugged (if offered)", settingKey: "BatterySaverModeAvailability",
        versions: "Google Chrome on supported battery-equipped devices. Generic Chromium menus can differ.", address: "chrome://settings/performance",
        steps: ["Open `chrome://settings/performance`.", "Turn Energy Saver on and choose when unplugged, if offered."],
        effect: "Limits some background work and can make visual updates less frequent while active.", limitations: "Does not mean ChatGPT sends or displays fewer text updates. Managed policy 0 disables; 1 activates below threshold on battery. Since Chrome 121, deprecated policy value 2 behaves like 1. None of these policy values is internal state 3.",
        tradeoffs: "Animation and video may be less smooth.", verify: "Unplug an eligible device and check Chrome's Energy Saver indicator.", undo: "Restore the previous Energy Saver setting and remove any introduced policy.", sourceIds: ["chromeui", "chromepower", "batterysource"] },
      { browsers: ["chromium"], platforms: ["linux"], value: "No supported Chrome UI claim", status: "unavailable", versions: "Google's Chrome documentation does not list Linux for this UI.",
        summary: "Google does not list Linux for Chrome's Energy Saver controls. Try reduced motion for distracting animations, or Memory Saver for idle tabs if your browser offers it.",
        steps: ["Do not use a hidden flag to assume the UI is available.", "Use reduced motion or Memory Saver instead; check your distribution's documentation for a build-specific implementation."],
        effect: "Avoids deploying an unsupported assumption.", limitations: "Upstream source may include a mechanism without supporting this hardware or release.", tradeoffs: "No native battery mode recommendation for this target.", verify: "Check the vendor's support list and actual Settings UI.", undo: "No change to undo.", sourceIds: ["chromeui", "batterysource"] }
    ]
  }),
  setting("background-apps", "background", "Stop apps running after closing the browser", "Stop eligible apps or extensions from keeping the browser running after you close its windows. Their notifications or background tasks may stop. This does not make an open page faster.", {
    scope: "background", status: "version-dependent", searchTerms: ["background", "startup boost", "battery"],
    variants: ["chromium", "edge"].map(browser => ({ browsers: [browser], value: "Off if offered", settingKey: "BackgroundModeEnabled",
      steps: [`Search Settings for \`${browser === "edge" ? "Continue running background extensions and apps" : "Continue running background apps"}\`.`, "Turn it off if available and then close the browser normally."],
      effect: "Stops eligible background apps from keeping the browser alive after its windows close.", limitations: "Does not restrict a visible browser window or replace a full quit for startup flags.",
      tradeoffs: "Background notifications and extension activity can stop.", verify: "Check the setting and confirm your required background tasks do not depend on it.",
      undo: "Restore the previous background-app setting.", sourceIds: [browser === "edge" ? "edgectrl" : "chromebg"] }))
  }),
  setting("chromium-internal-saver", "advanced", "Read about unconditional internal Battery Saver", "Chromium code has an internal option for keeping Battery Saver on regardless of battery status. It is not a supported setting. Editing it may do nothing or leave a test profile unusable.", {
    status: "experimental", priority: "advanced", searchTerms: ["battery", "local state", "always on", "state 3"], variants: [{
      browsers: ["chromium", "helium"], value: "Internal state 3 (not exported)", settingKey: "performance_tuning.battery_saver_mode.state",
      versions: "Chromium 158.0.8127.88 source; not runtime-confirmed as a reliable user override.",
      steps: ["Use only a disposable user-data directory and fully quit the browser before any test.", "Keep an untouched backup of `Local State`. If independently testing the internal integer `3`, use a JSON parser and validate the immediate output before loading it.", "Do not copy or overwrite normal profile files, and do not mix this with the managed activation policy."],
      effect: "The inspected source represents unconditional activation as internal state 3.",
      limitations: "Not a public API. Availability checks, policies or a changed build can override or remove it.", tradeoffs: "Internal edits can be discarded or leave a test profile unusable.",
      restart: "browser", verify: "Check Energy Saver's indicator and compare a visible callback baseline. A saved integer is not proof of activation.",
      undo: "Fully close the disposable browser and restore the untouched backup; reopen your normal browser without this test directory.",
      sourceIds: ["batteryprefs", "batterysource", "chromepower"], evidenceStatus: "source-verified"
    }]
  })
];
