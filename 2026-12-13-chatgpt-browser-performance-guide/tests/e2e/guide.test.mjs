import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { name } from "../../scripts/paths.mjs";
import { windowsEdge, linuxHelium, android, safari, chromeOS } from "../fixtures/agents.mjs";

const moduleRef = process.env.PLAYWRIGHT_MODULE;
const imported = await import(moduleRef ? pathToFileURL(moduleRef).href : "playwright");
const { firefox, chromium } = imported.default ?? imported;
const base = process.env.GUIDE_URL ?? `http://127.0.0.1:8524/public/${name}/`;
const exact = { exact: true };
const isEnabled = async element => assert.equal(await element.isEnabled(), true);
const isDisabled = async element => assert.equal(await element.isDisabled(), true);
const has = async (element, pattern) => assert.match(await element.innerText(), pattern);
const environmentLink = (page, name) => page.getByRole("navigation", { name: "Browser documentation" }).getByRole("link", { name, exact: true });

async function withContext(browser, contextOptions, fn) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...contextOptions });
  const errors = [];
  const failed = [];
  const requests = [];
  try {
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(String(error)));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.on("request", request => requests.push(request.url()));
    page.on("requestfailed", request => failed.push(`${request.url()} ${request.failure()?.errorText}`));
    page.on("response", response => { if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`); });
    page.setDefaultTimeout(4500);
    await fn(page);
    assert.deepEqual(errors, []);
    assert.deepEqual(failed, []);
    assert.ok(requests.every(url => url.startsWith(base)), `unexpected requests: ${requests.filter(url => !url.startsWith(base))}`);
  } finally { await context.close(); }
}
async function open(page, hash = "") {
  await page.goto(base + hash);
  await page.locator("#target").waitFor({ state: "visible" });
}
async function spoof(page, ua) {
  await page.addInitScript(userAgent => {
    Object.defineProperties(navigator, { userAgent: { value: userAgent }, userAgentData: { value: undefined } });
  }, ua);
}
async function selectSetting(page, id) {
  const article = page.locator(`#setting-${id}`);
  await article.locator("summary").first().click();
  await article.locator("details[open] > div").first().waitFor();
  return article;
}

for (const engine of [firefox, chromium]) test(`${engine.name()} end-to-end`, { timeout: 90000 }, async t => {
  const browser = await engine.launch();
  t.diagnostic(`${engine.name()} ${browser.version()}`);
  try {
    await t.test("cold load, first-viewport actions, keyboard and reduced-motion status", async () => {
      await withContext(browser, { reducedMotion: "reduce" }, async page => {
        await page.addInitScript(() => {
          window.guideVitals = {};
          for (const type of ["largest-contentful-paint", "layout-shift", "longtask"]) {
            if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
            window.guideVitals[type] = [];
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) {
                if (type === "layout-shift" && entry.hadRecentInput) continue;
                window.guideVitals[type].push(type === "layout-shift" ? entry.value : type === "longtask" ? { start: entry.startTime, duration: entry.duration } : entry.startTime);
              }
            }).observe({ type, buffered: true });
          }
        });
        await open(page);
        assert.equal(page.url(), base);
        await has(page.locator("#target"), engine.name() === "firefox" ? /Firefox on Linux/ : /Chromium \/ Chrome on Linux/);
        await has(page.locator("#environment-status"), /^Detected$/);
        await has(page.locator("#motion-result"), /Yes/);
        assert.equal(await page.locator("#recommendations li").count(), 3);
        assert.ok((await page.locator("#recommendations li").nth(1).boundingBox()).y < 768);
        const aria = await page.locator("header").ariaSnapshot();
        assert.match(aria, /navigation "Browser documentation"/);
        assert.match(aria, /group "Platform"/);
        await page.keyboard.press("Tab");
        assert.equal(await page.evaluate(() => document.activeElement.textContent), "Skip to content");
        await page.keyboard.press("Enter");
        assert.equal(await page.evaluate(() => document.activeElement.id), "main");
        const initial = await page.evaluate(() => ({
          nodes: document.getElementsByTagName("*").length,
          resources: performance.getEntriesByType("resource").map(entry => entry.name),
          vitals: window.guideVitals
        }));
        assert.ok(initial.nodes <= 1500);
        assert.ok(initial.resources.every(url => url.startsWith(base)));
        assert.ok(initial.resources.every(url => !url.endsWith("/assets/social-preview.jpg")));
        const beforeIdle = await page.evaluate(() => performance.now());
        await page.waitForTimeout(400);
        const after = await page.evaluate(() => ({ resources: performance.getEntriesByType("resource").length, vitals: window.guideVitals }));
        assert.equal(after.resources, initial.resources.length);
        assert.equal(after.vitals.longtask?.filter(task => task.start >= beforeIdle).length ?? 0, 0);
        if (after.vitals["largest-contentful-paint"]?.length) assert.ok(after.vitals["largest-contentful-paint"].at(-1) < 1500);
        t.diagnostic(`cold DOM ${initial.nodes}; timings ${JSON.stringify(after.vitals)}`);
        if (after.vitals["layout-shift"]) assert.ok(after.vitals["layout-shift"].reduce((sum, x) => sum + x, 0) <= 0.05);
      });
    });
    await t.test("all twelve views, applicable instructions, trusted links and diagrams", async () => {
      await withContext(browser, {}, async page => {
        await open(page);
        const expected = { firefox: "Firefox", chromium: "Chromium / Chrome", edge: "Microsoft Edge", helium: "Helium" };
        const platform = { linux: "Linux", windows: "Windows", macos: "macOS" };
        for (const [browserId, label] of Object.entries(expected)) {
          await environmentLink(page, label).click();
          for (const os of Object.values(platform)) {
            await page.getByRole("radio", { name: os, exact: true }).check();
            assert.equal(await page.locator("#target").innerText(), `${label} on ${os}`);
            await selectSetting(page, "reduced-motion");
            assert.equal(await page.getByRole("link", { name: "Link to these instructions", exact: true }).count(), 1);
            assert.equal(await page.locator("#setting-firefox-refresh-rate").count(), Number(browserId === "firefox"));
          }
        }
        await page.locator("#chatgpt summary").first().click();
        await page.locator("#chatgpt img").scrollIntoViewIfNeeded();
        await page.waitForFunction(() => document.querySelector("#chatgpt img").naturalWidth > 0);
        await page.locator("#project-directory summary").click();
        await page.getByRole("link", { name: "Butter for ChatGPT", exact: true }).waitFor();
        assert.equal(await page.locator("#project-list a[target]").count(), 0);
      });
    });
    await t.test("UA fallback, explicit override, history, deep-link focus and pinned search", async () => {
      await withContext(browser, {}, async page => {
        await spoof(page, windowsEdge);
        await open(page);
        await has(page.locator("#target"), /Microsoft Edge on Windows/);
        assert.equal(await page.locator("#setting-firefox-refresh-rate").count(), 0);
        await open(page, "#browser=firefox&os=linux&section=settings&setting=reduced-motion");
        await has(page.locator("#target"), /Firefox on Linux/);
        assert.equal(await page.evaluate(() => document.activeElement.textContent), "Reduce motion");
        assert.equal(await page.locator("#setting-reduced-motion details").first().getAttribute("open"), "");
        await page.locator("#search").fill("layout.frame_rate");
        await page.locator("#scope").selectOption("advanced");
        await page.locator("#setting-firefox-refresh-rate").waitFor({ state: "visible" });
        await page.locator("#setting-reduced-motion").waitFor({ state: "visible" });
        await environmentLink(page, "Helium").click();
        assert.equal(await page.locator("#search").inputValue(), "");
        await page.getByRole("radio", { name: "macOS", exact: true }).check();
        await page.goBack();
        await has(page.locator("#target"), /Helium on Linux/);
        await page.goBack();
        await has(page.locator("#target"), /Firefox on Linux/);
        await page.goForward();
        await has(page.locator("#target"), /Helium on Linux/);
        await page.getByRole("button", { name: "Use my browser", exact: true }).click();
        assert.equal(page.url(), base);
        await has(page.locator("#target"), /Microsoft Edge on Windows/);
        await open(page, "#browser=bad&browser=firefox&os=macos&section=profile&setting=%3Csvg%3E&options=inert");
        await has(page.locator("#target"), /Microsoft Edge on macOS/);
        await has(page.locator("#link-notice"), /linked browser is invalid/);
        assert.equal(await page.locator("svg:not(.setting-heading > .setting-icon)").count(), 0);
      });
      for (const [ua, label] of [[linuxHelium, "Chromium / Chrome on Linux"], [android, "Firefox on Linux"], [safari, "Firefox on macOS"], [chromeOS, "Firefox on Linux"]]) {
        await withContext(browser, {}, async page => {
          await spoof(page, ua);
          await open(page);
          assert.ok((await page.locator("#target").innerText()).startsWith(label));
          if (ua === linuxHelium) await has(page.locator("#scope-notice"), /Using Helium/);
          else {
            await isDisabled(page.locator("#share"));
            assert.equal(await page.locator("#builder").isVisible(), false);
            await environmentLink(page, "Helium").click();
            if (ua !== safari) await isDisabled(page.locator("#share"));
            await page.getByRole("radio", { name: "Linux", exact: true }).check();
            await isEnabled(page.locator("#share"));
          }
        });
      }
    });
    await t.test("presets, conflicts, downloads, clipboard fallback and managed modes", async () => {
      await withContext(browser, { acceptDownloads: true }, async page => {
        await page.addInitScript(() => Object.defineProperty(navigator, "clipboard",
          { value: { writeText: () => Promise.reject(new DOMException("Denied", "NotAllowedError")) } }));
        await open(page, "#browser=helium&os=linux&section=profile&preset=aggressive");
        assert.equal(await page.locator("#preset").inputValue(), "aggressive");
        assert.equal(await page.locator("#rate-choice").inputValue(), "");
        assert.equal(await page.locator("#rate-choice").getAttribute("aria-describedby"), "rate-choice-help");
        await has(page.locator("#rate-choice-help"), /Energy Saver must already be active/);
        assert.equal(await page.locator("#option-memory-saver").getAttribute("aria-describedby"), "option-memory-saver-help");
        await has(page.locator("#option-memory-saver-help"), /Frees memory.*Tabs may reload/);
        const historyCount = await page.evaluate(() => history.length);
        await page.getByLabel("Refresh rate").selectOption("helium-15");
        assert.equal(await page.locator("#preset").inputValue(), "custom");
        assert.equal(await page.evaluate(() => history.length), historyCount);
        await isDisabled(page.locator("#download-config"));
        await page.locator("#approve-advanced").check();
        await page.getByLabel("Output format").selectOption("args");
        assert.match(await page.locator("#generated").inputValue(), /--energy-saver-fps-limit=15/);
        await has(page.locator("#coverage"), /Not included in this format: Use Balanced Memory Saver/);
        await page.locator("#copy-config").click();
        await has(page.locator("#output-status"), /Clipboard unavailable/);
        assert.equal(await page.evaluate(() => document.activeElement.id), "generated");
        await page.locator("#copy-profile").click();
        assert.match(await page.locator("#profile-share-fallback").inputValue(), /preset=custom&options=helium-15/);
        await open(page, "#browser=firefox&os=linux&section=profile&preset=custom&options=firefox-15,firefox-30");
        await has(page.locator("#profile-notice"), /cannot be exported together/);
        await isDisabled(page.locator("#download-config"));
        await page.locator("#preset").selectOption("recommended");
        await page.locator("#format").selectOption("userjs");
        const downloadAction = page.waitForEvent("download", { timeout: 4500 });
        await page.locator("#download-config").click();
        const download = await downloadAction;
        assert.equal(download.suggestedFilename(), "user.js");
        assert.equal(await readFile(await download.path(), "utf8"), 'user_pref("ui.prefersReducedMotion", 1);\n');
        assert.equal(await page.locator("#format option[value=firefoxPolicy]").count(), 0);
        await page.locator("#managed").check();
        await page.locator("#format").selectOption("firefoxPolicy");
        await has(page.locator("#where"), /Administrator only/);
        await open(page, "#browser=edge&os=linux&section=profile&preset=background");
        assert.equal(await page.locator("#managed-label").isVisible(), false);
        await open(page, "#browser=helium&os=macos&section=profile&preset=custom&options=helium-15");
        await has(page.locator("#profile-notice"), /do not apply/);
        await isDisabled(page.locator("#copy-config"));
      });
    });
    await t.test("clipboard success produces the exact configuration and canonical page link", async () => {
      await withContext(browser, {}, async page => {
        await page.addInitScript(() => Object.defineProperty(navigator, "clipboard",
          { value: { writeText: text => { window.lastCopied = text; return Promise.resolve(); } } }));
        await open(page, "#browser=firefox&os=linux&section=profile");
        await page.locator("#format").selectOption("userjs");
        await page.locator("#copy-config").click();
        await has(page.locator("#output-status"), /^Copied\.$/);
        assert.equal(await page.evaluate(() => window.lastCopied), 'user_pref("ui.prefersReducedMotion", 1);\n');
        await page.locator("#share").click();
        await has(page.locator("#link-notice"), /^Link copied\.$/);
        assert.equal(await page.evaluate(() => window.lastCopied), `${base}#browser=firefox&os=linux&section=profile`);
      });
    });
    await t.test("settings shortcuts copy only, with a manual fallback", async () => {
      await withContext(browser, { viewport: { width: 320, height: 667 } }, async page => {
        await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: {
          async writeText(text) {
            if (text.startsWith("chrome:")) throw new Error("clipboard denied");
            window.lastCopied = text;
          }
        } }));
        for (const [target, address, pasteHint] of [
          ["firefox&os=linux", "about:config", /browser's address bar/],
          ["helium&os=linux", "chrome://flags/#force-reduced-motion", /selected text manually/],
          ["edge&os=windows", "ms-settings:easeofaccess-visualeffects", /Windows Run/]
        ]) {
          await open(page, `#browser=${target}&section=settings&setting=reduced-motion`);
          const shortcut = page.locator("#setting-reduced-motion .settings-address").first();
          const existingUrl = page.url();
          assert.equal(await shortcut.locator("code").innerText(), address);
          assert.equal(await shortcut.getByRole("link").count(), 0);
          const copy = shortcut.getByRole("button", { name: "Copy address for Reduce motion" });
          await copy.focus();
          await page.keyboard.press("Enter");
          await has(shortcut.getByRole("status"), pasteHint);
          assert.equal(page.url(), existingUrl);
          if (target.startsWith("helium")) {
            const input = shortcut.getByRole("textbox", { name: "address for Reduce motion" });
            assert.equal(await input.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)), address);
            assert.equal(await input.evaluate(el => el === document.activeElement), true);
          } else {
            assert.equal(await page.evaluate(() => window.lastCopied), address);
          }
          if (target.startsWith("firefox")) {
            await page.getByRole("button", { name: "Copy preference name for Reduce motion" }).click();
            assert.equal(await page.evaluate(() => window.lastCopied), "ui.prefersReducedMotion");
          }
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
        }
      });
    });
    await t.test("320px first action, environment keyboard order and readable diagram", async () => {
      await withContext(browser, { viewport: { width: 320, height: 667 } }, async page => {
        await page.addInitScript(() => {
          if (!PerformanceObserver.supportedEntryTypes.includes("layout-shift")) return;
          window.guideShift = 0;
          new PerformanceObserver(list => {
            for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.guideShift += entry.value;
          }).observe({ type: "layout-shift", buffered: true });
        });
        await open(page, "#browser=helium&os=linux");
        for (const browser of ["firefox", "chromium", "edge", "helium"]) {
          await open(page, `#browser=${browser}&os=linux`);
          const first = await page.locator("#recommendations a").first().boundingBox();
          assert.ok(first.y + first.height <= 667, `${browser} first action ends at ${first.y + first.height}px`);
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
        const shift = await page.evaluate(() => window.guideShift);
        if (shift !== undefined) assert.ok(shift <= 0.05, `layout shift: ${shift}`);
        await page.getByRole("radio", { name: "Linux" }).focus();
        await page.keyboard.press("Tab");
        assert.equal(await page.evaluate(() => document.activeElement.id), "detect");
        await page.keyboard.press("Enter");
        await has(page.locator("#environment-status"), /^Detected$/);
        await page.locator("#chatgpt summary").first().click();
        const img = page.locator("#chatgpt figure img");
        await img.scrollIntoViewIfNeeded();
        await page.waitForFunction(() => {
          const image = document.querySelector("#chatgpt figure img");
          return image.naturalWidth > 0 && image.currentSrc.endsWith("/cadence-compact.svg");
        });
        await has(page.locator("#chatgpt figcaption"), /not necessarily a displayed frame/);
      });
    });
    await t.test("320px reflow, forced colors, callback cancellation and completion", async () => {
      await withContext(browser, { viewport: { width: 320, height: 740 }, forcedColors: "active" }, async page => {
        await open(page, "#browser=firefox&os=linux&section=profile&preset=aggressive");
        const motion = page.getByRole("heading", { name: "Reduce motion", exact: true });
        const icon = motion.locator(".setting-icon");
        assert.equal(await icon.getAttribute("aria-hidden"), "true");
        assert.equal(await icon.getAttribute("focusable"), "false");
        await page.waitForFunction(() => document.querySelector("#setting-reduced-motion use").getBBox().width > 0);
        assert.match(await icon.locator("use").getAttribute("href"), /settings\.svg#motion$/);
        assert.match(await page.locator("#setting-graphics-acceleration use").getAttribute("href"), /settings\.svg#graphics$/);
        assert.equal(await icon.evaluate(el => getComputedStyle(el).stroke), await icon.evaluate(el => getComputedStyle(el).color));
        await page.locator("#format").selectOption("shell");
        await selectSetting(page, "firefox-refresh-rate");
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
        await page.locator("#measure").click();
        await page.locator("#cancel").click();
        await has(page.locator("#measure-result"), /cancelled/i);
        await page.locator("#measure").click();
        await page.waitForFunction(() => /callbacks\/s over 5\./.test(document.getElementById("measure-result").textContent), {}, { timeout: 9000 });
        await isEnabled(page.locator("#measure"));
      });
    });
    await t.test("readable JavaScript-disabled fallback", async () => {
      await withContext(browser, { javaScriptEnabled: false }, async page => {
        await page.goto(base);
        await page.getByRole("heading", { name: "Start with reduced motion", ...exact }).waitFor();
        assert.equal(await page.getByRole("heading", { name: "Build a profile", ...exact }).count(), 0);
        assert.equal(await page.getByRole("link", { name: /MDN: reduced-motion settings/ }).count(), 1);
      });
    });
  } finally { await browser.close(); }
});
