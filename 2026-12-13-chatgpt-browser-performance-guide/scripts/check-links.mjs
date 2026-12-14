import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import { fromSite, sitePath } from "./paths.mjs";

const run = promisify(execFile);
const { sources } = await fromSite("data/sources.js");
const { projects } = await fromSite("data/projects.js");
const html = await readFile(sitePath("index.html"), "utf8");
const urls = [...new Set([
  ...Object.values(sources).map(source => source.url), ...projects.flatMap(project => [project.url, project.more?.url]).filter(Boolean),
  ...[...html.matchAll(/href="(https:[^"]+)"/g)].map(match => match[1])
])];
let failed = 0;
await Promise.all(Array.from({ length: Math.min(urls.length, 6) }, async () => {
  while (urls.length) {
    const url = urls.shift();
    try {
      const { stdout } = await run("curl", ["-fsSL", "--max-time", "18", "--retry", "1", "--retry-max-time", "25", "-o", "/dev/null", "-w", "%{http_code}", url]);
      console.log(`${stdout} ${url}`);
    } catch (error) {
      failed++;
      console.error(`Could not verify ${url}: ${error.stderr?.trim() || error.message}`);
    }
  }
}));
process.exitCode = Number(Boolean(failed));
