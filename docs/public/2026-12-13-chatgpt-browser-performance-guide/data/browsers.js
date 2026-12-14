export const browsers = { firefox: "Firefox", chromium: "Chromium / Chrome", edge: "Microsoft Edge", helium: "Helium" };
export const platforms = { linux: "Linux", windows: "Windows", macos: "macOS" };
export const browserIds = Object.keys(browsers);
export const platformIds = Object.keys(platforms);
export const chromiumFamily = ["chromium", "edge", "helium"];
export const groups = {
  motion: "Motion and rendering",
  background: "Energy and background activity",
  network: "Network and media",
  profiles: "Profiles and automation",
  chatgpt: "ChatGPT-specific",
  advanced: "Advanced experiments"
};
