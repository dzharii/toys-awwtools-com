import { browsers, groups, platforms } from "../data/browsers.js";
import { sources } from "../data/sources.js";
import { settingIcons } from "../data/setting-icons.js";
import { searchCatalogue } from "./catalogue.js";
import { copyText } from "./clipboard.js";

export const el = (tag, text, attrs = {}) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
  return element;
};
export const displayValue = value => typeof value === "boolean" ? String(value) : `${value}`;
export const badges = { "version-dependent": "Version-dependent", experimental: "Experimental", unavailable: "Not supported" };

function settingIcon(id) {
  const ns = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(ns, "svg");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");
  icon.classList.add("setting-icon");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", `./assets/icons/settings.svg#${settingIcons[id]}`);
  icon.append(use);
  return icon;
}

function addText(element, text) {
  text.split("`").forEach((part, index) => element.append(index % 2 ? el("code", part) : document.createTextNode(part)));
  return element;
}

const textWithLabel = (label, text) => {
  const paragraph = el("p");
  paragraph.append(el("strong", `${label}: `));
  return addText(paragraph, text);
};

export function sourceItem(id) {
  const source = sources[id];
  const row = el("li", undefined, { class: "source" });
  row.append(el("a", source.title, { href: source.url }), ` — ${source.description} `,
    el("span", `${source.publisher} · ${source.type} · Reviewed ${source.reviewDate}${source.versionOrCommit ? ` · ${source.versionOrCommit}` : ""}`, { class: "quiet" }));
  return row;
}

function copyShortcut(value, label, title, hint) {
  const row = el("div", undefined, { class: "actions settings-address" });
  const copy = el("button", `Copy ${label}`, { type: "button", "aria-label": `Copy ${label} for ${title}` });
  const fallback = el("input", undefined, { readonly: "", hidden: "", "aria-label": `${label} for ${title}` });
  const status = el("span", undefined, { role: "status" });
  copy.addEventListener("click", async () => {
    status.textContent = await copyText(value, fallback)
      ? `Copied. ${hint}`
      : "Clipboard unavailable. Copy the selected text manually.";
  });
  row.append(el("code", value), copy, fallback, status);
  return row;
}

function instructionPanel(record, permalink, formats) {
  const body = el("div");
  if (record.address) {
    const windows = record.address.startsWith("ms-settings:");
    const hint = windows ? "Press Win+R and paste into Windows Run." : "Paste into the target browser's address bar.";
    body.append(el("p", windows ? hint : `${hint} Websites cannot reliably open internal settings pages.`),
      copyShortcut(record.address, "address", record.title, hint));
  }
  if (record.preferenceSearch) {
    body.append(el("p", "Search for this preference name in about:config:"),
      copyShortcut(record.preferenceSearch, "preference name", record.title, "Paste into the about:config search field."));
  }
  const steps = el("ol");
  steps.append(...record.steps.map(step => addText(el("li"), step)));
  body.append(steps, textWithLabel("Expected effect", record.effect), textWithLabel("Does not solve", record.limitations),
    textWithLabel("Trade-off", record.tradeoffs), textWithLabel("Compatibility", record.versions),
    textWithLabel("Restart", { none: "No", browser: "Restart the browser", conditional: "If prompted or testing requires it" }[record.restart]));
  if (record.prerequisites.length) body.append(textWithLabel("Before you start", record.prerequisites.join(" ")));
  body.append(textWithLabel("Verify", record.verify), textWithLabel("Undo", record.undo),
    textWithLabel("Automation", formats.length ? `${formats.join(", ")}. See the profile builder for applicable selections.` : "Manual steps only."),
    el("p", `Evidence: ${record.evidenceStatus} · Reviewed ${record.reviewDate}`, { class: "quiet" }));
  const list = el("ul");
  list.append(...record.sourceIds.slice(0, 3).map(sourceItem));
  body.append(el("strong", "Sources"), list);
  if (record.sourceIds.length > 3) {
    const more = el("details");
    const other = el("ul");
    other.append(...record.sourceIds.slice(3).map(sourceItem));
    more.append(el("summary", "More sources"), other);
    body.append(more);
  }
  body.append(el("a", "Link to these instructions", { href: permalink, "data-setting": record.id }));
  return body;
}

export function renderSettings(container, records, environment, linkFor, formatsFor) {
  container.replaceChildren();
  const rows = new Map();
  const sections = new Map();
  for (const [category, label] of Object.entries(groups)) {
    const groupRecords = records.filter(record => record.category === category);
    if (!groupRecords.length) continue;
    const group = el("div", undefined, { class: "setting-group" });
    group.append(el("h3", label));
    sections.set(category, group);
    for (const record of groupRecords) {
      const article = el("article", undefined, { class: "setting", id: `setting-${record.id}` });
      const heading = el("h4", undefined, { tabindex: "-1", class: "setting-heading" });
      heading.append(settingIcon(record.id), el("span", record.title));
      const value = el("p");
      value.append(el("code", displayValue(record.value)));
      if (badges[record.status]) value.append(" ", el("span", badges[record.status], { class: "badge" }));
      const context = `${browsers[environment.browser]} / ${platforms[environment.os]} · ${{
        "active-tab": "Active tab", background: "Background tabs", browser: "Whole browser", "operating-system": "Operating system"
      }[record.scope]}${record.changeScope ? ` benefit · Changes: ${record.changeScope}` : ""}`;
      const detail = el("details");
      detail.append(el("summary", record.status === "unavailable" ? "Availability and alternatives" : "How to apply",
        { "aria-label": `Instructions: ${record.title}` }));
      const populate = () => {
        if (detail.children.length === 1) detail.append(instructionPanel(record, linkFor(record.id), formatsFor(record)));
      };
      detail.addEventListener("toggle", () => { if (detail.open) populate(); });
      article.append(heading, value, el("p", record.summary), el("p", context, { class: "quiet" }), detail);
      group.append(article);
      rows.set(record.id, { article, detail, heading, record, populate });
    }
    container.append(group);
  }
  return {
    filter(query, filter, pinned) {
      const active = new Set();
      let count = 0;
      for (const [id, row] of rows) {
        const visible = id === pinned || searchCatalogue(row.record, query, filter);
        row.article.hidden = !visible;
        if (visible) { active.add(row.record.category); count++; }
      }
      for (const [category, group] of sections) group.hidden = !active.has(category);
      return count;
    },
    open(id) {
      const row = rows.get(id);
      if (!row) return null;
      row.populate();
      row.detail.open = true;
      return row.heading;
    }
  };
}
