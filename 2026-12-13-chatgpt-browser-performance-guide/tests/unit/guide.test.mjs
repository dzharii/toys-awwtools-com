import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { fromSite } from "../../scripts/paths.mjs";
import { linuxFirefox, windowsEdge, macChrome, linuxHelium, android, ios, chromeOS, safari } from "../fixtures/agents.mjs";

const { detectEnvironment } = await fromSite("js/environment.js");
const { fragment, parseFragment, resolveEnvironment } = await fromSite("js/url-state.js");
const { resolveCatalogue, searchCatalogue } = await fromSite("js/catalogue.js");
const { profileOptions, presetSelection, resolveSelection } = await fromSite("js/profile-builder.js");
const { availableFormats, exportProfile, validMapping } = await fromSite("js/exporters.js");

test("detection is conservative, including Chrome-like Helium and unsupported platforms", () => {
  for (const [userAgent, browser, os] of [
    [linuxFirefox, "firefox", "linux"], [windowsEdge, "edge", "windows"], [macChrome, "chromium", "macos"],
    [linuxHelium, "chromium", "linux"], [android, null, null], [ios, null, null], [chromeOS, null, null], [safari, null, "macos"],
    ["", null, null], [`${macChrome} Firefox/1`, null, "macos"], [`${macChrome} OPR/1`, null, "macos"]
  ]) {
    const actual = detectEnvironment({ userAgent });
    assert.deepEqual([actual.browser, actual.os], [browser, os], userAgent);
  }
  assert.deepEqual(detectEnvironment({ userAgentData: { brands: [{ brand: "Chromium" }, { brand: "Microsoft Edge" }], platform: "Windows" } }),
    { browser: "edge", os: "windows", desktop: true, reason: null });
  assert.equal(detectEnvironment({ userAgentData: { platform: "constructor" } }).os, null);
});

test("fragments are canonical, validated independently and override detection", () => {
  const parsed = parseFragment("#os=linux&browser=helium&browser=edge&preset=balanced&section=profile&options=helium-30,injected,reduced-motion,helium-30");
  assert.equal(fragment(parsed), "#browser=helium&os=linux&section=profile&preset=custom&options=helium-30,reduced-motion");
  assert.equal(parsed.issues.length, 1);
  assert.equal(parseFragment("#browser=garbage&browser=edge&os=windows").browser, undefined);
  assert.equal(parseFragment("#setting=%3Csvg%3E&os=macos").setting, undefined);
  assert.equal(parseFragment("#setting=reduced-motion").section, "settings");
  assert.deepEqual(resolveEnvironment(parsed, detectEnvironment({ userAgent: windowsEdge })),
    { browser: "helium", os: "linux", browserConfirmed: true, osConfirmed: true });
  assert.deepEqual(resolveEnvironment({}, detectEnvironment({ userAgent: android })),
    { browser: "firefox", os: "linux", browserConfirmed: false, osConfirmed: false });
  assert.equal(fragment({ options: [] }), "#preset=custom&options=");
});

test("catalogue selects the narrower applicability variant and searches exact keys", () => {
  const linux = resolveCatalogue("helium", "linux");
  const mac = resolveCatalogue("helium", "macos");
  assert.equal(linux.find(record => record.id === "reduced-motion").settingKey, "--force-prefers-reduced-motion");
  assert.equal(mac.find(record => record.id === "reduced-motion").value, "Reduce motion: On");
  assert.ok(!mac.some(record => record.id === "helium-fps"));
  assert.deepEqual(linux.filter(record => searchCatalogue(record, "--energy-saver-fps-limit", "advanced")).map(record => record.id), ["helium-fps"]);
  assert.ok(resolveCatalogue("edge", "linux").every(record => !record.exportMappings.edgePolicy));
});

test("Firefox motion distinguishes Linux runtime evidence from other desktop builds", () => {
  for (const os of ["linux", "windows", "macos"]) {
    const motion = resolveCatalogue("firefox", os).find(record => record.id === "reduced-motion");
    assert.equal(motion.evidenceStatus, os === "linux" ? "runtime-verified" : "source-verified");
    assert.equal(motion.changeScope, "Firefox profile");
    assert.ok(searchCatalogue(motion, "ui.prefersReducedMotion", "active-tab"));
    assert.deepEqual(motion.exportMappings.userjs, { "ui.prefersReducedMotion": 1 });
  }
});

