import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fromSite, name } from "../../scripts/paths.mjs";

const { resolveCatalogue } = await fromSite("js/catalogue.js");
const { profileOptions, resolveSelection } = await fromSite("js/profile-builder.js");
const { exportProfile } = await fromSite("js/exporters.js");
const base = process.env.GUIDE_URL ?? `http://127.0.0.1:8524/public/${name}/`;

const probeIsolation = [
  'user_pref("network.proxy.type", 1);',
  'user_pref("network.proxy.http", "127.0.0.1");',
  'user_pref("network.proxy.http_port", 9);',
  'user_pref("network.proxy.ssl", "127.0.0.1");',
  'user_pref("network.proxy.ssl_port", 9);'
].join("\n") + "\n";

async function nativeFirefoxProbe(executable, profile) {
  let finish;
  const result = new Promise(resolve => { finish = resolve; });
  const server = createServer((request, response) => {
    if (["/true", "/false"].includes(request.url)) {
      response.writeHead(204).end();
      finish(request.url === "/true");
    } else if (request.url === "/") {
      response.writeHead(200, { "Content-Type": "text/html" }).end(
        `<script>fetch('/' + matchMedia('(prefers-reduced-motion: reduce)').matches)</script>`);
    } else response.writeHead(404).end();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const child = spawn(executable, ["--headless", "--new-instance", "--profile", profile, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
  const closed = once(child, "close");
  let timer;
  try {
    return await Promise.race([
      result,
      closed.then(([status]) => { throw new Error(`Firefox exited before reporting motion: ${status}`); }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Firefox motion probe timed out")), 20000); })
    ]);
  } finally {
    clearTimeout(timer);
    child.kill();
    await closed.catch(() => {});
    server.closeAllConnections();
    server.close();
  }
}

test("generated Firefox user.js works in a disposable native profile and the preference can be reset", { skip: !process.env.FIREFOX_EXECUTABLE }, async t => {
  const profile = await mkdtemp(join(tmpdir(), "guide-userjs-"));
  const provider = { browser: "firefox", os: "linux" };
  const { selected } = resolveSelection(["reduced-motion"], profileOptions(resolveCatalogue(provider.browser, provider.os)));
  const generated = exportProfile(provider, selected, "userjs");
  const file = join(profile, generated.filename);
  const runner = () => nativeFirefoxProbe(process.env.FIREFOX_EXECUTABLE, profile);
  try {
    await writeFile(file, probeIsolation + 'user_pref("ui.prefersReducedMotion", 0);\n', { flag: "wx" });
    assert.equal(await runner(), false);
    await writeFile(file, probeIsolation + generated.text);
    assert.equal(await runner(), true);
    await writeFile(file, probeIsolation + 'user_pref("ui.prefersReducedMotion", 0);\n');
    assert.equal(await runner(), false);
    t.diagnostic("Generated preference read at native startup: false → true → false.");
  } finally { await rm(profile, { recursive: true, force: true }); }
});

async function chromeDriverPort(child) {
  let buffer = "";
  let timer;
  try {
    return await Promise.race([
      new Promise(resolve => {
        child.stdout.on("data", chunk => {
          buffer += chunk.toString();
          const port = /successfully on port (\d+)[.\r\n]/.exec(buffer)?.[1];
          if (port) resolve(Number(port));
        });
      }),
      once(child, "close").then(([status]) => { throw new Error(`ChromeDriver exited: ${status}`); }),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("ChromeDriver startup timed out")), 8000); })
    ]);
  } finally { clearTimeout(timer); }
}

test("generated motion argument on installed Helium, without touching its normal profile", { skip: !process.env.HELIUM_EXECUTABLE || !process.env.HELIUM_DRIVER }, async t => {
  const provider = { browser: "helium", os: "linux" };
  const { selected } = resolveSelection(["reduced-motion"], profileOptions(resolveCatalogue(provider.browser, provider.os)));
  const args = exportProfile(provider, selected, "args").text.trim().split("\n");
  const driver = spawn(process.env.HELIUM_DRIVER, ["--port=0", "--allowed-ips=127.0.0.1"], { stdio: ["ignore", "pipe", "ignore"] });
  const closed = once(driver, "close");
  try {
    const port = await chromeDriverPort(driver);
    const command = async (method, path, data) => {
      const response = await fetch(`http://127.0.0.1:${port}${path}`, {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data), signal: AbortSignal.timeout(15000)
      });
      const { value } = await response.json();
      if (!response.ok) throw new Error(value?.message ?? `WebDriver ${response.status}`);
      return value;
    };
    for (const [expected, launchArgs] of [[false, []], [true, args]]) {
      const profile = await mkdtemp(join(tmpdir(), "guide-helium-"));
      let session;
      try {
        const value = await command("POST", "/session", { capabilities: { alwaysMatch: {
          browserName: "chrome", "goog:chromeOptions": { binary: process.env.HELIUM_EXECUTABLE, args: [
            "--headless", `--user-data-dir=${profile}`, "--disable-background-networking", "--proxy-server=http://127.0.0.1:9", ...launchArgs
          ] }
        } } });
        session = `/session/${value.sessionId}`;
        await command("POST", `${session}/url`, { url: base });
        const motion = await command("POST", `${session}/execute/sync`, {
          script: "return matchMedia('(prefers-reduced-motion: reduce)').matches", args: []
        });
        assert.equal(motion, expected);
        if (expected) t.diagnostic(`Helium Chromium base ${value.capabilities.browserVersion}; compared clean and forced startup`);
      } finally {
        try { if (session) await command("DELETE", session); }
        finally { await rm(profile, { recursive: true, force: true }); }
      }
    }
  } finally {
    driver.kill();
    await closed.catch(() => {});
  }
});
