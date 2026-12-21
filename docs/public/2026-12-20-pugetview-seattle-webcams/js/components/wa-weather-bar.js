/**
 * <wa-weather-bar> Web Component
 * Displays live Washington State weather observations along the North -> South
 * and West -> East corridors using official NOAA / National Weather Service
 * (api.weather.gov, CORS-enabled, zero API key) with automatic fallback to wttr.in.
 */

const STATIONS = [
  { id: "KBLI", label: "Bellingham (N)", wttr: "Bellingham,WA" },
  { id: "KSEA", label: "Seattle", wttr: "Seattle,WA" },
  { id: "KOLM", label: "Olympia (S)", wttr: "Olympia,WA" },
  { id: "KGEG", label: "Spokane (E)", wttr: "Spokane,WA" },
];

function cToF(c) {
  return Math.round((c * 9) / 5 + 32);
}

function kmhToMph(kmh) {
  return Math.round(kmh * 0.621371);
}

function weatherIcon(desc = "") {
  const d = desc.toLowerCase();
  if (d.includes("snow") || d.includes("flurr") || d.includes("blizz")) return "❄️";
  if (d.includes("thunder") || d.includes("storm")) return "⛈️";
  if (d.includes("rain") || d.includes("drizzle") || d.includes("shower")) return "🌧️";
  if (d.includes("fog") || d.includes("mist") || d.includes("haze")) return "🌫️";
  if (d.includes("clear") || d.includes("sunny")) return "☀️";
  if (d.includes("partly") || d.includes("mostly")) return "⛅";
  if (d.includes("cloud") || d.includes("overcast")) return "☁️";
  return "🌤️";
}

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: block;
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 14px;
      padding: 6px 20px;
      background: rgba(12, 22, 38, 0.88);
      border-bottom: 1px solid rgba(148, 189, 232, 0.14);
      font-size: 0.77rem;
      color: #b7cae0;
    }
    @media (max-width: 640px) {
      .bar { padding: 6px 12px; }
    }
    .stations {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 16px;
    }
    .station {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      white-space: nowrap;
    }
    .name {
      color: #8fa6c2;
      font-weight: 600;
    }
    .temp {
      color: #eaf2fb;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .cond {
      color: #9fb5cf;
    }
    .wind {
      color: #7c94b2;
      font-size: 0.72rem;
    }
    .right {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: #7c94b2;
      font-size: 0.72rem;
    }
    .unit-btn {
      appearance: none;
      background: #152338;
      color: #cbd5e1;
      border: 1px solid rgba(148, 189, 232, 0.22);
      border-radius: 6px;
      padding: 2px 7px;
      font-size: 0.72rem;
      font-weight: 600;
      cursor: pointer;
    }
    .unit-btn:hover {
      border-color: #38bdf8;
      color: #ffffff;
    }
  </style>

  <div class="bar" role="region" aria-label="Washington State live weather">
    <div class="stations" id="stations">
      <span class="cond">Loading NOAA weather.gov conditions…</span>
    </div>
    <div class="right">
      <span id="sourceNote">NOAA weather.gov</span>
      <button id="unitBtn" class="unit-btn" type="button" title="Toggle °F / °C">°F</button>
    </div>
  </div>
`;

export class WaWeatherBar extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(TEMPLATE.content.cloneNode(true));
    this._unit = "F";
    this._readings = [];
    this._provider = "NOAA weather.gov";
    this._timer = null;

    this._stationsEl = this.shadowRoot.getElementById("stations");
    this._sourceNote = this.shadowRoot.getElementById("sourceNote");
    this._unitBtn = this.shadowRoot.getElementById("unitBtn");

    this._unitBtn.addEventListener("click", () => {
      this._unit = this._unit === "F" ? "C" : "F";
      this._unitBtn.textContent = `°${this._unit}`;
      this._render();
    });
  }

  connectedCallback() {
    this.refresh();
    // Refresh weather every 15 minutes
    this._timer = setInterval(() => {
      if (!document.hidden) this.refresh();
    }, 15 * 60 * 1000);
  }

  disconnectedCallback() {
    clearInterval(this._timer);
  }

  async _fetchNws(station) {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(`https://api.weather.gov/stations/${station.id}/observations/latest`, {
        signal: controller.signal,
        headers: { Accept: "application/geo+json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const p = data.properties || {};
      if (typeof p.temperature?.value !== "number") throw new Error("Missing temperature");
      return {
        label: station.label,
        tempC: p.temperature.value,
        desc: p.textDescription || "—",
        windKmh: typeof p.windSpeed?.value === "number" ? p.windSpeed.value : null,
        provider: "NOAA weather.gov",
      };
    } finally {
      clearTimeout(t);
    }
  }

  async _fetchWttr(station) {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(`https://wttr.in/${encodeURIComponent(station.wttr)}?format=j1`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const cur = data.current_condition?.[0];
      if (!cur) throw new Error("Missing current_condition");
      return {
        label: station.label,
        tempC: Number(cur.temp_C),
        desc: cur.weatherDesc?.[0]?.value || "—",
        windKmh: Number(cur.windspeedKmph) || null,
        provider: "wttr.in",
      };
    } finally {
      clearTimeout(t);
    }
  }

  async refresh() {
    const results = await Promise.all(
      STATIONS.map(async (st) => {
        try {
          return await this._fetchNws(st);
        } catch {
          try {
            return await this._fetchWttr(st);
          } catch {
            return null;
          }
        }
      })
    );
    const ok = results.filter(Boolean);
    if (ok.length > 0) {
      this._readings = ok;
      const usedWttr = ok.some((r) => r.provider === "wttr.in");
      const usedNws = ok.some((r) => r.provider === "NOAA weather.gov");
      this._provider = usedNws && usedWttr ? "NOAA + wttr.in" : ok[0].provider;
      this._render();
    } else {
      this._stationsEl.innerHTML = `<span class="cond">Weather temporarily unavailable</span>`;
    }
  }

  _render() {
    if (!this._readings.length) return;
    this._stationsEl.innerHTML = "";
    for (const r of this._readings) {
      const el = document.createElement("span");
      el.className = "station";
      const tempVal = this._unit === "F" ? `${cToF(r.tempC)}°F` : `${Math.round(r.tempC)}°C`;
      const windStr =
        r.windKmh != null && r.windKmh > 0
          ? this._unit === "F"
            ? `${kmhToMph(r.windKmh)} mph`
            : `${Math.round(r.windKmh)} km/h`
          : "";
      el.innerHTML = `
        <span class="name">${r.label}</span>
        <span aria-hidden="true">${weatherIcon(r.desc)}</span>
        <span class="temp">${tempVal}</span>
        <span class="cond">${r.desc}</span>
        ${windStr ? `<span class="wind">· ${windStr}</span>` : ""}
      `;
      this._stationsEl.appendChild(el);
    }
    const nowStr = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    this._sourceNote.textContent = `${this._provider} · ${nowStr}`;
  }
}

customElements.define("wa-weather-bar", WaWeatherBar);