test("profile validation detects incompatible IDs and mutually exclusive settings", () => {
  const fox = profileOptions(resolveCatalogue("firefox", "linux"));
  const chrome = profileOptions(resolveCatalogue("chromium", "windows"));
  assert.equal(resolveSelection(["firefox-30", "firefox-15", "helium-15"], fox).errors.length, 2);
  assert.equal(resolveSelection(["memory-saver", "memory-saver-maximum"], chrome).errors.length, 1);
  assert.equal(resolveSelection(["reduced-motion", "chromium-launch-motion"], chrome).errors.length, 1);
  assert.deepEqual(presetSelection("firefox", "linux", "recommended"), ["reduced-motion"]);
});

function generate(browser, os, ids, format) {
  const { selected, errors } = resolveSelection(ids, profileOptions(resolveCatalogue(browser, os)));
  assert.deepEqual(errors, []);
  return exportProfile({ browser, os }, selected, format);
}
test("all exporters use known values, label partial coverage and avoid overwriting a normal profile", () => {
  const ids = ["reduced-motion", "autoplay"];
  const result = generate("firefox", "linux", ids, "userjs");
  assert.equal(result.text, 'user_pref("ui.prefersReducedMotion", 1);\nuser_pref("media.autoplay.default", 5);\n');
  assert.deepEqual(generate("firefox", "linux", ids, "firefoxPolicy").manual.map(option => option.id), ["autoplay"]);
  assert.deepEqual(JSON.parse(generate("firefox", "linux", ids, "firefoxPolicy").text).policies.Preferences,
    { "ui.prefersReducedMotion": { Value: 1, Type: "number", Status: "default" } });
  assert.match(generate("firefox", "linux", ids, "manual").text, /Undo:/);
  assert.match(generate("firefox", "linux", ids, "playwright").text, /"media.autoplay.default": 5/);
  assert.match(generate("firefox", "linux", ["firefox-site-css"], "css").text, /^@-moz-document domain\("chatgpt.com"\)/);
  assert.deepEqual(JSON.parse(generate("chromium", "linux", ["memory-saver", "preload-pages"], "chromePolicy").text),
    { HighEfficiencyModeEnabled: true, MemorySaverModeSavings: 1, NetworkPredictionOptions: 2 });
  assert.deepEqual(JSON.parse(generate("edge", "windows", ["sleeping-tabs"], "edgePolicy").text),
    { SleepingTabsEnabled: true, SleepingTabsTimeout: 900 });
  assert.equal(generate("helium", "linux", ["reduced-motion", "helium-15"], "args").text, "--force-prefers-reduced-motion\n--energy-saver-fps-limit=15\n");
  const shell = generate("firefox", "macos", ids, "shell").text;
  assert.match(shell, /mktemp -d/);
  assert.equal(spawnSync("sh", ["-n"], { input: shell }).status, 0);
  const powershell = generate("edge", "windows", ["chromium-launch-motion"], "shell").text;
  assert.match(powershell, /\[guid\]::NewGuid\(\)/);
  assert.match(powershell, /'--force-prefers-reduced-motion'/);
  for (const script of [powershell, generate("firefox", "windows", ids, "shell").text]) {
    const parsed = spawnSync("pwsh", ["-NoProfile", "-Command", "$errors = $null; [System.Management.Automation.Language.Parser]::ParseInput([Console]::In.ReadToEnd(), [ref]$null, [ref]$errors) > $null; if ($errors) { $errors; exit 1 }"], { input: script, encoding: "utf8" });
    if (parsed.error?.code !== "ENOENT") assert.equal(parsed.status, 0, parsed.stdout + parsed.stderr);
  }
  const opts = profileOptions(resolveCatalogue("chromium", "linux"));
  assert.ok(!availableFormats(opts).includes("chromePolicy"));
  assert.ok(!validMapping("args", ["--no-sandbox"]));
  assert.ok(!validMapping("userjs", { "layout.frame_rate": 0 }));
  assert.ok(!validMapping("constructor", { anything: true }));
});
