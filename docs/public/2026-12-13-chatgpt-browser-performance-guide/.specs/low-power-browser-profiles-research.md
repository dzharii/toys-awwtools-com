# **Low-power browser profiles for ChatGPT and JavaScript-heavy websites**

Research and configuration recommendations | December 13, 2026 | Linux x86-64, Firefox, Chromium, Edge and Helium

## **1. Executive summary**

There are browser-level mechanisms that can reduce rendering frequency, animation, background execution, speculative networking and overall resource consumption. Some can be configured persistently through configuration files, enterprise policies or command-line switches.

However, there is an important distinction for your particular investigation: **reducing rendering frequency is not the same as reducing React update frequency.** A browser can render at 15 FPS while the application continues processing streamed responses, updating its component tree, requesting synchronous layouts and indexing conversations at the original frequency.

Based on your profiler report, I would prioritize the following opportunities.

| Mechanism                       | Target                               | Priority for your case       |
| ------------------------------- | ------------------------------------ | ---------------------------- |
| Native reduced motion           | Word-reveal animation                | Essential; already validated |
| Foreground frame-rate limiting  | Rendering and animation cadence      | High                         |
| Reduced automatic scrolling     | Forced synchronous layout            | High                         |
| Streaming update batching       | React, DOM updates, formatting       | Very high                    |
| Browser Energy Saver            | Frame rate and background execution  | High                         |
| Simplified website styling      | Paint, effects, transitions          | Medium                       |
| Disabling speculative loading   | Unnecessary network and CPU activity | Medium globally              |
| Sleeping or unloading tabs      | Background CPU and memory            | Medium globally              |
| CPU throttling                  | Execution speed or CPU allocation    | Experimental                 |
| Network buffering               | Application input cadence            | Experimental                 |
| Disabling hardware acceleration | GPU offloading                       | Not recommended initially    |

Your existing measurements already establish that the word-reveal animation is worth suppressing. The next significant opportunity is to reduce the frequency of foreground work without simply making the main thread slower.

**Two particularly relevant discoveries from the source-code research:**

- Firefox supports an explicit refresh-driver rate through `layout.frame_rate`.
- Helium has its own configurable Energy Saver frame-rate limiter, implemented as a patch to Chromium's battery-saver subsystem.

Both are more relevant to your objective than generic browser optimization guides that primarily address page-load speed or inactive tabs.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://source.firefox.dev\&sz=32)

Firefox Source Docs documentation+3



## **2. Firefox: recommended native low-power profile**

Firefox is the best starting point for your investigation because you already have detailed baseline measurements and it exposes rendering-related preferences directly.

### **2.1. Foreground rendering and animation settings**

Open `about:config`.

| Preference                       | Recommended value | Effect                                               |
| -------------------------------- | ----------------- | ---------------------------------------------------- |
| `ui.prefersReducedMotion`        | `1` (integer)     | Exposes native reduced-motion preference to websites |
| `layout.frame_rate`              | `30`              | Requests a 30 Hz refresh-driver rate                 |
| `general.smoothScroll`           | `false`           | Disables browser smooth scrolling                    |
| `image.animation_mode`           | `"none"`          | Disables animated image playback                     |
| `media.autoplay.default`         | `5`               | Blocks audio and video autoplay by default           |
| `layers.acceleration.disabled`   | `false`           | Keeps hardware acceleration available                |
| `browser.tabs.unloadOnLowMemory` | `true`            | Allows inactive-tab unloading under memory pressure  |

The first two preferences are the most important for the foreground ChatGPT workload. Animated images and autoplay primarily benefit general browsing. Hardware acceleration should remain available because moving graphics work from the GPU onto the CPU would be counterproductive without evidence of a graphics-driver problem.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.mozilla.org\&sz=32)

MDN+4



### **2.2. Experiment with the refresh-driver frequency**

Firefox's `layout.frame_rate` is particularly interesting because it provides a mechanism for deliberately trading visual smoothness for potentially less rendering work.

Rendering frequency comparison

**120 FPS**

8.3 ms/frame

High-refresh display

**60 FPS**

16.7 ms/frame

Conventional refresh rate

**30 FPS**

33.3 ms/frame

Recommended first experiment

**15 FPS**

66.7 ms/frame

Aggressive text-oriented profile

**10 FPS**

100.0 ms/frame

Experimental minimal-motion profile

Frame scheduling intervals, not measured CPU savings.

The preference values have these meanings:

| Value | Meaning                                 |
| ----- | --------------------------------------- |
| `-1`  | Automatic, default                      |
| `0`   | ASAP rendering, used for testing; avoid |
| `60`  | Software refresh timing at 60 Hz        |
| `30`  | Software refresh timing at 30 Hz        |
| `15`  | Software refresh timing at 15 Hz        |
| `10`  | Software refresh timing at 10 Hz        |

Do not assume that halving the refresh rate halves CPU utilization. It can reduce refresh-driven work, but JavaScript tasks and synchronous geometry reads can still execute between frames.

**Linux-specific caveat:** Mozilla has an open bug documenting situations where `layout.frame_rate` is ineffective under Wayland unless `widget.wayland.vsync.enabled` is disabled. Resist Fingerprinting can also interfere with the preference.

Your report mentions an X11 window, so I would first test the frame-rate preference without changing the display backend.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://source.firefox.dev\&sz=32)

Firefox Source Docs documentation+4



Relevant documentation and investigations:

