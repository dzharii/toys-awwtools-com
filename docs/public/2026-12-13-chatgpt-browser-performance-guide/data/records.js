import { browserIds, platformIds } from "./browsers.js";

export const variant = (fields) => ({
  browsers: browserIds, platforms: platformIds, versions: "Desktop; confirm the setting is offered.",
  prerequisites: [], restart: "none", evidenceStatus: "documented", reviewDate: "2026-12-13",
  exportMappings: {}, ...fields
});
export const setting = (id, category, title, summary, { variants, scope = "browser", status = "verified", priority = "optional", searchTerms = [] }) =>
  ({ id, category, title, summary, scope, status, priority, searchTerms, variants: variants.map(variant) });
