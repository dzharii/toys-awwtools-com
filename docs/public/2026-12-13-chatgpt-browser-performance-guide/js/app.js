import { browsers, platforms } from "../data/browsers.js";
import { optionGroups } from "../data/presets.js";
import { projects } from "../data/projects.js";
import { detectEnvironment } from "./environment.js";
import { fragment, parseFragment, resolveEnvironment } from "./url-state.js";
import { resolveCatalogue, startRecommendations } from "./catalogue.js";
import { badges, displayValue, el, renderSettings, sourceItem } from "./render-settings.js";
import { presetSelection, profileOptions, resolveSelection } from "./profile-builder.js";
import { availableFormats, exportProfile, formatNames, managedFormats, mappingsFor } from "./exporters.js";
import { copyText, downloadText } from "./clipboard.js";
import { bindVerification, consoleSample } from "./verify.js";

const $ = id => document.getElementById(id);
const active = () => document.activeElement;
const setNotice = (id, text) => { $(id).textContent = text; $(id).hidden = !text; };
const title = state => `${browsers[state.browser]} on ${platforms[state.os]}`;
let detected = detectEnvironment(navigator);
let state;
let records;
let options;
let rendered;
let controls;
let ids;
let output;
let currentHash;
let approvedAdvanced = false;
history.scrollRestoration = "manual";
const confirmed = () => state.browserConfirmed && state.osConfirmed;
const stateTarget = (changes = {}) => ({
  browser: state.browserConfirmed ? state.browser : undefined,
  os: state.osConfirmed ? state.os : undefined,
  section: state.section, setting: state.setting, preset: state.preset, options: state.options, ...changes
});
const settingHref = id => fragment(stateTarget({ section: "settings", setting: id }));

function filter() {
  const count = rendered.filter($("search").value, $("scope").value, state.setting);
  setNotice("search-status", count ? `${count} setting${count === 1 ? "" : "s"} shown` : "No matches. Clear the filters or switch browser or platform.");
  $("clear-search").hidden = count !== 0;
}

