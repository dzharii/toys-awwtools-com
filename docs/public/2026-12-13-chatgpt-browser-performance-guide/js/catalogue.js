import { shared } from "../data/settings-shared.js";
import { firefox } from "../data/settings-firefox.js";
import { chromium } from "../data/settings-chromium.js";
import { edge } from "../data/settings-edge.js";
import { helium } from "../data/settings-helium.js";

export const settings = [...shared, ...firefox, ...chromium, ...edge, ...helium];
const specificity = variant => variant.browsers.length * 4 + variant.platforms.length;

export function resolveCatalogue(browser, os, items = settings) {
  return items.flatMap(({ variants, ...record }) => {
    const variant = variants
      .filter(candidate => candidate.browsers.includes(browser) && candidate.platforms.includes(os))
      .sort((a, b) => specificity(a) - specificity(b))[0];
    return variant ? [{ ...record, ...variant }] : [];
  });
}

export function searchCatalogue(record, query, filter) {
  const advanced = record.priority === "advanced" || record.status === "experimental";
  if (filter !== "all" && (filter === "advanced" ? !advanced : record.scope !== filter)) return false;
  const words = [record.title, record.summary, record.settingKey, record.value, ...record.searchTerms].join(" ").toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every(token => words.includes(token));
}

export const startRecommendations = (records, browser) => {
  const other = { firefox: "smooth-scrolling", chromium: "memory-saver", edge: "sleeping-tabs", helium: "memory-saver" }[browser];
  const order = browser === "firefox" ? [other, "graphics-acceleration"] : ["graphics-acceleration", other];
  return ["reduced-motion", ...order].map(id => records.find(record => record.id === id)).filter(Boolean);
};
