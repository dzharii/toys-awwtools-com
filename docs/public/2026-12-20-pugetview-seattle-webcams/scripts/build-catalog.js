#!/usr/bin/env bun
/**
 * Builds and verifies data/cameras.json from:
 *  - WSDOT ArcGIS public TravelInfoCamerasWeather FeatureServer (statewide WA)
 *  - SDOT Seattle traffic cameras (wttdotm/traffic_cam_photobooth seattleSources.json
 *    with local fallback to snibk_seattle-traffic-cams/data/sdot.json)
 *  - Curated WSF Ferry, UW Campus, USGS Volcano, WSDOT Aviation & NPS webcams
 *
 * Zero npm dependencies; runs directly with Bun.
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(__dirname, "../data/cameras.json");
const SDOT_LOCAL = "/home/dzhariy/github-repos/snibk_seattle-traffic-cams/data/sdot.json";
const SEATTLE_SOURCES_URL =
  "https://raw.githubusercontent.com/wttdotm/traffic_cam_photobooth/refs/heads/main/seattleSources.json";

const ARCGIS_BASE =
  "https://data.wsdot.wa.gov/arcgis/rest/services/TravelInformation/TravelInfoCamerasWeather/FeatureServer/0/query";

// Geographic bands ordered strictly North -> South
export const BANDS = [
  {
    id: "far-north",
    label: "North Sound, San Juans & North Cascades",
    subtitle: "Bellingham · San Juans · Anacortes · Port Townsend · Everett · Stevens Pass",
    minLat: 47.74,
    maxLat: 49.1,
  },
  {
    id: "north-seattle",
    label: "North Seattle, Shoreline & Spokane Corridor",
    subtitle: "Ballard · Greenwood · Northgate · Green Lake · Fremont · U-District / UW · Spokane",
    minLat: 47.648,
    maxLat: 47.74,
  },
  {
    id: "central",
    label: "Central Seattle, Waterfront, Eastside & Passes",
    subtitle: "Bainbridge · Waterfront · Downtown · SR-520 · Bellevue · I-90 · Snoqualmie · Blewett",
    minLat: 47.585,
    maxLat: 47.648,
  },
  {
    id: "south-seattle",
    label: "West Seattle, SoDo & South Seattle",
    subtitle: "Fauntleroy Ferry · West Seattle Bridge · Duwamish · Boeing Field · Rainier Valley",
    minLat: 47.49,
    maxLat: 47.585,
  },
  {
    id: "south-sound",
    label: "South Sound, Volcanoes & Southern WA",
    subtitle: "SeaTac · Tacoma · Olympia · Mt. Rainier · White Pass · Mt. St. Helens · Vancouver WA",
    minLat: 45.5,
    maxLat: 47.49,
  },
];

function classifyBand(lat) {
  for (const b of BANDS) {
    if (lat >= b.minLat && lat < b.maxLat) return b.id;
  }
  return lat >= 47.74 ? "far-north" : "south-sound";
}

function classifyEastWest(lon) {
  if (lon < -122.355) return "west";
  if (lon > -122.295) return "east";
  return "center";
}

// Curated scenic, ferry, campus, volcano, aviation & mountain pass cameras
const CURATED_SPECIAL = [
  // Far North
  {
    id: "nps-north-cascades",
    title: "North Cascades National Park",
    area: "North Cascades",
    source: "NPS",
    category: "scenic",
    lat: 48.6708,
    lon: -121.2469,
    imageUrl: "https://home.nps.gov/featurecontent/ard/webcams/images/noca.jpg",
    featured: true,
  },
  {
    id: "wsf-friday-harbor",
    title: "Friday Harbor Ferry Terminal (San Juan Island)",
    area: "San Juan Islands",
    source: "WSF",
    category: "ferry",
    lat: 48.5355,
    lon: -123.014,
    imageUrl: "https://images.wsdot.wa.gov/wsf/fridayharbor/friholding.jpg",
    featured: true,
  },
  {
    id: "wsf-anacortes",
    title: "Anacortes Ferry Terminal (San Juans Gateway)",
    area: "Anacortes",
    source: "WSF",
    category: "ferry",
    lat: 48.5074,
    lon: -122.6778,
    imageUrl: "https://images.wsdot.wa.gov/wsf/anacortes/terminal/anaterm.jpg",
    featured: true,
  },
  {
    id: "wsf-port-townsend",
    title: "Port Townsend Ferry Terminal (Olympic Peninsula)",
    area: "Port Townsend",
    source: "WSF",
    category: "ferry",
    lat: 48.1128,
    lon: -122.7595,
    imageUrl: "https://images.wsdot.wa.gov/wsf/PortTownsend/Street/ptStreet.jpg",
    featured: true,
  },
  {
    id: "wsf-mukilteo",
    title: "Mukilteo Ferry Terminal",
    area: "Mukilteo",
    source: "WSF",
    category: "ferry",
    lat: 47.9495,
    lon: -122.3046,
    imageUrl: "https://images.wsdot.wa.gov/wsf/Mukilteo/Terminal/mukterm.jpg",
    featured: true,
  },
  {
    id: "wsf-edmonds",
    title: "Edmonds Ferry Terminal",
    area: "Edmonds",
    source: "WSF",
    category: "ferry",
    lat: 47.8132,
    lon: -122.3852,
    imageUrl: "https://images.wsdot.wa.gov/wsf/edmonds/holding.jpg",
    featured: true,
  },
  {
    id: "wsdot-stevens-pass",
    title: "US-2 Stevens Pass Summit",
    area: "Stevens Pass",
    source: "WSDOT",
    category: "pass",
    lat: 47.7448,
    lon: -121.089,
    imageUrl: "https://images.wsdot.wa.gov/nc/002vc06458.jpg",
    featured: true,
  },

  // North Seattle — UW Campus
  {
    id: "uw-red-square",
    title: "UW Campus — Red Square",
    area: "U-District / UW",
    source: "UW",
    category: "scenic",
    lat: 47.6559,
    lon: -122.3095,
    imageUrl: "https://www.washington.edu/cambots/camera1_l.jpg",
    featured: true,
  },
  {
    id: "uw-rainier-vista",
    title: "UW Campus — Rainier Vista & Drumheller Fountain",
    area: "U-District / UW",
    source: "UW",
    category: "scenic",
    lat: 47.6538,
    lon: -122.3078,
    imageUrl: "https://www.washington.edu/cambots/camera4_l.jpg",
    featured: true,
  },

  // Central — Ferries & Passes & Aviation
  {
    id: "wsf-bremerton",
    title: "Bremerton Ferry Terminal (Kitsap)",
    area: "Bremerton",
    source: "WSF",
    category: "ferry",
    lat: 47.5618,
    lon: -122.625,
    imageUrl: "https://images.wsdot.wa.gov/wsf/bremerton/holding.jpg",
    featured: true,
    bandOverride: "central",
  },
  {
    id: "wsf-bainbridge",
    title: "Bainbridge Island Ferry Terminal",
    area: "Bainbridge Island",
    source: "WSF",
    category: "ferry",
    lat: 47.6227,
    lon: -122.5105,
    imageUrl: "https://images.wsdot.wa.gov/wsf/Bainbridge/Bainbridge.jpg",
    featured: true,
  },
  {
    id: "wsdot-snoqualmie-summit",
    title: "I-90 Snoqualmie Pass Summit",
    area: "Snoqualmie Pass",
    source: "WSDOT",
    category: "pass",
    lat: 47.4243,
    lon: -121.4139,
    imageUrl: "https://images.wsdot.wa.gov/sc/090VC05200.jpg",
    featured: true,
    bandOverride: "central",
  },
  {
    id: "wsdot-air-hyak-east",
    title: "Snoqualmie / Hyak Airfield East (WSDOT Aviation)",
    area: "Snoqualmie Pass",
    source: "WSDOT",
    category: "pass",
    lat: 47.3928,
    lon: -121.3915,
    imageUrl: "https://images.wsdot.wa.gov/airports/hyakeast.jpg",
    featured: true,
    bandOverride: "central",
  },
  {
    id: "wsdot-air-hyak-west",
    title: "Snoqualmie / Hyak Airfield West (WSDOT Aviation)",
    area: "Snoqualmie Pass",
    source: "WSDOT",
    category: "pass",
    lat: 47.3928,
    lon: -121.3925,
    imageUrl: "https://images.wsdot.wa.gov/airports/hyakwest.jpg",
    featured: false,
    bandOverride: "central",
  },

  // South Seattle — West Seattle Ferry
  {
    id: "wsf-fauntleroy",
    title: "Fauntleroy Ferry Terminal (West Seattle)",
    area: "West Seattle",
    source: "WSF",
    category: "ferry",
    lat: 47.5231,
    lon: -122.3932,
    imageUrl: "https://images.wsdot.wa.gov/wsf/fauntleroy/terminal/fauntleroy.jpg",
    featured: true,
  },

  // South Sound — Volcanoes & Parks
  {
    id: "nps-rainier-mountain",
    title: "Mount Rainier — Paradise Mountain View",
    area: "Mt. Rainier NP",
    source: "NPS",
    category: "scenic",
    lat: 46.7865,
    lon: -121.7353,
    imageUrl: "https://www.nps.gov/webcams-mora/mountain.jpg",
    featured: true,
  },
  {
    id: "nps-rainier-tatoosh",
    title: "Mount Rainier — Tatoosh Range",
    area: "Mt. Rainier NP",
    source: "NPS",
    category: "scenic",
    lat: 46.7855,
    lon: -121.736,
    imageUrl: "https://www.nps.gov/webcams-mora/tatoosh.jpg",
    featured: true,
  },
  {
    id: "nps-rainier-longmire",
    title: "Mount Rainier — Longmire",
    area: "Mt. Rainier NP",
    source: "NPS",
    category: "scenic",
    lat: 46.7501,
    lon: -121.8126,
    imageUrl: "https://www.nps.gov/webcams-mora/longmire.jpg",
    featured: false,
  },
  {
    id: "nps-rainier-east",
    title: "Mount Rainier — Paradise East",
    area: "Mt. Rainier NP",
    source: "NPS",
    category: "scenic",
    lat: 46.786,
    lon: -121.734,
    imageUrl: "https://www.nps.gov/webcams-mora/east.jpg",
    featured: false,
  },
  {
    id: "nps-rainier-west",
    title: "Mount Rainier — Paradise West",
    area: "Mt. Rainier NP",
    source: "NPS",
    category: "scenic",
    lat: 46.786,
    lon: -121.737,
    imageUrl: "https://www.nps.gov/webcams-mora/west.jpg",
    featured: false,
  },
  {
    id: "usgs-msh-jro",
    title: "Mount St. Helens — Johnston Ridge Observatory",
    area: "Mt. St. Helens",
    source: "USGS",
    category: "scenic",
    lat: 46.2752,
    lon: -122.2169,
    imageUrl: "https://volcanoes.usgs.gov/vsc/captures/st_helens/jro-webcam.jpg",
    featured: true,
  },

  // Curated YouTube Live Streams (click-to-play embeds, static thumbnail until played)
  {
    id: "yt-friday-harbor",
    title: "Port of Friday Harbor — Live Stream",
    area: "San Juan Islands",
    source: "YT",
    category: "youtube",
    lat: 48.5364,
    lon: -123.0125,
    youtubeId: "pr2p_uvmXh8",
    imageUrl: "https://i.ytimg.com/vi/pr2p_uvmXh8/hqdefault.jpg",
    featured: true,
  },
  {
    id: "yt-uw-red-square",
    title: "UW Red Square — Live Video Cam",
    area: "U-District / UW",
    source: "YT",
    category: "youtube",
    lat: 47.6561,
    lon: -122.3092,
    youtubeId: "xbx61YpBlgc",
    imageUrl: "https://i.ytimg.com/vi/xbx61YpBlgc/hqdefault.jpg",
    featured: true,
  },
  {
    id: "yt-uw-continuum",
    title: "UW Continuum College — Live Video Cam",
    area: "U-District / UW",
    source: "YT",
    category: "youtube",
    lat: 47.6612,
    lon: -122.3135,
    youtubeId: "9-hGCRgqMMs",
    imageUrl: "https://i.ytimg.com/vi/9-hGCRgqMMs/hqdefault.jpg",
    featured: true,
  },
  {
    id: "yt-seattle-aquarium",
    title: "Seattle Aquarium — Sea Otter & Fur Seal Live Cam",
    area: "Waterfront",
    source: "YT",
    category: "youtube",
    lat: 47.6077,
    lon: -122.3429,
    youtubeId: "NqOmHpwMUxs",
    imageUrl: "https://i.ytimg.com/vi/NqOmHpwMUxs/hqdefault.jpg",
    featured: true,
  },
  {
    id: "yt-leavenworth-downtown",
    title: "Leavenworth Downtown — Live Bavarian Village Cam",
    area: "Leavenworth / Cascades",
    source: "YT",
    category: "youtube",
    lat: 47.5962,
    lon: -120.6615,
    youtubeId: "XjhxRZEm638",
    imageUrl: "https://i.ytimg.com/vi/XjhxRZEm638/hqdefault.jpg",
    featured: true,
  },
  {
    id: "yt-leavenworth-kriskringl",
    title: "Leavenworth Front St (Kris Kringl) — Live Cam",
    area: "Leavenworth / Cascades",
    source: "YT",
    category: "youtube",
    lat: 47.5955,
    lon: -120.663,
    youtubeId: "TmtVbezZaqg",
    imageUrl: "https://i.ytimg.com/vi/TmtVbezZaqg/hqdefault.jpg",
    featured: false,
  },
  {
    id: "yt-wenatchee",
    title: "Wenatchee & Columbia River — Live Cam",
    area: "Wenatchee / Chelan",
    source: "YT",
    category: "youtube",
    lat: 47.4342,
    lon: -120.321,
    youtubeId: "mbJoGzY3KR8",
    imageUrl: "https://i.ytimg.com/vi/mbJoGzY3KR8/hqdefault.jpg",
    featured: true,
    bandOverride: "central",
  },
  {
    id: "yt-seatac-planes",
    title: "Sea-Tac Airport (SEA) 4K Plane Spotting & Rainier Live",
    area: "SeaTac",
    source: "YT",
    category: "youtube",
    lat: 47.4489,
    lon: -122.3094,
    youtubeId: "mi5xHAtwVWU",
    imageUrl: "https://i.ytimg.com/vi/mi5xHAtwVWU/hqdefault.jpg",
    featured: true,
  },
  {
    id: "yt-poverty-bay",
    title: "Poverty Bay — Puget Sound Live Cam",
    area: "Federal Way / Puget Sound",
    source: "YT",
    category: "youtube",
    lat: 47.3455,
    lon: -122.3235,
    youtubeId: "BWCcr37OFOM",
    imageUrl: "https://i.ytimg.com/vi/BWCcr37OFOM/hqdefault.jpg",
    featured: true,
  },
  {
    id: "yt-winlock-railcam",
    title: "Winlock, WA — Live BNSF/Amtrak Railcam",
    area: "Lewis County / Southern WA",
    source: "YT",
    category: "youtube",
    lat: 46.4926,
    lon: -122.9368,
    youtubeId: "aPovioXWvTs",
    imageUrl: "https://i.ytimg.com/vi/aPovioXWvTs/hqdefault.jpg",
    featured: false,
  },
];

// Curated iconic SDOT Seattle street camera IDs (always featured: true)
const ICONIC_SDOT_IDS = new Set([
  "CMR-0247", "CMR-0075", "CMR-0228", "CMR-0322", "CMR-0011",
  "CMR-0115", "CMR-0114", "CMR-0359", "CMR-0139", "CMR-0119",
  "CMR-0297", "CMR-0135", "CMR-0017", "CMR-0261", "CMR-0016",
  "CMR-0302", "CMR-0257", "CMR-0055", "CMR-0153", "CMR-0065",
  "CMR-0184", "CMR-0110", "CMR-0088", "CMR-0129", "CMR-0025",
  "CMR-0251", "CMR-0093", "CMR-0144", "CMR-0142", "CMR-0022",
  "CMR-0159", "CMR-0061", "CMR-0126", "CMR-0138",
]);

function guessSeattleArea(desc, lat, lon) {
  const d = desc.toLowerCase();
  if (d.includes("market") || d.includes("leary") || d.includes("ballard")) return "Ballard";
  if (d.includes("fremont")) return "Fremont";
  if (d.includes("greenwood")) return "Greenwood";
  if (d.includes("northgate") || d.includes("145") || d.includes("130")) return "Northgate / Shoreline";
  if (d.includes("greenlake") || d.includes("green lake")) return "Green Lake";
  if (d.includes("wallingford")) return "Wallingford";
  if (d.includes("lake city")) return "Lake City";
  if (d.includes("roosevelt") || d.includes("campus") || d.includes("pacific")) return "U-District / Roosevelt";
  if (d.includes("queen anne") || (d.includes("denny") && lon < -122.35)) return "Queen Anne";
  if (d.includes("alaskan")) return "Waterfront";
  if (d.includes("montlake")) return "Montlake / UW";
  if (d.includes("broadway") || d.includes("capitol")) return "Capitol Hill";
  if (d.includes("mercer") || d.includes("westlake") || d.includes("fairview") || d.includes("dexter")) return "South Lake Union";
  if (d.includes("california") || d.includes("w seattle") || d.includes("delridge") || d.includes("fauntleroy") || d.includes("admiral") || d.includes("roxbury")) return "West Seattle";
  if (d.includes("royal brougham") || d.includes("spokane") || d.includes("lander") || d.includes("holgate")) return "SoDo / Stadiums";
  if (d.includes("airport") || d.includes("michigan")) return "Georgetown";
  if (d.includes("mlk") || d.includes("rainier")) return "Rainier Valley";
  if (d.includes("madison") && lon > -122.31) return "Central District";
  if (d.includes("jackson") || d.includes("dearborn") || d.includes("yesler")) return "Pioneer Sq / ID";
  return "Downtown Seattle";
}

async function queryWsdotArcGIS(where, maxCount = 20) {
  const params = new URLSearchParams({
    where,
    outFields: "OBJECTID,CameraTitle,ImageURL,CompassDirection",
    returnGeometry: "true",
    outSR: "4326",
    resultRecordCount: String(maxCount),
    f: "json",
  });
  const res = await fetch(`${ARCGIS_BASE}?${params}`);
  if (!res.ok) throw new Error(`ArcGIS HTTP ${res.status}`);
  const data = await res.json();
  return data.features || [];
}

async function fetchWsdotRegions() {
  const queries = [
    // Far North: Bellingham & Skagit
    { area: "Bellingham / Whatcom", category: "highway", where: "CameraTitle LIKE 'I-5 at MP 25%' OR CameraTitle LIKE 'I-5 at MP 22%'", limit: 6, featured: true },
    // Olympic Peninsula (US-101)
    { area: "Olympic Peninsula (US-101)", category: "highway", where: "CameraTitle LIKE 'US 101%'", limit: 6, featured: true },
    // Everett & Snohomish
    { area: "Everett / Snohomish", category: "highway", where: "CameraTitle LIKE 'I-5 at MP 19%' OR CameraTitle LIKE 'I-5 at MP 18%'", limit: 6, featured: true },
    // North Seattle I-5
    { area: "North Seattle I-5", category: "highway", where: "CameraTitle LIKE 'I-5 at NE 145%' OR CameraTitle LIKE 'I-5 at Northgate%' OR CameraTitle LIKE 'I-5 at NE 85%' OR CameraTitle LIKE 'I-5 at NE 45%' OR CameraTitle LIKE 'I-5 at Ship Canal%'", limit: 8, featured: true },
    // Central Seattle I-5, SR-99, SR-520, I-90
    { area: "Seattle Bridges & Freeways", category: "highway", where: "CameraTitle LIKE 'SR 520%' OR CameraTitle LIKE 'I-90 at MP 5%' OR CameraTitle LIKE 'I-90 at MP 6%' OR CameraTitle LIKE 'I-5 at Mercer%' OR CameraTitle LIKE 'I-5 at Seneca%' OR CameraTitle LIKE 'I-5 at Yesler%'", limit: 12, featured: true },
    // Eastside: Bellevue / Kirkland / I-405
    { area: "Bellevue / Eastside", category: "highway", where: "CameraTitle LIKE 'I-405 at NE 8%' OR CameraTitle LIKE 'I-405 at SR 520%' OR CameraTitle LIKE 'I-405 at NE 85%' OR CameraTitle LIKE 'I-90 at Bellevue%' OR CameraTitle LIKE 'I-90 at Issaquah%'", limit: 8, featured: true },
    // Mountain Passes: Blewett Pass (US-97) & White Pass (US-12)
    { area: "Blewett Pass (US-97)", category: "pass", where: "CameraTitle LIKE '%Blewett%'", limit: 4, featured: true },
    { area: "White Pass (US-12)", category: "pass", where: "CameraTitle LIKE '%White Pass%'", limit: 4, featured: true },
    // Eastern WA: Spokane (I-90) & Yakima / Ellensburg
    { area: "Spokane (I-90)", category: "highway", where: "CameraTitle LIKE 'I-90 at MP 28%' OR CameraTitle LIKE 'I-90 at MP 27%'", limit: 5, featured: true },
    { area: "Central WA (Ellensburg / Yakima)", category: "highway", where: "CameraTitle LIKE 'I-90 at MP 10%' OR CameraTitle LIKE 'I-82 at MP 3%'", limit: 4, featured: true },
    // South Seattle / SeaTac
    { area: "South Seattle / SeaTac", category: "highway", where: "CameraTitle LIKE 'I-5 at S Spokane%' OR CameraTitle LIKE 'I-5 at S Boeing%' OR CameraTitle LIKE 'I-5 at S 188%' OR CameraTitle LIKE 'SR 518%'", limit: 8, featured: true },
    // Tacoma / Narrows / Olympia
    { area: "Tacoma & Olympia", category: "highway", where: "CameraTitle LIKE 'SR 16 at Tacoma Narrows%' OR CameraTitle LIKE 'I-5 at MP 133%' OR CameraTitle LIKE 'I-5 at MP 132%' OR CameraTitle LIKE 'I-5 at MP 105%' OR CameraTitle LIKE 'I-5 at MP 104%'", limit: 8, featured: true },
    // Southwest WA: Vancouver / Columbia River
    { area: "Vancouver WA / Columbia River", category: "highway", where: "CameraTitle LIKE 'I-5 at MP 1%' OR CameraTitle LIKE 'I-5 at MP 3%'", limit: 4, featured: true },
  ];

  const results = [];
  for (const q of queries) {
    try {
      const feats = await queryWsdotArcGIS(q.where, q.limit);
      for (const f of feats) {
        const a = f.attributes;
        const g = f.geometry;
        if (!a?.ImageURL || !g?.y || !g?.x) continue;
        results.push({
          id: `wsdot-${a.OBJECTID}`,
          title: a.CameraTitle.trim(),
          area: q.area,
          source: "WSDOT",
          category: q.category,
          lat: Number(g.y.toFixed(5)),
          lon: Number(g.x.toFixed(5)),
          direction: a.CompassDirection || "",
          imageUrl: a.ImageURL.trim().replace(/^http:/, "https:"),
          featured: q.featured,
        });
      }
    } catch (err) {
      console.warn(`WSDOT query failed for ${q.area}:`, err.message);
    }
  }
  return results;
}

async function fetchSdotCameras() {
  const out = [];
  try {
    const res = await fetch(SEATTLE_SOURCES_URL, { headers: { "User-Agent": "PugetView/1.0" } });
    if (res.ok) {
      const clusters = await res.json();
      for (const group of clusters) {
        const [lat, lon] = group.coord || [];
        if (typeof lat !== "number" || typeof lon !== "number") continue;
        for (const c of group.cams || []) {
          if (!c.stream) continue;
          const m = c.stream.match(/\/live\/([^/]+)\.stream\/playlist\.m3u8/i);
          if (!m) continue;
          const stem = m[1];
          out.push({
            id: `sdot-${c.id.toLowerCase()}`,
            title: c.name.trim(),
            area: guessSeattleArea(c.name, lat, lon),
            source: "SDOT",
            category: "street",
            lat: Number(lat.toFixed(5)),
            lon: Number(lon.toFixed(5)),
            imageUrl: `https://www.seattle.gov/trafficcams/images/${stem}.jpg`,
            streamUrl: c.stream.trim(),
            featured: ICONIC_SDOT_IDS.has(c.id),
          });
        }
      }
      if (out.length > 0) return out;
    }
  } catch (err) {
    console.warn("Could not fetch remote seattleSources.json, falling back to local sdot.json:", err.message);
  }

  if (!existsSync(SDOT_LOCAL)) return out;
  const raw = JSON.parse(readFileSync(SDOT_LOCAL, "utf8"));
  for (const group of raw.Features || []) {
    const [lat, lon] = group.PointCoordinate || [];
    for (const c of group.Cameras || []) {
      if (c.Type !== "sdot") continue;
      const img = c.ImageUrl.trim();
      const streamName = img.replace(/\.jpg$/i, ".stream");
      out.push({
        id: `sdot-${c.Id.toLowerCase()}`,
        title: c.Description.trim(),
        area: guessSeattleArea(c.Description, lat, lon),
        source: "SDOT",
        category: "street",
        lat: Number(lat.toFixed(5)),
        lon: Number(lon.toFixed(5)),
        imageUrl: `https://www.seattle.gov/trafficcams/images/${img}`,
        streamUrl: `https://61e0c5d388c2e.streamlock.net:443/live/${streamName}/playlist.m3u8`,
        featured: ICONIC_SDOT_IDS.has(c.Id),
      });
    }
  }
  return out;
}

const PLACEHOLDER_HASHES = new Set([
  // SDOT "This traffic camera is currently under maintenance"
  "47872d779fc8b9650c59caf34e2531272fe21debe4ce226c5f0cce90936a63e5",
  // WSDOT / WSF "This image is currently unavailable"
  "55d2476f4f66e98a91c5194540ec2099e82e6d2cbc56074dd4a7f8eb07526909",
  // WSF "This Image is Temporarily Unavailable"
  "c34afbb982760a1718a002d4941afe05778fbc0c7bffb2cafcb376f9de774b6a",
]);

const FALLBACK_REFRESH_SECONDS = {
  WSDOT: 60,
  WSF: 60,
  UW: 120,
  USGS: 300,
  NPS: 180,
  SDOT: 180,
  YT: 300,
};

function parseMaxAgeSeconds(cacheControl) {
  if (!cacheControl) return null;
  const m = cacheControl.match(/max-age\s*=\s*(\d+)/i);
  if (!m) return null;
  const sec = Number(m[1]);
  if (!Number.isFinite(sec) || sec <= 0) return null;
  return Math.max(30, Math.min(600, sec));
}

async function verifyCamera(cam) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(cam.imageUrl, {
      method: "GET",
      signal: controller.signal,
      headers: { "User-Agent": "PugetView-Cam-Catalog/1.0" },
    });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("image")) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 2500) return null;
    const hasher = new Bun.CryptoHasher("sha256");
    hasher.update(new Uint8Array(buf));
    if (PLACEHOLDER_HASHES.has(hasher.digest("hex"))) return null;

    const cc = res.headers.get("cache-control") || "";
    const parsedMaxAge = parseMaxAgeSeconds(cc);
    const refreshSeconds = parsedMaxAge ?? FALLBACK_REFRESH_SECONDS[cam.source] ?? 120;
    return {
      ...cam,
      refreshSeconds,
      cacheSource: parsedMaxAge ? "http-cache-control" : "source-fallback",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function runPool(items, concurrency, fn) {
  const out = [];
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const i = idx++;
      const res = await fn(items[i]);
      if (res) out.push(res);
    }
  });
  await Promise.all(workers);
  return out;
}

async function main() {
  console.log("Fetching statewide WSDOT cameras from ArcGIS...");
  const wsdot = await fetchWsdotRegions();
  console.log(`  Got ${wsdot.length} WSDOT candidates`);

  console.log("Fetching SDOT Seattle camera catalog...");
  const sdot = await fetchSdotCameras();
  console.log(`  Got ${sdot.length} SDOT candidates`);
  console.log(`  Got ${CURATED_SPECIAL.length} Curated ferry/campus/volcano/park candidates`);

  // Deduplicate by imageUrl (preserving curated priority)
  const seen = new Set();
  const allCandidates = [...CURATED_SPECIAL, ...wsdot, ...sdot].filter((c) => {
    const key = c.imageUrl.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  console.log(`Verifying ${allCandidates.length} unique cameras live (concurrency 24)...`);
  const verified = await runPool(allCandidates, 24, verifyCamera);
  console.log(`Verified ${verified.length} live cameras!`);

  const enriched = verified.map((c) => {
    const band = c.bandOverride || classifyBand(c.lat);
    const zone = classifyEastWest(c.lon);
    const { bandOverride, ...clean } = c;
    return { ...clean, band, zone };
  });

  // Sort strictly: Band order (North -> South), then West -> East (lon ascending), then North -> South (lat descending)
  const bandOrder = new Map(BANDS.map((b, i) => [b.id, i]));
  enriched.sort((a, b) => {
    const ba = bandOrder.get(a.band) ?? 99;
    const bb = bandOrder.get(b.band) ?? 99;
    if (ba !== bb) return ba - bb;
    const lonDiff = a.lon - b.lon;
    if (Math.abs(lonDiff) > 0.008) return lonDiff;
    return b.lat - a.lat;
  });

  const featuredCount = enriched.filter((c) => c.featured).length;
  const payload = {
    generatedAt: new Date().toISOString(),
    count: enriched.length,
    featuredCount,
    bands: BANDS,
    cameras: enriched,
  };

  writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(`Wrote ${enriched.length} cameras (${featuredCount} featured) to ${OUT_PATH}`);

  for (const b of BANDS) {
    const n = enriched.filter((c) => c.band === b.id).length;
    console.log(`  ${b.id.padEnd(15)} ${n} cams — ${b.label}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
