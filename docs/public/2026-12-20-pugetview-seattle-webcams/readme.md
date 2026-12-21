# PugetView — Seattle & Washington Live Webcams

A zero-dependency static web app for viewing live webcams across Seattle, Puget Sound, Washington highways, ferries, mountain passes, and National Parks — built with vanilla HTML, modern CSS, ES modules, and native Web Components (`<cam-card>`, `<geo-map>`, `<cam-lightbox>`).

Inspired by [`snibk_seattle-traffic-cams`](https://github.com/the-sink/seattle-traffic-cams).

## Features

- **Geographically aligned layout**: Organized strictly **North → South** into 5 Pacific Northwest bands (North Sound & North Cascades → North Seattle → Central Seattle / Waterfront / Eastside → West Seattle / SoDo / South Seattle → South Sound / Tacoma / Mt. Rainier), and sorted **West → East** within each band.
- **Interactive zero-dependency Puget Map (`<geo-map>`)**: Pure SVG projection of Puget Sound, Lake Washington, Lake Union, I-5, SR-520, I-90, and Washington State with clickable camera markers and live sidebar preview.
- **Pinned Watch Wall & URL Persistence**: Pin any camera (from the grid or map) into a live top Watch Wall. Active view, filters, column density, and pinned camera IDs are saved directly in the URL query/hash so views can be bookmarked or shared.
- **Live HLS `.m3u8` support & M3U export**: SDOT cameras include live Wowza/Streamlock HLS URLs (`61e0c5d388c2e.streamlock.net`), one-click copy, native HLS playback in Safari, and `.m3u8` playlist download.
- **Keyboard shortcuts**: `/` to focus search, `R` to refresh all visible cameras, `Esc` to close lightbox, `←` / `→` to step through cameras.

## Running locally

No build step or `node_modules` required. Serve the repository root with any static HTTP server:

```bash
bun scripts/serve.js
# or
python3 -m http.server 4173
```

Then open `http://127.0.0.1:4173`.

## Refreshing the camera catalog

To re-query WSDOT's public ArcGIS FeatureServer and re-verify all live camera URLs:

```bash
bun scripts/build-catalog.js
```

## Data Sources & Third-Party Notices

- **SDOT** (Seattle Department of Transportation) — 200+ Seattle street cameras & live HLS feeds (`61e0c5d388c2e.streamlock.net`)
- **WSDOT** (Washington State Department of Transportation) — Statewide highway, bridge, mountain pass, and aviation weather cameras via public ArcGIS REST service
- **WSF** (Washington State Ferries) — Ferry terminal cameras (Friday Harbor, Anacortes, Port Townsend, Mukilteo, Edmonds, Bremerton, Bainbridge, Fauntleroy)
- **UW** (University of Washington) — Campus Cambots (Red Square & Rainier Vista)
- **USGS** (U.S. Geological Survey) — Mount St. Helens Johnston Ridge Observatory webcam
- **NPS** (National Park Service) — Mount Rainier & North Cascades webcams
- **Vendored library**: `hls.js` `1.5.18` (Apache-2.0) vendored locally in `vendor/hls/hls.min.js` with full license and provenance in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
- Inspired by `the-sink/seattle-traffic-cams` and `wttdotm/traffic_cam_photobooth`.
