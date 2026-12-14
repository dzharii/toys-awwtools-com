import { setting } from "./records.js";

export const helium = [
  setting("helium-scroll", "motion", "Test immediate Helium scrolling", "If Helium offers this option, Page Down may jump rather than glide. Try it if the browser's scroll animation distracts you. ChatGPT can still move the page as a reply appears.", {
    scope: "active-tab", status: "version-dependent", searchTerms: ["scroll", "motion", "flag"], variants: [{
      browsers: ["helium"], platforms: ["linux"], value: "Disabled", settingKey: "smooth-scrolling", address: "chrome://flags/#smooth-scrolling",
      versions: "Flag exposed in Helium 0.22.5.1 Linux; behavior can vary.",
      steps: ["If the flags page does not jump to the entry, search for Smooth Scrolling.", "Set Disabled and relaunch; leave unrelated flags at Default."],
      effect: "Makes browser-controlled scrolling jump instead of glide when the flag works.", limitations: "ChatGPT can still scroll the page automatically.", tradeoffs: "Scrolling may feel abrupt.", restart: "browser",
      verify: "Compare Page Down on a static page after relaunch.", undo: "Restore Default and relaunch.", sourceIds: ["helium", "chromeflags"]
    }]
  }),
  setting("helium-energy", "background", "Check whether Helium Energy Saver activates", "Look for Helium's Energy Saver indicator before trying a frame cap. When active, the mode can limit visual and background work. Seeing a frame-rate option does not mean saving is active.", {
    status: "version-dependent", searchTerms: ["battery", "fps", "energy"], variants: [{
      browsers: ["helium"], value: "Check the indicator if offered", settingKey: "Energy Saver",
      versions: "Helium builds can differ from Chrome; unconditional activation has not been runtime verified.",
      steps: ["Look for Energy Saver in `chrome://settings/performance` and the toolbar.", "Check under the documented battery condition for your build and hardware.", "If unsupported, use reduced motion and avoid changing battery simulation flags."],
      effect: "Existing Energy Saver activation is a prerequisite for its custom FPS cap.", limitations: "A settings component or available flag is not proof of activation.",
      tradeoffs: "Animation and background tasks may be restricted if active.", verify: "Check the browser indicator; separately measure visible callback timing when evaluating a cap.",
      undo: "Restore the previous mode if you changed it; otherwise no change to undo.", sourceIds: ["helium", "heliumfps", "batterysource"]
    }]
  }),
  setting("helium-fps", "advanced", "Test Helium's Energy Saver frame cap", "If Energy Saver is active, try 30 frames per second first, then compare 15. Movement may look less smooth if the cap takes effect. This setting does not turn on Energy Saver or set ChatGPT's reply speed.", {
    scope: "active-tab", status: "experimental", priority: "advanced", searchTerms: ["fps", "Hz", "battery", "frame rate", "energy-saver-fps-limit"],
    variants: [{
      browsers: ["helium"], platforms: ["linux"], value: 30, settingKey: "--energy-saver-fps-limit",
      versions: "Upstream patch accepts positive integers; flag observed on Helium 0.22.5.1 Linux. Actual throttling was not measured.",
      steps: ["In a dedicated instance, first verify Energy Saver is active.", "Fully quit that instance, then start it with `--energy-saver-fps-limit=30`.", "Compare with `15` only after verifying the 30 FPS test. A positive integer may be accepted without being effective."],
      effect: "Overrides the frame-sink throttling rate used by active Energy Saver in the examined source.",
      limitations: "Does not activate Energy Saver or change React publication frequency. Other builds may not expose the same implementation.",
      tradeoffs: "Movement may look less smooth or respond less quickly.", prerequisites: ["An active Energy Saver mode and a dedicated profile."], restart: "browser",
      verify: "Check activation and compare callback cadence in a visible tab where observable. This does not measure compositor presentation.",
      undo: "Remove the argument or restore the flags UI to Default and fully relaunch.", sourceIds: ["heliumfps", "helium", "batterysource", "raf"], evidenceStatus: "source-verified"
    }]
  })
];
