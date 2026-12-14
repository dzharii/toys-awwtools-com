export const presetIds = ["recommended", "balanced", "aggressive", "background", "custom"];
export const optionGroups = ["Motion", "Rendering", "Media", "Networking", "Background", "Advanced"];
const option = (id, group, settingId = id, fields = {}) => ({ id, group, settingId, ...fields });
export const optionRecords = [
  option("reduced-motion", "Motion"),
  option("chromium-launch-motion", "Motion", "chromium-launch-motion", { optIn: true, conflicts: ["reduced-motion"] }),
  option("smooth-scrolling", "Motion"),
  option("firefox-30", "Rendering", "firefox-refresh-rate", { exclusive: "rate", value: 30, optIn: true }),
  option("firefox-15", "Rendering", "firefox-refresh-rate", { exclusive: "rate", value: 15, optIn: true }),
  option("helium-30", "Rendering", "helium-fps", { exclusive: "rate", value: 30, optIn: true }),
  option("helium-15", "Rendering", "helium-fps", { exclusive: "rate", value: 15, optIn: true }),
  option("animated-images", "Media"),
  option("autoplay", "Media"),
  ...["link-prefetch", "dns-prefetch", "network-predictor", "speculative-connections", "addressbar-connections", "preload-pages"].map(id => option(id, "Networking")),
  option("tab-unloading", "Background"),
  option("memory-saver", "Background", "memory-saver", { conflicts: ["memory-saver-maximum"] }),
  option("memory-saver-maximum", "Background"),
  option("sleeping-tabs", "Background"),
  option("edge-energy-saver", "Background"),
  option("firefox-site-css", "Advanced", "firefox-site-css", { optIn: true })
];
const motion = ["reduced-motion"];
const foxBalanced = [...motion, "smooth-scrolling", "animated-images", "autoplay", "link-prefetch"];
const foxAggressive = [...foxBalanced, "dns-prefetch", "network-predictor", "speculative-connections", "addressbar-connections"];
const choices = {
  firefox: { recommended: motion, balanced: foxBalanced, aggressive: foxAggressive, background: ["tab-unloading"] },
  chromium: { recommended: motion, balanced: [...motion, "memory-saver", "preload-pages"], aggressive: [...motion, "memory-saver-maximum", "preload-pages"], background: ["memory-saver"] },
  edge: { recommended: motion, balanced: [...motion, "sleeping-tabs"], aggressive: [...motion, "sleeping-tabs", "preload-pages"], background: ["sleeping-tabs"] },
  helium: { recommended: motion, balanced: [...motion, "memory-saver"], aggressive: [...motion, "memory-saver", "preload-pages"], background: ["memory-saver"] }
};
export const presets = Object.fromEntries(Object.entries(choices).map(([browser, entries]) =>
  [browser, Object.fromEntries(["linux", "windows", "macos"].map(os => [os, { ...entries, custom: [] }]))]));
