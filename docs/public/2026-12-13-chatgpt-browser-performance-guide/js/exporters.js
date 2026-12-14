export const formatNames = {
  manual: "Manual checklist", userjs: "Firefox user.js", css: "Firefox userContent.css", args: "Browser arguments",
  shell: "Dedicated profile commands", firefoxPolicy: "Firefox policies.json", chromePolicy: "Chrome policy values (supported builds)",
  edgePolicy: "Edge managed policy values", playwright: "Playwright configuration"
};
export const managedFormats = ["firefoxPolicy", "chromePolicy", "edgePolicy"];
const stylesheet = `@-moz-document domain("chatgpt.com") {
  :root, main { scroll-behavior: auto !important; }
  main [class*="backdrop-blur"] { backdrop-filter: none !important; }
}
`;
const allowedArgs = new Set(["--force-prefers-reduced-motion", "--energy-saver-fps-limit=30", "--energy-saver-fps-limit=15"]);
const prefs = new Map(Object.entries({
  "ui.prefersReducedMotion": [1],
  "general.smoothScroll": [false],
  "layout.frame_rate": [15, 30],
  "image.animation_mode": ["none"],
  "media.autoplay.default": [5],
  "browser.tabs.unloadOnLowMemory": [true],
  "network.prefetch-next": [false],
  "network.dns.disablePrefetch": [true],
  "network.predictor.enabled": [false],
  "network.http.speculative-parallel-limit": [0],
  "browser.urlbar.speculativeConnect.enabled": [false],
  "toolkit.legacyUserProfileCustomizations.stylesheets": [true]
}));
const policies = {
  firefoxPolicy: new Map([["ui.prefersReducedMotion", [1]]]),
  chromePolicy: new Map([["HighEfficiencyModeEnabled", [true]], ["MemorySaverModeSavings", [1, 2]], ["NetworkPredictionOptions", [2]]]),
  edgePolicy: new Map([["SleepingTabsEnabled", [true]], ["SleepingTabsTimeout", [900]]]),
  playwright: new Map([["reducedMotion", ["reduce"]]])
};
export const validMapping = (type, data) => {
  if (type === "css") return data === true;
  if (type === "args") return Array.isArray(data) && data.length > 0 && data.every(arg => allowedArgs.has(arg));
  const allowed = type === "userjs" || type === "firefoxPrefs" ? prefs : Object.hasOwn(policies, type) ? policies[type] : null;
  return allowed && data && typeof data === "object" && !Array.isArray(data) && Object.keys(data).length > 0 &&
    Object.entries(data).every(([key, value]) => allowed.get(key)?.includes(value));
};
export function mappingsFor(option) {
  const { id, value, record } = option;
  if (/^firefox-(?:15|30)$/.test(id)) return { userjs: { "layout.frame_rate": value }, firefoxPrefs: { "layout.frame_rate": value } };
  if (/^helium-(?:15|30)$/.test(id)) return { args: [`--energy-saver-fps-limit=${value}`] };
  return record.exportMappings;
}

const supports = (mappings, format) => {
  if (format === "manual") return true;
  if (format === "shell") return Boolean(mappings.userjs || mappings.args);
  if (format === "playwright") return Boolean(mappings.playwright || mappings.firefoxPrefs);
  return Boolean(mappings[format]);
};
export const availableFormats = (options, managed = false) => Object.keys(formatNames).filter(format =>
  (!managedFormats.includes(format) || managed) && options.some(option => supports(mappingsFor(option), format)));

