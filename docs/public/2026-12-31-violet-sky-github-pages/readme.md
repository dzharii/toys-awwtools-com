# Violet Sky

A static WebGL 2 ambient riverfront clock scene set at night, where silhouettes on the near bank watch falling stars reflect across the water and fireworks appear during the first minute after local midnight.

## Highlights

- **24-hour sky clock**: Displays the viewer's local weekday, date, HH:MM time, and year in the open sky without extra chrome.
- **Layered WebGL 2 water and sky**: Combines a panoramic sky and shoreline texture (`shore.webp`), figure and typography atlas (`atlas.webp`), animated water ripples, falling star trails, and camera drift.
- **Midnight fireworks**: Triggers staggered fireworks bursts and water reflections strictly between `00:00:00` and `00:01:00` local time.
- **Looping score and accessibility**: Schedules gapless Web Audio playback (`tide.mp3`) with a mute toggle, supports reduced-motion mode with a full-motion override, and runs directly from static files with no build step.
- **Design notes**: See `Violet-Sky.md` for the full Release 1 specification and verification notes.
