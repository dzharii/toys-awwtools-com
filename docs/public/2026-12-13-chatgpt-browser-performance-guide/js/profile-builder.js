import { optionRecords, presets } from "../data/presets.js";

export function profileOptions(records) {
  const byId = new Map(records.map(record => [record.id, record]));
  return optionRecords.flatMap(option => {
    const record = byId.get(option.settingId);
    return !record || record.status === "unavailable" ? [] : [{ ...option, record, value: option.value ?? record.value }];
  });
}

export function presetSelection(browser, os, preset) {
  const entries = presets[browser]?.[os] ?? {};
  return Array.isArray(entries[preset]) ? [...entries[preset]] : [];
}

export function resolveSelection(ids, options) {
  const byId = new Map(options.map(option => [option.id, option]));
  const missing = ids.filter(id => !byId.has(id));
  const selected = [...new Set(ids)].flatMap(id => byId.has(id) ? [byId.get(id)] : []);
  const errors = [];
  if (missing.length) errors.push("Some linked options do not apply to this environment. Clear those options or choose a compatible target.");
  for (const [index, a] of selected.entries()) {
    for (const b of selected.slice(index + 1)) {
      if (a.exclusive && a.exclusive === b.exclusive || a.conflicts?.includes(b.id) || b.conflicts?.includes(a.id)) {
        errors.push(`${a.record.title} (${a.value}) and ${b.record.title} (${b.value}) cannot be exported together. Select one.`);
      }
    }
  }
  return { selected, errors };
}
