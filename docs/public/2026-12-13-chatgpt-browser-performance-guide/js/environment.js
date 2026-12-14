export function detectEnvironment({ userAgent = "", userAgentData } = {}) {
  const ua = typeof userAgent === "string" ? userAgent : "";
  const hints = userAgentData ?? {};
  const platform = typeof hints.platform === "string" ? hints.platform.toLowerCase() : "";
  const brands = new Set((Array.isArray(hints.brands) ? hints.brands : []).map(entry => entry?.brand));
  const mobile = hints.mobile === true || /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || ["android", "ios"].includes(platform);
  const chromeos = /CrOS/i.test(ua) || ["chrome os", "chromeos"].includes(platform);
  const desktop = !mobile && !chromeos;
  const os = desktop && (
    (["windows", "macos", "linux"].includes(platform) ? platform : null) ||
    (/Windows NT/i.test(ua) ? "windows" : /Macintosh|Mac OS X/i.test(ua) ? "macos" : /Linux/i.test(ua) ? "linux" : null)
  ) || null;
  const edge = brands.has("Microsoft Edge") || /\bEdg\/\d|\bEdge\/\d/i.test(ua);
  const firefox = /\bFirefox\/\d/i.test(ua);
  const unsupported = /\b(?:OPR|Opera|Vivaldi|SamsungBrowser|YaBrowser|UCBrowser)\//i.test(ua);
  const chromium = brands.has("Chromium") || brands.has("Google Chrome") || /\b(?:Chrome|Chromium)\/\d/i.test(ua);
  const browser = !desktop || unsupported || firefox && (edge || chromium) ? null :
    edge ? "edge" : firefox ? "firefox" : chromium ? "chromium" : null;
  return { browser, os, desktop, reason: mobile ? "mobile" : chromeos ? "chromeos" : null };
}
