import { browserIds, platformIds } from "../data/browsers.js";
import { optionRecords, presetIds } from "../data/presets.js";

export const sections = ["start", "settings", "profile", "chatgpt", "projects", "verify"];
const optionIds = new Set(optionRecords.map(option => option.id));
const slug = /^[a-z][a-z0-9-]{0,63}$/;
export function parseFragment(hash) {
  const raw = hash.replace(/^#/, "");
  if (!raw) return { issues: [] };
  if (raw.length > 2048) return { issues: ["This link contains too much state."] };
  if (sections.includes(raw)) return { section: raw, issues: [] };
  if (raw === "about" || raw === "main") return { anchor: raw, issues: [] };
  const params = new URLSearchParams(raw);
  const issues = [];
  function choose(key, valid) {
    const value = params.get(key);
    if (value === null) return undefined;
    if (valid(value)) return value;
    issues.push(`The linked ${key} is invalid and was ignored.`);
    return undefined;
  }
  const browser = choose("browser", value => browserIds.includes(value));
  const os = choose("os", value => platformIds.includes(value));
  const section = choose("section", value => sections.includes(value));
  const setting = choose("setting", value => slug.test(value));
  const preset = choose("preset", value => presetIds.includes(value));
  let options;
  if (params.has("options")) {
    const ids = params.get("options").split(",").filter(Boolean);
    options = [...new Set(ids.filter(id => optionIds.has(id)))].sort();
    if (ids.some(id => !optionIds.has(id))) issues.push("Unknown profile options were ignored.");
  }
  return { browser, os, section: section ?? (setting ? "settings" : undefined), setting, preset: options ? "custom" : preset, options, issues };
}

export function fragment(state) {
  const values = [];
  for (const [key, allowed] of [["browser", browserIds], ["os", platformIds], ["section", sections]]) {
    if (allowed.includes(state[key])) values.push(`${key}=${state[key]}`);
  }
  if (slug.test(state.setting ?? "")) values.push(`setting=${state.setting}`);
  if (Array.isArray(state.options)) {
    values.push("preset=custom", `options=${[...new Set(state.options.filter(id => optionIds.has(id)))].sort().join(",")}`);
  } else if (presetIds.includes(state.preset)) values.push(`preset=${state.preset}`);
  return values.length ? `#${values.join("&")}` : "";
}

export function resolveEnvironment(parsed, detected) {
  return {
    browser: parsed.browser ?? detected.browser ?? "firefox",
    os: parsed.os ?? detected.os ?? "linux",
    browserConfirmed: Boolean(parsed.browser ?? detected.browser),
    osConfirmed: Boolean(parsed.os ?? detected.os)
  };
}
