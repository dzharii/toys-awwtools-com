import { fileURLToPath } from "node:url";
export const name = "2026-12-13-chatgpt-browser-performance-guide";
export const site = new URL(`../../docs/public/${name}/`, import.meta.url);
export const fromSite = path => import(new URL(path, site));
export const sitePath = path => fileURLToPath(new URL(path, site));
