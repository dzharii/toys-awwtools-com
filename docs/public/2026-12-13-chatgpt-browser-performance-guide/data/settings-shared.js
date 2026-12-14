import { chromiumFamily } from "./browsers.js";
import { setting } from "./records.js";

const motionVerify = "Reload this guide yourself in the target browser. Verify that Reduced motion requested reads Yes. The check is about the media query, not every site animation.";
const motionLimit = "Each site decides which effects to reduce. ChatGPT can still add text, scroll automatically and prepare the conversation for search after the reply.";
const osMotion = (id, value, steps, undo, tradeoffs) => ({
  browsers: chromiumFamily, platforms: [id], value, steps, undo, verify: motionVerify, effect: "Asks websites to use less animation.",
  limitations: motionLimit, tradeoffs, changeScope: "Operating system", sourceIds: ["motion"], exportMappings: { playwright: { reducedMotion: "reduce" } }
});
const firefoxMotion = {
  browsers: ["firefox"], value: 1, settingKey: "ui.prefersReducedMotion", changeScope: "Firefox profile",
  address: "about:config", preferenceSearch: "ui.prefersReducedMotion",
  effect: "Asks websites in this Firefox profile to use less animation.", limitations: motionLimit,
  tradeoffs: "Applies to other websites in this profile; it does not stop automatic scrolling.",
  steps: ["If Firefox shows a warning, accept it only if you intend to edit an advanced preference.", "Record the existing value, if any. Find or create `ui.prefersReducedMotion` as Number (integer) and set it to `1`."],
  verify: motionVerify, undo: "Remove any matching user.js line. In about:config, restore the recorded value or reset the preference if there was no previous override.",
  sourceIds: ["ffmotion", "motion", "ffconfig", "ffpolicy"],
  exportMappings: { userjs: { "ui.prefersReducedMotion": 1 }, firefoxPolicy: { "ui.prefersReducedMotion": 1 }, playwright: { reducedMotion: "reduce" } }
};
export const shared = [
  setting("reduced-motion", "motion", "Reduce motion", "If the animation of words appearing in ChatGPT distracts you, start here. This asks websites to use less animation. ChatGPT can still scroll the page automatically.", {
    scope: "active-tab", priority: "recommended", searchTerms: ["animation", "lag", "cpu", "accessible", "prefers-reduced-motion"],
    variants: [
      { ...firefoxMotion, platforms: ["linux"], versions: "Runtime verified with Firefox 153.8.0esr on Linux.", evidenceStatus: "runtime-verified" },
      { ...firefoxMotion, platforms: ["windows", "macos"], versions: "Shared Firefox desktop source; not runtime-tested on Windows or macOS. Use the verification step on the target build.", evidenceStatus: "source-verified" },
      { ...osMotion("windows", "Animation effects: Off", ["Open Settings > Accessibility > Visual effects on Windows 11.", "Turn Animation effects off. On Windows 10 look under Ease of Access > Display for Show animations in Windows."], "Restore the original Windows animation setting.", "Changes animation for other supported desktop apps."),
        address: "ms-settings:easeofaccess-visualeffects", sourceIds: ["motion", "winsettings"] },
      { ...osMotion("macos", "Reduce motion: On", ["Open System Settings > Accessibility > Motion. On older macOS versions, look under Accessibility > Display.", "Enable Reduce motion."], "Restore the original Reduce motion setting.", "Changes motion for other participating apps."),
        sourceIds: ["motion", "applemotion"] },
      osMotion("linux", "Desktop animations: Off", ["In GNOME Settings > Accessibility, look for Reduce Animation or the animation toggle.", "If using GNOME with GSettings, first record `gsettings get org.gnome.desktop.interface enable-animations`; to turn animations off use `gsettings set org.gnome.desktop.interface enable-animations false`.", "Other desktop environments differ; check which controls your browser follows."], "Restore the value you recorded in the desktop control.", "Desktop-wide change for this account; browser response varies by desktop toolkit."),
      { browsers: ["helium"], platforms: ["linux"], versions: "Helium 0.22.5.1 on Linux; verify newer builds.",
        value: "Force reduced motion", settingKey: "--force-prefers-reduced-motion", address: "chrome://flags/#force-reduced-motion",
        changeScope: "Helium user-data directory", effect: "Asks websites in this Helium instance to use less animation.",
        limitations: motionLimit, tradeoffs: "Changing the flag applies to all profiles in that Helium user-data directory.", restart: "browser",
        steps: ["Paste `chrome://flags/#force-reduced-motion` in the address bar. If the page does not jump to the flag, search for Force reduced motion.", "Select Force reduced motion and relaunch. Alternatively, fully quit and start with `--force-prefers-reduced-motion`."],
        verify: motionVerify, undo: "Reset the flag to Default or remove the startup argument, then fully relaunch.",
        sourceIds: ["chromemotion", "helium", "motion"], evidenceStatus: "runtime-verified", exportMappings: { args: ["--force-prefers-reduced-motion"], playwright: { reducedMotion: "reduce" } } }
    ]
  }),
  setting("graphics-acceleration", "motion", "Keep graphics acceleration available", "Let the browser use your computer's graphics hardware to draw pages and animations when supported. Leave it on if it works. It does not make ChatGPT generate answers faster.", {
    priority: "recommended", searchTerms: ["gpu", "cpu", "software", "compositor"],
    variants: [
      { browsers: ["firefox"], value: "Recommended settings / On", settingKey: "layers.acceleration.disabled", address: "about:preferences#general", steps: ["Open Settings > General > Performance or search Firefox Settings for Performance.", "Leave your settings alone if acceleration is working. Before testing a change, record whether Use recommended performance settings is on and the hardware acceleration value if visible."], effect: "Allows graphics work to use the GPU when supported.", limitations: "Does not stop JavaScript, React or layout.", tradeoffs: "Driver or graphics defects can justify a temporary comparison.", restart: "conditional", verify: "In `about:support`, inspect Graphics > Compositing and the decision log. A software backend may indicate a blocklist, driver or other limitation.", undo: "Restore the recorded performance mode and hardware acceleration value. Do not switch a previously custom setup to recommended settings. Restart if prompted.", sourceIds: ["ffperf", "ffstatic"] },
      ...chromiumFamily.map(browser => ({ browsers: [browser], value: "On / default", settingKey: "HardwareAccelerationModeEnabled", address: `${browser === "edge" ? "edge" : "chrome"}://settings/system`, steps: ["In Settings, search for Graphics acceleration if the System page does not show it.", "Keep Use graphics acceleration when available on if offered. Relaunch if prompted."], effect: "Makes hardware graphics offload available.", limitations: "It does not eliminate JavaScript tasks or guarantee a particular GPU backend.", tradeoffs: "Switch off only to isolate a reproducible driver issue.", restart: "conditional", verify: `In \`${browser === "edge" ? "edge" : "chrome"}://gpu\`, inspect Graphics Feature Status and fallback reasons.`, undo: "Restore the previous graphics setting and restart.", sourceIds: [browser === "edge" ? "edgectrl" : "chromegpu", ...(browser === "helium" ? ["helium"] : [])] }))
    ]
  }),
  setting("isolate-profile", "profiles", "Use a dedicated profile", "Test browser settings without changing your everyday browser setup. The test profile has its own settings and browsing data, so you may need to sign in again. Managed policies can still apply.", {
    searchTerms: ["user-data-dir", "user.js", "autoconfig", "copy", "backup", "policy"],
    variants: [
      { browsers: ["firefox"], value: "Create a new profile", settingKey: "user.js", steps: ["Open `about:profiles`, create a dedicated profile and record its root directory.", "Close that profile before merging selected preferences into its `user.js`. Never overwrite an existing file without a backup.", "Use Firefox Policies or AutoConfig only for intentional installation-wide administration."], effect: "Separates browsing data and applies profile preferences on startup.", limitations: "AutoConfig and managed default policies are not profile import/export.", tradeoffs: "Separate data and sign-in; startup preferences can persist when the line is removed.", verify: "Open the dedicated profile; verify chosen values in `about:config` and managed entries in `about:policies`.", undo: "Close the dedicated profile and reopen the original. Remove added lines and individually reset saved values for rollback.", sourceIds: ["ffprofiles", "ffpolicy", "ffdeploy", "autoconfig"] },
      { browsers: chromiumFamily, value: "Separate user-data directory", settingKey: "--user-data-dir", steps: ["Create a directory reserved for this browser and use a launcher with `--user-data-dir`.", "See the builder for a platform-specific template. Never pass an existing everyday data directory."], effect: "Separates profiles, local state and flags from normal browsing.", limitations: "Policies can still apply outside or inside a dedicated directory.", tradeoffs: "Independent settings and sign-in. Directory persists unless you remove it yourself.", verify: "Check the profile path in `chrome://version` or `edge://version`; don't share the diagnostic page.", undo: "Close the test browser and use your original launcher. Keep the backup and data unless intentionally removing them.", sourceIds: ["chromedir", "chromeflags"] }
    ]
  }),
  setting("shorter-conversation", "chatgpt", "Test a fresh conversation", "If a long ChatGPT conversation feels sluggish, try a new chat or ask for a shorter reply. This gives the page less content to handle. Keep the old chat and summarize any context you need in the new one.", {
    scope: "active-tab", searchTerms: ["lag", "RAM", "long", "React", "indexing"],
    variants: [{ value: "New chat; concise reply", steps: ["Start a separate chat without deleting the original.", "Compare a concise plain-text response with a similarly scoped long or heavily formatted response."], effect: "Can reduce the amount of conversation state and content the page handles.", limitations: "Not a browser switch or a documented way to turn off Markdown rendering or indexing.", tradeoffs: "A fresh chat loses the prior thread's context unless you summarize it.", verify: "Compare responsiveness during streaming and immediately after completion.", undo: "Return to the previous conversation or drop the concise-response instruction.", sourceIds: ["openai"] }]
  })
];