| Resource                                                                                                                          | Relevance                                       |
| --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| [Firefox Silk architecture](https://source.firefox.dev/docs/gfx/Silk.html?utm_source=chatgpt.com)                                 | Native vsync and refresh timers                 |
| [Mozilla frame-rate preference explanation](https://support.mozilla.org/en-US/questions/1525995?utm_source=chatgpt.com)           | Preference semantics                            |
| [Firefox Bug 1771017](https://bugzilla.mozilla.org/show_bug.cgi?id=1771017\&utm_source=chatgpt.com)                               | Wayland limitations                             |
| [Firefox Bug 1924360](https://bugzilla.mozilla.org/show_bug.cgi?id=1924360\&utm_source=chatgpt.com)                               | Reported versus actual refresh rate             |
| [Firefox Bug 1863853](https://bugzilla.mozilla.org/show_bug.cgi?id=1863853\&utm_source=chatgpt.com)                               | Private-mode fingerprinting interaction         |
| [Firefox Bug 1897251](https://bugzilla.mozilla.org/show_bug.cgi?id=1897251\&utm_source=chatgpt.com)                               | Fingerprinting resistance interaction           |
| [Mozilla accessibility frame-rate discussion](https://support.mozilla.org/en-US/questions/1396484?utm_source=chatgpt.com)         | Very low frame-rate use                         |
| [ArchWiki Firefox configuration](https://wiki.archlinux.org/title/firefox?utm_source=chatgpt.com#Frame_rate)                      | Linux configuration                             |
| [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame?utm_source=chatgpt.com) | Relationship between refresh rate and callbacks |
| [Community low-resource user.js](https://gist.github.com/nikescar/512208e99e10f0e1ce627afc8317edeb?utm_source=chatgpt.com)        | Example of a 30 FPS configuration               |

### **2.3. Disable speculative browser activity**

These settings reduce unnecessary predictive requests and connections during general browsing. They do not directly target the React rendering path.

```
user_pref("network.prefetch-next", false);
user_pref("network.dns.disablePrefetch", true);
user_pref("network.predictor.enabled", false);
user_pref("network.http.speculative-parallel-limit", 0);
user_pref("browser.urlbar.speculativeConnect.enabled", false);
```

The trade-off is potentially slower navigation to new pages.

References: [Mozilla automatic connections documentation](https://support.mozilla.org/en-US/kb/how-stop-firefox-making-automatic-connections?utm_source=chatgpt.com), [Debian Firefox configuration](https://wiki.debian.org/Firefox?utm_source=chatgpt.com), [Betterfox user.js](https://github.com/yokoffing/Betterfox/blob/main/user.js?utm_source=chatgpt.com), and [Mozilla Bug 2093101](https://bugzilla.mozilla.org/show_bug.cgi?id=2093101\&utm_source=chatgpt.com).

### **2.4. Complete Firefox profile: automated installation**

Create a dedicated persistent ChatGPT browser profile rather than modifying your normal Firefox profile.

The following Bash script creates the directory and writes its configuration. It does not require root access.

```
PROFILE="$HOME/.local/share/firefox-chatgpt-low-power"

mkdir -p "$PROFILE"
chmod 700 "$PROFILE"

cat > "$PROFILE/user.js" <<'EOF'
// Motion and refresh rate
user_pref("ui.prefersReducedMotion", 1);
user_pref("layout.frame_rate", 30);
user_pref("general.smoothScroll", false);
user_pref("image.animation_mode", "none");

// Media
user_pref("media.autoplay.default", 5);
user_pref("layers.acceleration.disabled", false);

// Speculative networking
user_pref("network.prefetch-next", false);
user_pref("network.dns.disablePrefetch", true);
user_pref("network.predictor.enabled", false);
user_pref("network.http.speculative-parallel-limit", 0);
user_pref("browser.urlbar.speculativeConnect.enabled", false);

// Memory pressure
user_pref("browser.tabs.unloadOnLowMemory", true);
EOF

firefox --no-remote --profile "$PROFILE" \
  https://chatgpt.com/
```

Firefox imports `user.js` at startup. The profile retains authentication and browser data between launches, but remains separate from your normal browsing environment. The script replaces the `user.js` file in this dedicated directory if rerun.

To create the more aggressive profile, change:

```
user_pref("layout.frame_rate", 15);
```

To restore automatic refresh timing:

```
user_pref("layout.frame_rate", -1);
```

Deleting a line from `user.js` does not necessarily reset its previously applied preference. Explicitly reset it through `about:config`, or set the intended replacement value.

Official configuration documentation:&#x20;

[image](https://www.google.com/s2/favicons?domain=https://support.mozilla.org\&sz=32)

Firefox Help+4



### **2.5. Global configuration for all Firefox profiles**

Firefox supports three principal deployment mechanisms.

| Mechanism       | Scope                | Intended use                            |
| --------------- | -------------------- | --------------------------------------- |
| `user.js`       | Individual profile   | Dedicated low-power browser             |
| `policies.json` | Browser installation | Centrally managed settings              |
| AutoConfig      | Browser installation | Setting defaults or locking preferences |

For a global configuration, Mozilla's AutoConfig mechanism can establish preference defaults. For example, an `autoconfig.cfg` file can contain:

```
// Firefox low-power defaults
defaultPref("ui.prefersReducedMotion", 1);
defaultPref("layout.frame_rate", 30);
defaultPref("general.smoothScroll", false);
defaultPref("image.animation_mode", "none");
```

The corresponding AutoConfig bootstrap file, normally placed under the installation's `defaults/pref/` directory, contains:

```
pref("general.config.filename", "autoconfig.cfg");
pref("general.config.obscure_value", 0);
```

Follow Mozilla's installation-specific instructions. The exact paths vary with Linux packaging.

Resources: [Official AutoConfig documentation](https://support.mozilla.org/en-US/kb/customizing-firefox-using-autoconfig?utm_source=chatgpt.com), [Firefox administrator preference policy](https://firefox-admin-docs.mozilla.org/reference/policies/preferences/?utm_source=chatgpt.com), [Mozilla policy templates on GitHub](https://github.com/mozilla/policy-templates?utm_source=chatgpt.com).

For your use case, I would prefer `user.js`. It makes the profile independently reproducible and avoids modifying unrelated Firefox sessions.

## **3. Chromium and Google Chrome**

Chromium has more extensive native energy-saving infrastructure than Firefox, including compositor throttling, renderer-process battery-saver notifications and background-tab freezing.

### **3.1. Standard performance settings**

Open `chrome://settings/performance`.

| Setting                     | Recommended value                             |
| --------------------------- | --------------------------------------------- |
| Energy Saver                | Enabled                                       |
| Memory Saver                | Enabled                                       |
| Memory Saver aggressiveness | Maximum                                       |
| Preload pages               | Disabled                                      |
| Graphics acceleration       | Enabled                                       |
| Always keep ChatGPT active  | Enabled if background generation is important |

Chromium's source code explicitly sets the frame-sink throttling rate to 30 Hz when Battery Saver activates. This is not merely a background-tab optimization.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://raw.githubusercontent.com\&sz=32)

GitHub+2



### **3.2. Command-line switches**

The following creates an independent Chromium instance with native reduced motion enabled:

```
chromium \
  --user-data-dir="$HOME/.local/share/chromium-low-power" \
  --force-prefers-reduced-motion \
  https://chatgpt.com/
```

The reduced-motion switch is implemented directly in Chromium's graphics subsystem.

References: [Chromium switches source](https://chromium.googlesource.com/chromium/src/+/main/ui/gfx/switches.cc?utm_source=chatgpt.com), [Chromium animation implementation](https://chromium.googlesource.com/chromium/src/+/main/ui/gfx/animation/animation.cc?utm_source=chatgpt.com), [Chromium command-line documentation](https://www.chromium.org/developers/how-tos/run-chromium-with-flags/?utm_source=chatgpt.com).

### **3.3. Important discovery: permanently enabled Battery Saver**

Chromium internally supports four Battery Saver states.

| Internal value | Meaning                         |
| -------------- | ------------------------------- |
| `0`            | Disabled                        |
| `1`            | Enabled below battery threshold |
| `2`            | Enabled on battery              |
| `3`            | Enabled unconditionally         |

The fourth state is particularly useful for desktop computers and plugged-in laptops.

I verified both the enumeration and the implementation that handles state `3`. It activates Battery Saver without requiring battery discharge.

The internal preference is:

```
performance_tuning.battery_saver_mode.state
```

It belongs to Chromium's `Local State` configuration file rather than the individual profile's `Preferences` file.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://raw.githubusercontent.com\&sz=32)

GitHub+2



This enables an interesting experimental configuration.

With the dedicated browser instance completely closed, execute:

```
PROFILE="$HOME/.local/share/chromium-low-power"

mkdir -p "$PROFILE"

python3 - "$PROFILE/Local State" <<'PY'
import json
import sys
from pathlib import Path

path = Path(sys.argv[1])

data = (
    json.loads(path.read_text())
    if path.exists()
    else {}
)

performance = data.setdefault("performance_tuning", {})

performance.setdefault(
    "battery_saver_mode", {}
)["state"] = 3

path.write_text(json.dumps(data, indent=2))
PY

chromium \
  --user-data-dir="$PROFILE" \
  --force-prefers-reduced-motion \
  https://chatgpt.com/
```

**Status:** source-code-verified but not runtime-tested on your Chromium build. This is an internal preference, not a supported public configuration contract. A future browser version may change or overwrite it.

Do not confuse internal state `3` with the enterprise `BatterySaverModeAvailability` policy, which does not expose that value.

### **3.4. Enterprise configuration**

Chromium also supports declarative JSON policies.

```
{
  "HighEfficiencyModeEnabled": true,
  "MemorySaverModeSavings": 2,
  "NetworkPredictionOptions": 2,
  "HardwareAccelerationModeEnabled": true,
  "BatterySaverModeAvailability": 1
}
```

| Browser       | Linux policy directory              |
| ------------- | ----------------------------------- |
| Chromium      | `/etc/chromium/policies/managed/`   |
| Google Chrome | `/etc/opt/chrome/policies/managed/` |

Verify the loaded configuration using `chrome://policy`.

The Battery Saver policy above activates the supported low-battery behavior. Omit it when testing the unsupported unconditional `Local State` override, because a managed preference can take precedence.

### **Chromium reference register**

These ten resources cover the implementation, configuration mechanisms and documented behavior.

| Resource                                                                                                                                                                           | Subject                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| [Battery Saver implementation](https://github.com/chromium/chromium/blob/main/chrome/browser/performance_manager/user_tuning/battery_saver_mode_manager.cc?utm_source=chatgpt.com) | Frame throttling and activation       |
| [Performance preference definitions](https://github.com/chromium/chromium/blob/main/components/performance_manager/public/user_tuning/prefs.h?utm_source=chatgpt.com)              | Internal configuration values         |
| [Preference validation implementation](https://github.com/chromium/chromium/blob/main/components/performance_manager/user_tuning/prefs.cc?utm_source=chatgpt.com)                  | Accepted configuration values         |
| [Battery Saver policy](https://chromeenterprise.google/policies/?utm_source=chatgpt.com#BatterySaverModeAvailability)                                                              | Supported enterprise configuration    |
| [Chrome performance settings](https://support.google.com/chrome/answer/12929150?utm_source=chatgpt.com)                                                                            | User-facing settings                  |
| [Chrome developer Energy Saver guide](https://developer.chrome.com/blog/memory-and-energy-saver-mode?utm_source=chatgpt.com)                                                       | Rendering and frame-rate implications |
| [Background JavaScript throttling](https://developer.chrome.com/blog/timer-throttling-in-chrome-88?utm_source=chatgpt.com)                                                         | Timer scheduling                      |
| [Chromium Linux administration](https://www.chromium.org/administrators/linux-quick-start/?utm_source=chatgpt.com)                                                                 | Policy deployment                     |
| [Chromium command-line switches](https://www.chromium.org/developers/how-tos/run-chromium-with-flags/?utm_source=chatgpt.com)                                                      | Launch configuration                  |
| [Chromium switches catalogue](https://peter.sh/experiments/chromium-command-line-switches/?utm_source=chatgpt.com)                                                                 | Discovering experimental switches     |

## **4. Helium: configurable low-frame-rate Chromium**

Recommended experimental Chromium-based browser for your use case.

Helium contains an unusually relevant modification to Chromium: **a configurable Energy Saver frame-rate limit**.

Upstream Chromium uses a fixed 30 FPS value. Helium changes this implementation so the value can be supplied through a command-line switch:

```
--energy-saver-fps-limit=15
```

I inspected the actual upstream Helium patch. It parses a positive integer from the command line and passes it into Chromium's frame-throttling subsystem when Energy Saver is active.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://github.com\&sz=32)

GitHub+1



| Switch value | Requested limit                     |
| ------------ | ----------------------------------- |
| `60`         | 60 FPS                              |
| `30`         | 30 FPS                              |
| `20`         | 20 FPS                              |
| `15`         | 15 FPS                              |
| `10`         | 10 FPS                              |
| `5`          | 5 FPS                               |
| `9001`       | Disables this frame-rate throttling |

Values such as 15 and 10 are accepted by the examined command-line implementation, although they are not necessarily exposed in the graphical flags interface.

### **Recommended Helium launch command**

```
helium \
  --user-data-dir="$HOME/.local/share/helium-low-power" \
  --force-prefers-reduced-motion \
  --energy-saver-fps-limit=15 \
  https://chatgpt.com/
```

Replace `helium` with the actual executable name if required by your package.

Energy Saver must also be active. The frame-rate switch alone does not activate it.

You can experiment with the same internal `Local State` configuration described in section 3.3, using the Helium profile directory instead.

### **Source references**

[Helium official website](https://helium.computer/?utm_source=chatgpt.com) · [Helium GitHub repository](https://github.com/imputnet/helium?utm_source=chatgpt.com) · [Exact frame-rate limiter patch](https://github.com/imputnet/helium/blob/main/patches/helium/core/add-low-power-framerate-flag.patch?utm_source=chatgpt.com) · [Helium-specific flag documentation](https://deepwiki.com/imputnet/helium-chromium/8.4-helium-specific-flags?utm_source=chatgpt.com)

This is one of the strongest browser-level alternatives I found. It gives you a configurable foreground rendering limit without requiring a custom Chromium compilation.

## **5. Microsoft Edge**

Edge provides the most accessible officially documented energy-saving controls, particularly in versions exposing Maximum savings and plugged-in operation.

Open:

```
edge://settings/system
```

Navigate to System and performance > Performance.

| Setting                                  | Recommended value     |
| ---------------------------------------- | --------------------- |
| Energy Saver                             | On                    |
| Energy-saving mode                       | Maximum, if available |
| Use Energy Saver when connected to power | On, if available      |
| Automatically put tabs to sleep          | On                    |
| Sleeping tabs timeout                    | 5 minutes             |
| Startup Boost                            | Off, if available     |
| Continue running background apps         | Off                   |
| Graphics acceleration                    | On                    |

Microsoft confirms that Edge Energy Saver modifies both foreground and background activity and that it is supported on Linux.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://support.microsoft.com\&sz=32)

Microsoft Support+2



For reduced motion:

```
microsoft-edge \
  --user-data-dir="$HOME/.local/share/edge-low-power" \
  --force-prefers-reduced-motion \
  https://chatgpt.com/
```

### **Enterprise policies**

Historically, Edge has exposed the following configuration:

```
{
  "EfficiencyModeEnabled": true,
  "EfficiencyMode": 0,
  "EfficiencyModeOnPowerEnabled": true,
  "SleepingTabsEnabled": true,
  "SleepingTabsTimeout": 300
}
```

However, Microsoft is transitioning Energy Saver configuration beginning with Edge version 160. Its replacement `BatterySaverModeAvailability` policy has more restrictive activation semantics, and its documentation does not list Linux support.

Consequently, I would verify the available UI settings and `edge://policy` before relying on these legacy policies.

Official references:

[Edge performance features](https://support.microsoft.com/en-us/edge/learn-about-performance-features-in-microsoft-edge?utm_source=chatgpt.com) · [Energy Saver](https://explore.microsoft.com/en-us/edge/features/energy-saver?utm_source=chatgpt.com) · [EfficiencyMode](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/efficiencymode?utm_source=chatgpt.com) · [EfficiencyModeEnabled](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/efficiencymodeenabled?utm_source=chatgpt.com) · [EfficiencyModeOnPowerEnabled](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/efficiencymodeonpowerenabled?utm_source=chatgpt.com) · [New Battery Saver policy](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/batterysavermodeavailability?utm_source=chatgpt.com) · [SleepingTabsEnabled](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/sleepingtabsenabled?utm_source=chatgpt.com) · [SleepingTabsTimeout](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/sleepingtabstimeout?utm_source=chatgpt.com).

## **6. Existing community-maintained browser profiles**

There are several established repositories that provide importable browser configurations. However, their objectives differ substantially from yours.

| Repository                                                                                                               | Primary objective                  | Relevance |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- | --------- |
| [Betterfox](https://github.com/yokoffing/Betterfox?utm_source=chatgpt.com)                                               | Firefox performance and privacy    | High      |
| [Betterfox Fastfox.js](https://github.com/yokoffing/Betterfox/blob/main/Fastfox.js?utm_source=chatgpt.com)               | Browser performance preferences    | High      |
| [Betterfox Peskyfox.js](https://github.com/yokoffing/Betterfox/blob/main/Peskyfox.js?utm_source=chatgpt.com)             | Removing unwanted features         | High      |
| [Betterfox Common Overrides](https://github.com/yokoffing/Betterfox/wiki/Common-Overrides?utm_source=chatgpt.com)        | Custom profile configuration       | High      |
| [Arkenfox user.js](https://github.com/arkenfox/user.js?utm_source=chatgpt.com)                                           | Privacy and security               | Medium    |
| [Pyllyukko user.js](https://github.com/pyllyukko/user.js?utm_source=chatgpt.com)                                         | Configuration and hardening        | Medium    |
| [Low-resource Firefox user.js](https://gist.github.com/nikescar/512208e99e10f0e1ce627afc8317edeb?utm_source=chatgpt.com) | Includes low-resource settings     | High      |
| [Chromium Hardening Guide](https://rknf404.github.io/chromium-hardening-guide/MANUAL_CONFIG/?utm_source=chatgpt.com)     | Chromium policies and flags        | Medium    |
| [ArchWiki Firefox](https://wiki.archlinux.org/title/firefox?utm_source=chatgpt.com)                                      | Linux-specific configuration       | High      |
| [Debian Firefox Wiki](https://wiki.debian.org/Firefox?utm_source=chatgpt.com)                                            | Browser preferences and deployment | Medium    |

**I would not import Betterfox or Arkenfox wholesale for this investigation.** Optimizing browsing speed, privacy, memory and energy consumption are different objectives. Increasing parallelism, buffering capacity or cache sizes may improve page-load benchmarks without reducing sustained foreground CPU usage.

Use these repositories as preference catalogues and selectively incorporate settings.

## **7. ChatGPT-specific optimization extensions**

This part of the research produced a particularly relevant result. Several developers are independently investigating the same problems described in your performance autopsy.

### **7.1. Butter for ChatGPT**

Repository: [SimianW/butter](https://github.com/SimianW/butter?utm_source=chatgpt.com)

This is the closest existing implementation to the optimization you proposed in your report.

Butter implements streaming update throttling, offscreen rendering suppression, conversation containment changes and history pagination adjustments.

Most importantly, I inspected its actual [streaming throttle implementation](https://github.com/SimianW/butter/blob/main/extension/stream/throttle-main.js?utm_source=chatgpt.com).

It identifies a particular ChatGPT streaming publication callback and limits its execution frequency. Its default interval is **250 milliseconds**, equivalent to approximately four publications per second when continuously scheduled.

It hooks `requestAnimationFrame` and `cancelAnimationFrame`, but delays only callbacks matching its expected streaming-smoother signature.

This is substantially more targeted than globally throttling every browser animation callback.

### **Published benchmark results**

Total main-thread blocking during streaming

Standard ChatGPT

**76.4 s**

With Butter

**11.5 s**

95th-percentile streaming frame duration

Standard ChatGPT

**317 ms**

With Butter

**50 ms**

Developer-reported benchmarks, 5–6 runs per condition, Linux Chromium without GPU acceleration. Not independently reproduced.

Even more interestingly, Butter's developer describes a visible-content inspection routine that reads styles inside otherwise skipped elements, triggering expensive layout work.

That description is consistent with the separate visible-content fingerprint walker identified in your E08 investigation, although I cannot establish that they are the exact same implementation.

Butter also specifically addresses deferred work that occurs when a long response finishes.

The project is currently an alpha-stage Chromium extension. Firefox is not supported. Its reported benchmark gains apply to combined optimizations, not exclusively the streaming throttle.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://github.com\&sz=32)

GitHub+3



Relevant files:

| Resource                                                                                                                   | Purpose                        |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| [Streaming throttle](https://github.com/SimianW/butter/blob/main/extension/stream/throttle-main.js?utm_source=chatgpt.com) | Selective publication batching |
| [Implementation documentation](https://github.com/SimianW/butter/blob/main/docs/how-it-works.md?utm_source=chatgpt.com)    | Architecture and trade-offs    |
| [Benchmark report](https://github.com/SimianW/butter/blob/main/docs/benchmarks.md?utm_source=chatgpt.com)                  | Measurements and methodology   |
| [Extension source](https://github.com/SimianW/butter/tree/main/extension?utm_source=chatgpt.com)                           | Implementation                 |
| [Releases](https://github.com/SimianW/butter/releases?utm_source=chatgpt.com)                                              | Installable packages           |

I would investigate this repository before implementing your own streaming throttle from scratch.

### **7.2. Other ChatGPT-specific projects**

The following ten repositories offer different approaches to frontend performance.

| Project                                                                                                         | Approach                                                  |
| --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [Butter](https://github.com/SimianW/butter?utm_source=chatgpt.com)                                              | Streaming batching, containment and rendering suppression |
| [longchat-perf](https://github.com/HanzheLee/longchat-perf?utm_source=chatgpt.com)                              | Streaming effects, rendering and editor batching          |
| [GPT-Cleaner](https://github.com/Navid-gh/GPT-Cleaner?utm_source=chatgpt.com)                                   | Message DOM virtualization                                |
| [ChatGPT Virtualiser](https://github.com/NathanBarnard/chatgpt-virtualiser?utm_source=chatgpt.com)              | Progressive history visibility                            |
| [Light Session](https://github.com/RandomSasquatch/light-session-for-chatgpt?utm_source=chatgpt.com)            | Firefox and Chromium DOM trimming                         |
| [GPTlagfixer](https://github.com/imhansu13/gptlagfixer?utm_source=chatgpt.com)                                  | Reduces conversation data presented to the frontend       |
| [GPT Performance Optimizer](https://github.com/sergey-pimenov/gpt_performance_optimizer?utm_source=chatgpt.com) | Restricts conversation data before React processes it     |
| [ChatGPT Lag Fixer](https://github.com/blankTwo/chatgpt-lag-fixer?utm_source=chatgpt.com)                       | WASM-assisted history trimming                            |
| [GPT Local Speed Booster](https://github.com/h1de0x/gpt-local-speed-booster?utm_source=chatgpt.com)             | Firefox-specific conversation trimming                    |
| [ChatGPT Conversation Pruner](https://github.com/slhaf/ChatGPT-Conversation-Pruner?utm_source=chatgpt.com)      | Limits retained conversation turns                        |

There is also a relevant user-submitted report in the [OpenAI Codex GitHub repository, issue #44766](https://github.com/openai/codex/issues/44766?utm_source=chatgpt.com), describing severe frontend lag in long ChatGPT conversations.

These projects demonstrate that the problem is being investigated by multiple independent developers. Their existence does not establish that every implementation is correct or safe.

Because extensions operating on `chatgpt.com` can potentially access conversation contents, review their source, permissions and network behavior before installation. Use a separate experimental profile and do not install several optimization extensions simultaneously.

## **8. CSS-only low-power mode**

A less invasive option is to apply website-specific CSS through Firefox's `userContent.css` or an extension such as [Stylus](https://github.com/openstyles/stylus?utm_source=chatgpt.com).

For Firefox, enable:

```
user_pref(
  "toolkit.legacyUserProfileCustomizations.stylesheets",
  true
);
```

Create the following file inside your Firefox profile:

```
chrome/userContent.css
```

### **ChatGPT-specific stylesheet**

```
@-moz-document domain("chatgpt.com") {
  *,
  *::before,
  *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }

  * {
    backdrop-filter: none !important;
  }
}
```

This suppresses CSS animations, transitions, smooth CSS scrolling and backdrop filters.

It does not prevent JavaScript-driven animations, React updates, explicit scrolling calls or conversation indexing. Some website components also depend on animation completion events, so test the stylesheet before adopting it permanently.

Native reduced motion should remain enabled independently.

### **Offscreen rendering suppression**

Another experimental CSS property worth investigating is:

```
content-visibility: auto;
```

Applied correctly to individual completed conversation turns, it can allow the browser to defer offscreen layout and painting.

Conceptual illustration. Dashed region represents the visible viewport.

However, your profiler report identifies repeated geometry reads. Those reads can force work inside otherwise skipped content. Naively applying `content-visibility` across the entire conversation could therefore make some operations worse.

References: [MDN content-visibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/content-visibility?utm_source=chatgpt.com), [Google rendering optimization guide](https://web.dev/articles/content-visibility?utm_source=chatgpt.com), [Efficient background processing](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/efficient-background-processing?utm_source=chatgpt.com), [Forced reflow documentation](https://developer.chrome.com/docs/performance/insights/forced-reflow?utm_source=chatgpt.com), and [Butter implementation findings](https://github.com/SimianW/butter/blob/main/docs/how-it-works.md?utm_source=chatgpt.com).

## **9. Automated browser control through Playwright**

Since your existing investigation already uses Playwright, you can configure reproducible browser profiles without manually navigating browser settings.

### **Firefox**

```
import { firefox } from "playwright";

const context = await firefox.launchPersistentContext(
  "./profiles/firefox-low-power",
  {
    headless: false,
    reducedMotion: "reduce",

    firefoxUserPrefs: {
      "ui.prefersReducedMotion": 1,
      "layout.frame_rate": 30,
      "general.smoothScroll": false,
      "image.animation_mode": "none",
      "network.prefetch-next": false,
      "network.dns.disablePrefetch": true,
      "network.predictor.enabled": false,
      "network.http.speculative-parallel-limit": 0,
      "browser.tabs.unloadOnLowMemory": true
    }
  }
);

const page = context.pages()[0] ?? await context.newPage();

await page.goto("https://chatgpt.com/");
```

### **Chromium**

```
import { chromium } from "playwright";

const context = await chromium.launchPersistentContext(
  "./profiles/chromium-low-power",
  {
    headless: false,
    reducedMotion: "reduce",

    args: [
      "--force-prefers-reduced-motion"
    ]
  }
);

const page = context.pages()[0] ?? await context.newPage();

await page.goto("https://chatgpt.com/");
```

### **Existing page only**

For a ChatGPT-specific override without modifying all websites:

```
await page.emulateMedia({
  reducedMotion: "reduce"
});
```

References: [Playwright BrowserType API](https://playwright.dev/docs/api/class-browsertype?utm_source=chatgpt.com), [Playwright emulation](https://playwright.dev/docs/emulation?utm_source=chatgpt.com), [BrowserContext documentation](https://playwright.dev/docs/api/class-browsercontext?utm_source=chatgpt.com).

These are configuration mechanisms rather than continuous automation. Once configured, avoid repeatedly inspecting the page while profiling.

## **10. Buffering streaming responses**

This is the opportunity most directly aligned with your original objective.

You want the application to receive or publish fewer updates, each containing more text.

### **Streaming publication frequency**

Illustrative publication schedules. These are not measured ChatGPT update frequencies.

There are four fundamentally different ways to implement this.

| Mechanism                        | What gets throttled           | Assessment                                     |
| -------------------------------- | ----------------------------- | ---------------------------------------------- |
| Browser frame-rate limit         | Rendering opportunities       | Easy, safe starting point                      |
| Application publication throttle | React-facing streamed updates | Best targeted opportunity                      |
| Network response buffering       | Delivery of incoming bytes    | Experimental                                   |
| CPU quota                        | Available execution time      | Protects system resources, not an optimization |

### **10.1. Firefox network buffering extension**

Firefox exposes a relevant WebExtension API:

```
browser.webRequest.filterResponseData(requestId)
```

It provides a `StreamFilter`, which allows an extension to receive response bytes and control when they are written back into the browser's response stream.

This makes it technically possible to prototype:

```
ChatGPT SSE response
        |
        v
Firefox StreamFilter
        |
        v
Buffer incoming bytes
        |
        v
Flush every 250 milliseconds
        |
        v
ChatGPT stream consumer
```

The extension could preserve every response byte and its order while changing delivery timing.

Potential experimental configuration:

| Parameter                    | Initial value                             |
| ---------------------------- | ----------------------------------------- |
| Flush interval               | 250 ms                                    |
| Alternative interval         | 500 ms                                    |
| Maximum buffered bytes       | 64 KiB                                    |
| Flush on response completion | Yes                                       |
| Scope                        | Exact verified ChatGPT streaming endpoint |
| Transform response contents  | No                                        |
| Store conversation data      | No                                        |

This is **not guaranteed to reduce React publications**. ChatGPT may parse multiple SSE events from each delivered buffer and process each event independently. It may also introduce timing assumptions that interact badly with buffering.

Test it first against your local replay harness.

Official API references: [filterResponseData](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/webRequest/filterResponseData?utm_source=chatgpt.com), [StreamFilter](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/webRequest/StreamFilter?utm_source=chatgpt.com), [write](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/webRequest/StreamFilter/write?utm_source=chatgpt.com), [onstop](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/webRequest/StreamFilter/onstop?utm_source=chatgpt.com), [disconnect](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/webRequest/StreamFilter/disconnect?utm_source=chatgpt.com).

### **10.2. Application-level publication buffering**

The Butter implementation provides a stronger starting point because it targets the application publication callback rather than transport delivery.

I would test these intervals:

| Publication interval | Maximum nominal rate  | Use                      |
| -------------------- | --------------------- | ------------------------ |
| 100 ms               | 10 Hz                 | Responsive streaming     |
| 200 ms               | 5 Hz                  | Balanced                 |
| 250 ms               | 4 Hz                  | Recommended initial test |
| 500 ms               | 2 Hz                  | Low-power text display   |
| 1,000 ms             | 1 Hz                  | Aggressive batching      |
| Completion only      | One final publication | Experimental             |

The ideal implementation retains all streamed data and formatting, batches publication, performs scroll correction no more than once per batch, and flushes the final state immediately upon completion.

This is the most promising opportunity for reducing actual application work rather than merely limiting display output.

## **11. Linux-level CPU control**

If an important secondary objective is preventing Firefox or Chromium from degrading the responsiveness of your entire machine, Linux cgroups provide another independent mechanism.

### **Hard CPU quota**

```
systemd-run --user --scope \
  -p CPUQuota=150% \
  firefox \
  --no-remote \
  --profile "$HOME/.local/share/firefox-chatgpt-low-power" \
  https://chatgpt.com/
```

CPUQuota percentages are relative to one logical CPU.

For your 12-logical-CPU environment:

| CPU quota | Equivalent CPU capacity | Share of total capacity |
| --------- | ----------------------- | ----------------------- |
| `50%`     | 0.5 logical CPU         | 4.17%                   |
| `100%`    | 1 logical CPU           | 8.33%                   |
| `150%`    | 1.5 logical CPUs        | 12.50%                  |
| `200%`    | 2 logical CPUs          | 16.67%                  |
| `300%`    | 3 logical CPUs          | 25.00%                  |

This limits the aggregate CPU execution time available to the browser's cgroup. It does not eliminate redundant work.

### **Lower scheduling weight**

A less restrictive alternative:

```
systemd-run --user --scope \
  -p CPUWeight=25 \
  firefox \
  --no-remote \
  --profile "$HOME/.local/share/firefox-chatgpt-low-power" \
  https://chatgpt.com/
```

The default weight is 100. A lower weight reduces the browser's relative CPU allocation when competing with sibling cgroups.

I would prefer CPUWeight over a hard quota initially. Your existing bottleneck is already a heavily occupied main thread; reducing available CPU time can increase the backlog and make the page less responsive.

Reference: [Official systemd resource-control documentation](https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html?utm_source=chatgpt.com).

## **12. Settings and approaches I would avoid**

A substantial number of browser performance guides recommend changes that are poorly suited to your particular workload.

| Setting or approach                        | Reason to avoid                                      |
| ------------------------------------------ | ---------------------------------------------------- |
| `--disable-gpu`                            | Can transfer graphics work to the CPU                |
| `--disable-gpu-vsync`                      | Can undermine synchronization and rendering limits   |
| `--disable-frame-rate-limit`               | Opposite of your objective                           |
| Firefox `layout.frame_rate=0`              | ASAP rendering                                       |
| `--disable-background-timer-throttling`    | Allows unnecessary background work                   |
| `--disable-renderer-backgrounding`         | Undermines resource prioritization                   |
| Disabling JavaScript                       | Breaks ChatGPT                                       |
| Disabling JIT compilation                  | Can make application JavaScript substantially slower |
| Globally replacing `requestAnimationFrame` | Can break unrelated scheduling                       |
| Globally replacing `setTimeout`            | Can disrupt application protocols and timeouts       |
| Disabling browser cache                    | Can introduce additional networking and processing   |
| Aggressive forced garbage collection       | Can introduce additional pauses                      |
| DevTools CPU slowdown                      | Simulates slower hardware rather than reducing work  |
| DevTools network bandwidth throttling      | Does not guarantee application update batching       |

Chromium's CDP CPU throttling API, for example, expresses a slowdown factor:

```
await cdp.send("Emulation.setCPUThrottlingRate", {
  rate: 4
});
```

This simulates a slower CPU. It should not be interpreted as a 75% reduction in actual computational work or energy consumption.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://github.com\&sz=32)

GitHub+2



## **13. Final recommended profiles**

I would maintain four independent profiles with distinct optimization objectives.

## **Profile A: Firefox Eco**

Start here

Native configuration, minimal application interference

| Parameter               | Value  |
| ----------------------- | ------ |
| Reduced motion          | On     |
| Refresh rate            | 30 FPS |
| Smooth scrolling        | Off    |
| Animated images         | Off    |
| Autoplay                | Block  |
| Speculative loading     | Off    |
| Hardware acceleration   | On     |
| CPU quota               | None   |
| Optimization extensions | None   |

Establishes a relatively clean comparison against your existing Firefox baseline.

## **Profile B: Firefox Ultra Eco**

Aggressive browser-level resource conservation

| Parameter          | Value               |
| ------------------ | ------------------- |
| Base configuration | Profile A           |
| Refresh rate       | 15 FPS              |
| CSS animations     | Disabled on ChatGPT |
| Backdrop filters   | Disabled on ChatGPT |
| CPU weight         | 25, optional        |
| Stream buffering   | Off initially       |

Tests whether deliberately lowering foreground rendering cadence affects the sampled React and layout paths.

## **Profile C: Helium Eco**

Chromium with a customizable Energy Saver limit

| Parameter             | Value          |
| --------------------- | -------------- |
| Reduced motion        | On             |
| Energy Saver          | Active         |
| Energy Saver FPS      | 15             |
| Memory Saver          | On             |
| Preloading            | Off            |
| Hardware acceleration | On             |
| Application patches   | None initially |

Provides an alternative rendering engine with a configurable native frame-rate limiter.

## **Profile D: ChatGPT Streaming Eco**

Targets the application rather than only the browser

| Parameter                      | Value              |
| ------------------------------ | ------------------ |
| Browser                        | Chromium or Helium |
| Reduced motion                 | On                 |
| Energy Saver FPS               | 30 initially       |
| Extension                      | Butter             |
| Streaming publication interval | 250 ms             |
| Offscreen optimization         | Test independently |
| CPU quota                      | None               |

Most directly targets repeated streaming-related application work.

Microsoft Edge Maximum Energy Saver is a fifth alternative if you prefer officially exposed graphical controls over internal preferences and experimental flags.

## **14. Verification procedure**

Browser configuration is not sufficient evidence that the settings are actually effective.

Run this JavaScript in the page console after opening ChatGPT:

```
console.log({
  reducedMotion: matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches
});

await new Promise(resolve => {
  let frames = 0;
  const started = performance.now();

  function frame(now) {
    frames++;

    if (now - started >= 5000) {
      console.log({
        callbacksPerSecond:
          frames * 1000 / (now - started)
      });

      resolve();
      return;
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
});
```

Run this in a visible, idle tab, outside the profiler capture. It measures animation callback cadence, not compositor presentation or physical display refresh rate.

Then close DevTools and use your established lightweight Firefox profiler configuration.

### **Recommended experiment matrix**

| Test    | Motion  | FPS  | Publication batching |
| ------- | ------- | ---- | -------------------- |
| Control | Reduced | Auto | Off                  |
| F30     | Reduced | 30   | Off                  |
| F15     | Reduced | 15   | Off                  |
| H30     | Reduced | 30   | Off                  |
| H15     | Reduced | 15   | Off                  |
| B100    | Reduced | 30   | 100 ms               |
| B250    | Reduced | 30   | 250 ms               |
| B500    | Reduced | 30   | 500 ms               |

F denotes Firefox, H denotes Helium, and B denotes the Chromium-based application batching experiment.

Preserve your established metrics, particularly main-thread CPU P50/P75, CPU-seconds per streamed KiB, React inclusive CPU, synchronous layout CPU, long-task wall time and the separate post-response indexing spike.

Also measure energy directly if that is a primary objective. CPU utilization alone is not equivalent to power consumption.

## **15. Final assessment**

The research identifies three especially promising mechanisms for your particular case:

**Native Firefox refresh-rate limiting:**

```
user_pref("ui.prefersReducedMotion", 1);
user_pref("layout.frame_rate", 30);
user_pref("general.smoothScroll", false);
```

**Native Helium Energy Saver frame limiting:**

```
--force-prefers-reduced-motion
--energy-saver-fps-limit=15
```

**ChatGPT-specific streaming publication throttling:**

```
Publication interval: 250 ms
Nominal publication frequency: 4 Hz
```

The last mechanism deserves particular attention because your profiler report shows that React and synchronous layout remain expensive even after animation suppression. Butter already implements a version of the proposed optimization, publishes benchmark results, and exposes its source code for inspection.

### **Research limitations**

I found extensive corroborating documentation, browser source code, bug reports, community configurations and independent ChatGPT optimization projects. I have not found ten independent validating sources for every individual preference or experimental claim. For obscure settings, such as Helium's frame-rate override, the actual implementation is more authoritative than ten derivative articles.

The proposed profiles have not been executed against your browser binaries. The 15 FPS targets, 250 ms batching interval and Linux CPU weights are selected experimental parameters, not measured optimal values.

**My recommended sequence is Firefox Eco at 30 FPS, Firefox at 15 FPS, then Helium with Energy Saver active, followed by an isolated Butter experiment.** This sequence separates browser-level rendering savings from actual reductions in ChatGPT's application workload.