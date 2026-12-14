import { setting } from "./records.js";

const sleep = {
  browsers: ["edge"], value: "On; 15 minutes if offered", settingKey: "SleepingTabsEnabled, SleepingTabsTimeout", address: "edge://settings/system",
  steps: ["Paste `edge://settings/system` and open the Performance settings.", "Turn on automatic sleeping and select 15 minutes if offered.", "Under Never put these sites to sleep, add a site only if background work is interrupted."],
  effect: "Pauses work in eligible tabs while you are not using them. Sleeping tabs usually resume rather than reload.",
  limitations: "Does not accelerate an active reply. Energy Saver can impose a different timeout.",
  tradeoffs: "Replies or other tasks in a sleeping tab may pause.",
  verify: "Use a spare inactive test tab. Check whether it sleeps and resumes. Managed installations should also check `edge://policy`.",
  undo: "Restore the previous toggle, timeout and exception list.", sourceIds: ["edgeui", "edgesleep", "edgetime"]
};
export const edge = [
  setting("sleeping-tabs", "background", "Put inactive Edge tabs to sleep", "Pause work in tabs you are not using. Sleeping tabs usually resume without reloading. If sleeping interrupts a ChatGPT reply while you are in another tab, add a site exception.", {
    scope: "background", priority: "recommended", searchTerms: ["ram", "sleep", "freeze", "timeout"],
    variants: [
      { ...sleep, platforms: ["windows", "macos"], versions: "Managed policies documented for Edge 88+ on Windows/macOS; UI can vary.",
        exportMappings: { edgePolicy: { SleepingTabsEnabled: true, SleepingTabsTimeout: 900 } } },
      { ...sleep, platforms: ["linux"], status: "version-dependent", versions: "Check the Edge Linux UI; Windows/macOS policy instructions do not apply." }
    ]
  }),
  setting("edge-energy-saver", "background", "Use Edge Energy Saver", "Start with Balanced if Edge offers it. While active, Energy Saver can limit some work in open and background tabs. Movement may look less smooth, and tasks in other tabs may pause.", {
    status: "version-dependent", searchTerms: ["efficiency", "plugged in", "battery", "maximum"], variants: [{
      browsers: ["edge"], value: "Balanced if offered", settingKey: "BatterySaverModeAvailability", address: "edge://settings/system",
      steps: ["Look under System and performance > Performance for Energy Saver.", "Use Balanced when offered. Test Maximum only if less smooth video and earlier sleeping are acceptable.", "Use plugged-in saving only if your build explicitly offers it; do not expect it from the current managed policy."],
      effect: "Limits some visual work and can put unused tabs to sleep sooner while active.",
      limitations: "The Linux UI, hardware, OS power mode and release affect activation. Microsoft lists Linux support for the feature, not for the Edge 160+ managed policy.",
      tradeoffs: "Energy saving may visibly reduce animation and video smoothness or interrupt eligible background tasks.",
      verify: "Check the Energy Saver indicator under the documented power condition and verify background tabs resume as needed.",
      undo: "Restore the original Energy Saver mode and any modified power settings.", sourceIds: ["edgeui", "edgepower"]
    }]
  }),
  setting("edge-managed-energy", "profiles", "Check the current Edge managed Energy Saver policy", "For administrators: check which policy turns on Energy Saver at low battery in your Edge version. It is not an always-on mode, and managed settings can override choices across browser profiles.", {
    status: "version-dependent", priority: "advanced", searchTerms: ["EfficiencyMode", "EfficiencyModeEnabled", "EfficiencyModeOnPowerEnabled", "managed"], variants: [{
      browsers: ["edge"], platforms: ["windows", "macos"], value: "1: unplugged and low battery", settingKey: "BatterySaverModeAvailability",
      versions: "Edge 160+ on Windows/macOS with a battery. The policy is not documented for Linux.",
      steps: ["Check the target version and the Microsoft policy documentation.", "Use the official administrative template or managed preference to configure `BatterySaverModeAvailability=1`.", "Do not add legacy `EfficiencyMode`, `EfficiencyModeEnabled` or `EfficiencyModeOnPowerEnabled` to a new rollout."],
      effect: "Applies the documented low-battery behavior where supported.", limitations: "Not a plugged-in or unconditional mode. The deprecated 2 is treated as 1.",
      tradeoffs: "Managed settings can affect all browser profiles and override user choices.", prerequisites: ["Administrator control and a backup of existing policy."],
      verify: "In `edge://policy`, check the supported policy, value, scope and status. Verify runtime activation separately.",
      undo: "Remove just the configured value through the same management system and reload policy.", sourceIds: ["edgepower", "edgectrl"]
    }]
  }),
  setting("edge-startup-boost", "background", "Disable Startup Boost if available", "Stop Edge from keeping certain startup processes ready in the background. The browser may take longer to open next time. This does not change how a page scrolls or updates while Edge is open.", {
    scope: "background", status: "version-dependent", variants: [{
      browsers: ["edge"], platforms: ["windows"], value: "Off", settingKey: "StartupBoostEnabled", address: "edge://settings/system",
      steps: ["Open `edge://settings/system` on a supported Windows build.", "Turn Startup Boost off if offered."],
      effect: "Stops Edge from keeping some processes ready for its next launch.", limitations: "Does not change how open pages are drawn.", tradeoffs: "Starting Edge can take longer.", verify: "Check Startup Boost is Off in the System settings.",
      undo: "Restore the previous Startup Boost setting.", sourceIds: ["edgeui", "edgectrl"]
    }]
  })
];