function renderEnvironment(parsed) {
  document.documentElement.dataset.theme = state.browser;
  for (const link of $("browsers").querySelectorAll("a")) {
    const browser = link.dataset.browser;
    link.href = fragment({ browser, os: state.osConfirmed ? state.os : undefined });
    if (browser === state.browser) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  for (const input of $("platforms").querySelectorAll("input")) input.checked = state.osConfirmed && input.value === state.os;
  $("target").textContent = `${title(state)}${confirmed() ? "" : " · documentation preview"}`;
  $("environment-status").textContent = !confirmed() ? "Choose your environment" : parsed.browser || parsed.os ? "Selected" : "Detected";
  $("detect").hidden = !parsed.browser && !parsed.os;
  $("share").disabled = !confirmed();
  const notes = [];
  if (detected.reason && !confirmed()) notes.push("This guide covers Linux, Windows and macOS desktop browsers. Choose a desktop target before generating configuration.");
  else if (!confirmed()) notes.push("This is a preview. Confirm a browser and platform before applying settings or generating commands.");
  if (state.browser === "chromium") notes.push("Using Helium? Select the Helium tab for its additional settings.");
  setNotice("scope-notice", notes.join(" "));
  setNotice("verify-target", state.browser !== detected.browser || state.os !== detected.os || !confirmed() ?
    "The check is for this browsing environment, which may differ from the documentation target." : "");
}

function renderStart() {
  $("recommendations").replaceChildren(...startRecommendations(records, state.browser).map(record => {
    const item = el("li");
    const value = record.id === "reduced-motion" && record.settingKey === "ui.prefersReducedMotion" ?
      `${record.settingKey} = ${record.value}` : displayValue(record.value);
    item.append(el("strong", record.title), " · ", el("code", value), " ");
    if (badges[record.status]) item.append(el("span", badges[record.status], { class: "badge" }), " ");
    item.append(el("a", "How to apply", { href: settingHref(record.id), "data-setting": record.id, "aria-label": `How to apply: ${record.title}` }),
      el("div", record.summary, { class: "quiet" }));
    return item;
  }));
}

function buildControls() {
  controls = new Map();
  const root = $("options");
  root.replaceChildren();
  for (const group of optionGroups) {
    const choices = options.filter(option => option.group === group);
    if (!choices.length) continue;
    const field = el("fieldset", undefined, { class: "option-group" });
    field.append(el("legend", group));
    const rateChoices = choices.filter(option => option.exclusive === "rate");
    if (rateChoices.length) {
      const rate = el("select", undefined, { id: "rate-choice", "aria-describedby": "rate-choice-help" });
      rate.append(el("option", "Automatic / no override", { value: "" }),
        ...rateChoices.map(option => el("option", `${option.value} ${state.browser === "helium" ? "FPS" : "Hz"} · experimental`, { value: option.id })));
      rateChoices.forEach(option => controls.set(option.id, rate));
      const rateHelp = state.browser === "helium"
        ? "Tests a lower frame rate. Energy Saver must already be active."
        : "Asks Firefox to schedule visual updates less often; the monitor setting stays the same.";
      field.append(el("label", "Refresh rate", { for: "rate-choice" }), " ", rate,
        el("p", `${rateHelp} ${rateChoices[0].record.tradeoffs}`, { id: "rate-choice-help", class: "quiet" }));
      rate.addEventListener("change", () => customSelection([...ids.filter(id => !rateChoices.some(choice => choice.id === id)), ...(rate.value ? [rate.value] : [])]));
    }
    for (const option of choices.filter(option => !option.exclusive)) {
      const id = `option-${option.id}`;
      const checkbox = el("input", undefined, { id, type: "checkbox", "aria-describedby": `${id}-help` });
      const label = el("label", undefined, { for: id });
      label.append(checkbox, `${option.record.title} · ${displayValue(option.value)}${option.optIn ? " · opt-in" : ""}`);
      field.append(label, el("p", `${option.record.effect} ${option.record.tradeoffs}`, { id: `${id}-help`, class: "quiet" }));
      controls.set(option.id, checkbox);
      checkbox.addEventListener("change", () => customSelection(checkbox.checked ? [...ids, option.id] : ids.filter(id => id !== option.id)));
    }
    root.append(field);
  }
  if (options.some(option => option.optIn)) {
    const opt = el("input", undefined, { type: "checkbox", id: "approve-advanced" });
    const label = el("label", undefined, { for: opt.id });
    label.append(opt, "Allow experimental or build-dependent exports");
    root.append(label);
    opt.addEventListener("change", () => { approvedAdvanced = opt.checked; updateOutput(); });
  }
}

function syncBuilder() {
  const chosen = state.preset ?? "recommended";
  ids = state.options ?? presetSelection(state.browser, state.os, chosen);
  $("preset").value = chosen;
  setNotice("preset-note", chosen === "aggressive" ? "No unverified frame cap is included. Choose an experimental rate separately where available." : "");
  for (const [id, input] of controls) {
    if (input.type === "checkbox") input.checked = ids.includes(id);
  }
  const rate = $("rate-choice");
  if (rate) {
    const picked = options.filter(option => option.exclusive === "rate" && ids.includes(option.id));
    rate.value = picked.length === 1 ? picked[0].id : "";
  }
  updateOutput();
}

function updateOutput() {
  const { selected, errors } = resolveSelection(ids, options);
  if (!approvedAdvanced && selected.some(option => option.optIn)) errors.push("Review the compatibility notes and explicitly allow experimental or build-dependent exports first.");
  $("builder").hidden = !confirmed();
  setNotice("profile-notice", !confirmed() ? "Choose a browser and desktop platform before generating configuration." : errors.join(" "));
  $("config-summary").textContent = selected.length ?
    `${selected.length} selected. Manual actions may affect the browser or OS; automation uses a dedicated profile unless you choose managed mode. ${selected.some(option => option.record.restart !== "none" || mappingsFor(option).userjs) ? "Some outputs require a restart." : "Check target requirements before applying."}` :
    "No changes selected.";
  const previousFormat = $("format").value;
  const canManage = availableFormats(selected, true).some(format => managedFormats.includes(format));
  $("managed-label").hidden = !canManage;
  if (!canManage) $("managed").checked = false;
  const formats = confirmed() && !errors.length ? availableFormats(selected, $("managed").checked) : [];
  $("format").replaceChildren(...formats.map(format => el("option", formatNames[format], { value: format })));
  if (formats.includes(previousFormat)) $("format").value = previousFormat;
  output = formats.length ? exportProfile(state, selected, $("format").value) : null;
  const extra = output && selected.some(option => option.id === "firefox-site-css") && $("format").value !== "manual" ?
    " Site CSS needs both its stylesheet and Firefox's enabling preference." : "";
  $("generated").value = output?.text ?? "";
  $("profile-share-fallback").hidden = true;
  $("copy-config").disabled = $("download-config").disabled = !output;
  $("copy-profile").disabled = !confirmed() || Boolean(errors.length);
  setNotice("coverage", output ? `Includes: ${output.included.map(option => option.record.title).join(", ")}.${output.manual.length ?
    ` Not included in this format: ${output.manual.map(option => option.record.title).join(", ")}; use the manual checklist or another format.` : ""}${extra}` : "");
  setNotice("where", output ? `Where to save or run: ${output.where}` : "");
  setNotice("rollback", output ? `Rollback: ${output.rollback}` : "");
  setNotice("output-status", "");
}

function applyLocation({ scroll = false, focus = false } = {}) {
  currentHash = location.hash;
  const parsed = parseFragment(currentHash);
  const next = { ...parsed, ...resolveEnvironment(parsed, detected) };
  const changed = !state || next.browser !== state.browser || next.os !== state.os;
  state = next;
  renderEnvironment(parsed);
  if (changed) {
    $("search").value = "";
    $("scope").value = "all";
    $("managed").checked = false;
    approvedAdvanced = false;
    records = resolveCatalogue(state.browser, state.os);
    options = profileOptions(records);
    rendered = renderSettings($("settings-list"), records, state, settingHref, record => {
      const related = options.filter(option => option.settingId === record.id);
      return availableFormats(related, true).filter(format => format !== "manual").map(format => formatNames[format]);
    });
    buildControls();
  }
  renderStart();
  filter();
  const settingHeading = state.setting && rendered.open(state.setting);
  if (state.setting && !settingHeading) parsed.issues.push("This setting is unavailable for the selected target or is no longer listed.");
  setNotice("link-notice", parsed.issues.join(" "));
  syncBuilder();
  const destination = settingHeading || (state.section && $(`${state.section}-title`)) ||
    (state.anchor && ($(state.anchor + "-title") || $(state.anchor)));
  if (scroll && destination) {
    destination.scrollIntoView({ block: "start", behavior: "instant" });
    if (focus) destination.focus({ preventScroll: true });
  } else if (scroll && !currentHash) window.scrollTo({ top: 0, behavior: "instant" });
}

function navigate(hash, { replace = false, scroll = false, focus = false } = {}) {
  if (hash !== location.hash) history[replace ? "replaceState" : "pushState"](null, "", hash || location.pathname + location.search);
  applyLocation({ scroll, focus });
}
function customSelection(selected) {
  navigate(fragment(stateTarget({ section: "profile", setting: undefined, preset: "custom", options: selected })), { replace: true });
}
function switchTarget(key, value) {
  const target = stateTarget({ [key]: value, setting: undefined, preset: undefined, options: undefined });
  $("share-fallback").hidden = true;
  navigate(fragment(target));
}
function shareText(changes) { return `${location.href.split("#")[0]}${fragment(stateTarget(changes))}`; }

document.addEventListener("click", event => {
  const link = event.target.closest("a[data-browser], a[data-section], a[data-setting]");
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  if (link.dataset.browser) {
    switchTarget("browser", link.dataset.browser);
    return;
  }
  const section = link.dataset.setting ? "settings" : link.dataset.section;
  navigate(fragment(stateTarget({ section, setting: link.dataset.setting })), { scroll: true, focus: true });
});
$("platforms").addEventListener("change", event => switchTarget("os", event.target.value));
$("detect").addEventListener("click", () => { detected = detectEnvironment(navigator); navigate("", { scroll: true }); });
for (const name of ["popstate", "hashchange"]) window.addEventListener(name, () => {
  if (currentHash !== location.hash) applyLocation({ scroll: true, focus: active() === document.body });
});
for (const [id, event] of [["search", "input"], ["scope", "change"]]) $(id).addEventListener(event, filter);
$("clear-search").addEventListener("click", () => {
  $("search").value = ""; $("scope").value = "all"; filter(); $("search").focus();
});
$("preset").addEventListener("change", () => navigate(fragment(stateTarget({
  section: "profile", setting: undefined, preset: $("preset").value, options: undefined
}))));
$("clear-options").addEventListener("click", () => customSelection([]));
for (const id of ["format", "managed"]) $(id).addEventListener("change", updateOutput);
$("copy-config").addEventListener("click", async () => {
  if (output) setNotice("output-status", await copyText(output.text, $("generated")) ? "Copied." : "Clipboard unavailable. Configuration text is selected; copy it manually.");
});
$("download-config").addEventListener("click", () => {
  if (output) downloadText(output.text, output.filename);
});
for (const [button, target] of [["share", {}], ["copy-profile", { section: "profile", setting: undefined }]]) {
  $(button).addEventListener("click", async () => {
    const isProfile = button === "copy-profile";
    const fallback = $(isProfile ? "profile-share-fallback" : "share-fallback");
    const notice = isProfile ? "output-status" : "link-notice";
    fallback.hidden = true;
    const changed = isProfile ? { ...target, preset: state.preset ?? "recommended" } : target;
    setNotice(notice, await copyText(shareText(changed), fallback) ? "Link copied." : "Clipboard unavailable. The link is selected; copy it manually.");
  });
}
$("project-directory").addEventListener("toggle", () => {
  if (!$("project-directory").open || $("project-list").children.length) return;
  for (const group of new Set(projects.map(project => project.group))) {
    $("project-list").append(el("h3", group));
    for (const project of projects.filter(item => item.group === group)) {
      const item = el("article");
      const heading = el("h4");
      heading.append(el("a", project.name, { href: project.url }));
      item.append(heading, el("p", project.description),
        el("p", `${project.publisher} · ${project.browsers} · Reviewed ${project.reviewDate} · ${project.maturity}`, { class: "quiet" }),
        el("p", project.risk));
      if (project.more) {
        const extra = el("p");
        extra.append(el("a", project.more.title, { href: project.more.url }), ` — ${project.more.description}`);
        item.append(extra);
      }
      $("project-list").append(item);
    }
  }
});
const evidence = el("ul");
evidence.append(...["ua", "uah", "edgeua", "heliumua", "raf", "chrometimers", "pw", "githubpages"].map(sourceItem));
const about = el("details");
about.append(el("summary", "Detection, timing and publishing references"), evidence);
$("about").append(about);
bindVerification({ motion: $("motion-result"), start: $("measure"), cancel: $("cancel"), output: $("measure-result"), sample: $("console-sample") });
$("copy-sample").addEventListener("click", async () => {
  let fallback = $("sample-fallback");
  if (!fallback) {
    fallback = el("textarea", undefined, { id: "sample-fallback", "aria-label": "Select and copy the console sample", readonly: "", rows: "6", hidden: "" });
    $("sample-status").after(fallback);
  }
  setNotice("sample-status", await copyText(consoleSample, fallback) ? "Copied." : "Clipboard unavailable. Copy the selected example manually.");
});
const narrow = matchMedia("(max-width: 1099px)");
$("toc").open = !narrow.matches;
narrow.addEventListener("change", event => { $("toc").open = !event.matches; });
$("interactive").hidden = false;
$("verification-tools").hidden = false;
applyLocation({ scroll: true, focus: Boolean(location.hash) });
