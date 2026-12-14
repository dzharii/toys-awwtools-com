import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { fromSite, sitePath } from "./paths.mjs";

const { settings, resolveCatalogue, startRecommendations } = await fromSite("js/catalogue.js");
const { browsers, platforms, groups } = await fromSite("data/browsers.js");
const { sources } = await fromSite("data/sources.js");
const { settingIcons } = await fromSite("data/setting-icons.js");
const { projects } = await fromSite("data/projects.js");
const { presetIds, optionRecords, optionGroups } = await fromSite("data/presets.js");
const { profileOptions, presetSelection, resolveSelection } = await fromSite("js/profile-builder.js");
const { mappingsFor, validMapping, availableFormats, exportProfile } = await fromSite("js/exporters.js");
const ids = new Set(settings.map(setting => setting.id));
const optionIds = new Set(optionRecords.map(option => option.id));
const slug = /^[a-z][a-z0-9-]{0,63}$/;
assert.equal(ids.size, settings.length, "duplicate settings");
assert.equal(optionIds.size, optionRecords.length, "duplicate options");
const iconSprite = await readFile(sitePath("assets/icons/settings.svg"), "utf8");
const iconIds = [...iconSprite.matchAll(/<symbol id="([a-z-]+)" /g)].map(([, id]) => id);
assert.equal(new Set(iconIds).size, iconIds.length, "duplicate setting icons");
assert.deepEqual(Object.keys(settingIcons).sort(), [...ids].sort(), "each setting needs a pictogram");
assert.deepEqual([...new Set(Object.values(settingIcons))].sort(), iconIds.sort(), "pictograms must exist in the sprite and be used");
const date = /^\d{4}-\d\d-\d\d$/;
function publicUrl(url) {
  const parsed = new URL(url);
  assert.equal(parsed.protocol, "https:");
  assert.ok(!parsed.username && !parsed.password && !parsed.searchParams.has("utm_source") && !parsed.hostname.endsWith(".local"));
}
for (const [id, record] of Object.entries(sources)) {
  assert.equal(id, record.id);
  for (const key of ["title", "publisher", "type", "description", "claimsSupported"]) assert.ok(record[key]?.trim(), `${id}: ${key}`);
  assert.match(record.reviewDate, date);
  publicUrl(record.url);
}
for (const project of projects) {
  for (const key of ["name", "publisher", "browsers", "maturity", "description", "risk", "group"]) assert.ok(project[key]?.trim(), `${project.name}: ${key}`);
  assert.match(project.reviewDate, date);
  publicUrl(project.url);
  if (project.more) {
    publicUrl(project.more.url);
    assert.ok(project.more.title && project.more.description);
  }
}
const supportedStatuses = ["verified", "version-dependent", "experimental", "unavailable"];
for (const setting of settings) {
  assert.match(setting.id, slug);
  assert.ok(Object.hasOwn(groups, setting.category) && setting.variants.length);
  assert.ok(["active-tab", "background", "browser", "operating-system"].includes(setting.scope));
  const combinations = new Set();
  for (const variant of setting.variants) {
    assert.ok(variant.browsers.length && variant.browsers.every(id => Object.hasOwn(browsers, id)));
    assert.ok(variant.platforms.length && variant.platforms.every(id => Object.hasOwn(platforms, id)));
    const specificity = variant.browsers.length * 4 + variant.platforms.length;
    for (const browser of variant.browsers) for (const os of variant.platforms) {
      const key = `${browser}/${os}/${specificity}`;
      assert.ok(!combinations.has(key), `Ambiguous variants for ${setting.id} ${key}`);
      combinations.add(key);
    }
    for (const key of ["effect", "limitations", "tradeoffs", "verify", "undo", "versions"]) assert.ok(variant[key]?.trim(), `${setting.id}: ${key}`);
    assert.ok(variant.steps.length && variant.steps.every(step => step.trim()) && variant.sourceIds.length);
    assert.match(variant.reviewDate, date);
    assert.ok(supportedStatuses.includes(variant.status ?? setting.status));
    assert.ok(["none", "conditional", "browser"].includes(variant.restart));
    assert.ok(["documented", "source-verified", "runtime-verified", "experimental"].includes(variant.evidenceStatus));
    for (const id of variant.sourceIds) assert.ok(Object.hasOwn(sources, id), `${setting.id}: unknown ${id}`);
    for (const [key, value] of Object.entries(variant.exportMappings)) assert.ok(validMapping(key, value), `${setting.id} ${key}`);
  }
}
for (const option of optionRecords) {
  assert.match(option.id, slug);
  assert.ok(ids.has(option.settingId) && optionGroups.includes(option.group));
  assert.ok((option.conflicts ?? []).every(id => id !== option.id && optionIds.has(id)));
}
for (const browser of Object.keys(browsers)) for (const os of Object.keys(platforms)) {
  const records = resolveCatalogue(browser, os);
  assert.ok(records.length >= 6, `${browser}/${os}: empty content`);
  for (const { id, address, preferenceSearch, settingKey } of records) {
    if (address) {
      const route = address === "ms-settings:easeofaccess-visualeffects" ? os === "windows" && id === "reduced-motion" :
        browser === "firefox" ? /^about:(?:config|preferences#(?:general|privacy))$/.test(address) :
        browser === "edge" ? address === "edge://settings/system" :
        /^chrome:\/\/settings\/(?:system|performance)$/.test(address) ||
          (browser === "helium" && /^chrome:\/\/flags\/#(?:force-reduced-motion|smooth-scrolling)$/.test(address));
      assert.ok(route, `${browser}/${os}/${id}: unexpected settings shortcut`);
    }
    if (preferenceSearch) assert.ok(address === "about:config" && preferenceSearch === settingKey, `${id}: invalid preference search`);
  }
  assert.ok(startRecommendations(records, browser).length >= 2);
  const options = profileOptions(records);
  for (const option of options) {
    for (const [key, value] of Object.entries(mappingsFor(option))) assert.ok(validMapping(key, value), `${option.id}: invalid ${key}`);
    if (option.record.status === "experimental") assert.ok(option.optIn);
  }
  for (const preset of presetIds) {
    const picked = presetSelection(browser, os, preset);
    if (preset !== "custom") assert.ok(picked.length);
    const { selected, errors } = resolveSelection(picked, options);
    assert.deepEqual(errors, [], `${browser}/${os}/${preset}`);
    assert.ok(selected.every(option => !option.optIn && !["experimental", "unavailable"].includes(option.record.status)));
    for (const format of availableFormats(selected, true)) assert.ok(exportProfile({ browser, os }, selected, format).text.trim());
  }
}
const html = await readFile(sitePath("index.html"), "utf8");
for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (url.startsWith("https:")) publicUrl(url);
  else if (url.startsWith("#") && !url.includes("=")) assert.ok(html.includes(`id="${url.slice(1)}"`), url);
  else if (!url.startsWith("#")) {
    assert.ok(url.startsWith("./"), url);
    assert.ok((await stat(sitePath(url))).isFile(), url);
  }
}
assert.ok(!html.includes(".specs/"), "site must not link to raw inputs");
console.log(`${settings.length} settings, ${sources ? Object.keys(sources).length : 0} sources, ${projects.length} external projects, 12 reviewed documentation views.`);