const json = data => `${JSON.stringify(data, null, 2)}\n`;
const userjs = data => Object.entries(data).map(([key, value]) => `user_pref(${JSON.stringify(key)}, ${JSON.stringify(value)});`).join("\n") + "\n";
const commands = {
  firefox: { linux: "firefox", macos: "/Applications/Firefox.app/Contents/MacOS/firefox", windows: "Mozilla Firefox\\firefox.exe" },
  chromium: { linux: "chromium", macos: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", windows: "Google\\Chrome\\Application\\chrome.exe" },
  edge: { linux: "microsoft-edge", macos: "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", windows: "Microsoft\\Edge\\Application\\msedge.exe" },
  helium: { linux: "helium", macos: "/Applications/Helium.app/Contents/MacOS/Helium", windows: "Helium\\helium.exe" }
};
function shell({ browser, os }, preferences, args) {
  const executable = commands[browser][os];
  if (os === "windows") {
    const lines = [
      "$ErrorActionPreference = 'Stop'",
      `# Change this example path to the actual ${browser} executable if needed.`,
      `$exe = Join-Path \${env:ProgramFiles${browser === "edge" ? "(x86)" : ""}} '${executable}'`,
      "if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw 'Set $exe to the installed executable.' }",
      "$profileDir = Join-Path $env:LOCALAPPDATA ('chatgpt-guide-' + [guid]::NewGuid())",
      "New-Item -ItemType Directory -Path $profileDir -ErrorAction Stop | Out-Null"
    ];
    if (browser === "firefox") lines.push("$preferences = @'", userjs(preferences).trimEnd(), "'@",
      "Set-Content -LiteralPath (Join-Path $profileDir 'user.js') -Value $preferences -Encoding ascii",
      "& $exe -no-remote -profile $profileDir");
    else lines.push(`& $exe "--user-data-dir=$profileDir"${args.length ? ` ${args.map(arg => `'${arg}'`).join(" ")}` : ""}`);
    return lines.join("\n") + "\n";
  }
  const lines = ["set -eu", "# Adjust the example executable to match your installed package.",
    `exe='${executable}'`, 'command -v "$exe" >/dev/null 2>&1 || { printf "%s\\n" "Set exe to the installed browser." >&2; exit 1; }',
    "umask 077", 'profile_dir=$(mktemp -d "$HOME/chatgpt-guide.XXXXXXXX")'];
  if (browser === "firefox") lines.push('cat > "$profile_dir/user.js" <<\'GUIDE_PREFS\'', userjs(preferences).trimEnd(), "GUIDE_PREFS", '"$exe" -no-remote -profile "$profile_dir"');
  else lines.push(`"$exe" "--user-data-dir=$profile_dir"${args.length ? ` ${args.map(arg => `'${arg}'`).join(" ")}` : ""}`);
  return lines.join("\n") + "\n";
}

export function exportProfile(environment, options, format) {
  if (!Object.hasOwn(commands, environment.browser) || !Object.hasOwn(commands[environment.browser], environment.os) ||
      !availableFormats(options, true).includes(format)) throw new Error("Unsupported export target.");
  const included = [];
  const manual = [];
  const collected = {};
  const args = new Set();
  for (const option of options) {
    const mappings = mappingsFor(option);
    if (Object.entries(mappings).some(([key, value]) => !validMapping(key, value))) throw new Error("Unsupported configuration value.");
    (supports(mappings, format) ? included : manual).push(option);
    for (const [key, value] of Object.entries(mappings)) {
      if (key === "args") { value.forEach(arg => args.add(arg)); continue; }
      if (key === "css") continue;
      const group = collected[key] ??= {};
      for (const [name, next] of Object.entries(value)) {
        if (Object.hasOwn(group, name) && group[name] !== next) throw new Error("Configuration values conflict.");
        group[name] = next;
      }
    }
  }
  const outputs = {
    manual: ["browser-settings-checklist.txt", () => options.map(option => {
      const s = option.record;
      const steps = s.steps.join("\n   ").replace(/`/g, "");
      return `${s.title}: ${option.value}\n   ${steps}\n   Verify: ${s.verify.replace(/`/g, "")}\n   Undo: ${s.undo.replace(/`/g, "")}`;
    }).join("\n\n") + "\n", "Follow each item in the target browser or OS. Change one setting at a time."],
    userjs: ["user.js", () => userjs(collected.userjs), "Close the dedicated Firefox profile. Back up and merge into its root user.js. Do not replace an existing file."],
    css: ["userContent.css", () => stylesheet, "Back up and merge into chrome/userContent.css in the dedicated Firefox profile. Enable the stylesheet preference separately and restart."],
    args: ["browser-arguments.txt", () => [...args].join("\n") + "\n", "Use these as startup arguments in a dedicated user-data directory. Use the dedicated commands for a safe separate launch. Verify in the target build."],
    shell: [`${environment.browser}-${environment.os}-dedicated-profile.${environment.os === "windows" ? "ps1" : "sh"}.txt`,
      () => shell(environment, collected.userjs ?? {}, [...args]), "Review this plain-text example, adjust the executable path, then run it in PowerShell or a POSIX shell as appropriate. Each run creates a fresh directory; keep the printed path from browser diagnostics for reuse."],
    firefoxPolicy: ["policies.json", () => json({ policies: { Preferences: Object.fromEntries(Object.entries(collected.firefoxPolicy).map(([key, Value]) => [key, { Value, Type: typeof Value === "number" ? "number" : typeof Value, Status: "default" }])) } }),
      "Administrator only. Back up and merge with installation distribution/policies.json (or the documented Linux system path). Check about:policies after restart. Applies beyond a single profile."],
    chromePolicy: ["chromium-performance-policy.json", () => json(collected.chromePolicy),
      environment.os === "linux" ? "Administrator only. These values are documented for Google Chrome. Use /etc/opt/chrome/policies/managed/ for Chrome. For Chromium, first confirm the keys and policy location with your distributor, often /etc/chromium/policies/managed/. Do not overwrite a file or duplicate managed keys. Check chrome://policy for unsupported or ignored keys." :
        `Administrator only. The values are documented for Google Chrome; do not deploy to a Chromium package without checking its support. Use ${environment.os === "windows" ? "the vendor's Windows administrative templates or policy registry" : "managed macOS preferences or a configuration profile"} and check chrome://policy. JSON is a values reference, not an import file.`],
    edgePolicy: ["edge-managed-policy-values.json", () => json(collected.edgePolicy),
      `Administrator only. Use ${environment.os === "windows" ? "Microsoft Edge ADMX, Group Policy or Intune" : "managed Microsoft Edge macOS preferences"} and check edge://policy. JSON is a values reference, not an import file.`],
    playwright: ["playwright-profile.mjs.txt", () => {
      const engine = environment.browser === "firefox" ? "firefox" : "chromium";
      const settings = { headless: false, ...collected.playwright };
      if (collected.firefoxPrefs && engine === "firefox") settings.firefoxUserPrefs = collected.firefoxPrefs;
      return `import { ${engine} } from "playwright";\n\nconst context = await ${engine}.launchPersistentContext(\n  "./${engine}-chatgpt-guide-test",\n  ${JSON.stringify(settings, null, 2).replace(/\n/g, "\n  ")}\n);\n// Close the context when the local test is finished.\n`;
    }, "Developer example for Playwright's installed engine, not an export of OS settings, normal Edge or Helium. Run only with a disposable test profile and browse manually."]
  };
  const [filename, text, where] = outputs[format];
  const rollback = managedFormats.includes(format) ? "Remove only the keys you added and reload or restart. Retain existing policy."
    : "Return to the normal profile or launcher. For Firefox, remove added startup lines and also reset their persisted values in about:config.";
  return { filename, text: text(), where, rollback, included, manual };
}
