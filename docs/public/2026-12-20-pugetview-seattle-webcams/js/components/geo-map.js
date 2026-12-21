/**
 * <geo-map> Web Component
 * Zero-dependency interactive SVG geographic map of Seattle / Puget Sound and
 * Washington State. Plots every camera at its true (lat, lon) projection.
 */

const BOUNDS = {
  seattle: {
    label: "Seattle Metro",
    minLat: 47.49,
    maxLat: 47.745,
    minLon: -122.44,
    maxLon: -122.14,
  },
  wa: {
    label: "Washington State",
    minLat: 45.55,
    maxLat: 48.95,
    minLon: -124.2,
    maxLon: -117.0,
  },
};

const SOURCE_COLOR = {
  SDOT: "#38bdf8",
  WSDOT: "#4ade80",
  WSF: "#22d3ee",
  NPS: "#fbbf24",
  UW: "#c084fc",
  USGS: "#fb923c",
  YT: "#f87171",
};

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: block;
    }
    .map-shell {
      background: #0d1726;
      border: 1px solid rgba(148, 189, 232, 0.18);
      border-radius: 14px;
      overflow: hidden;
      display: grid;
      grid-template-columns: minmax(0, 1fr) 310px;
      min-height: 460px;
    }
    @media (max-width: 900px) {
      .map-shell {
        grid-template-columns: 1fr;
      }
    }
    .map-stage {
      position: relative;
      display: flex;
      flex-direction: column;
      background: radial-gradient(circle at 35% 45%, #10243d 0%, #091322 100%);
    }
    .map-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 14px;
      border-bottom: 1px solid rgba(148, 189, 232, 0.14);
      background: rgba(11, 19, 32, 0.72);
    }
    .scope-btns {
      display: inline-flex;
      gap: 4px;
      background: #111c2e;
      padding: 3px;
      border-radius: 999px;
      border: 1px solid rgba(148, 189, 232, 0.16);
    }
    .scope-btn {
      appearance: none;
      border: 0;
      background: transparent;
      color: #8fa6c2;
      font-size: 0.76rem;
      font-weight: 600;
      padding: 4px 11px;
      border-radius: 999px;
      cursor: pointer;
    }
    .scope-btn.active {
      background: #38bdf8;
      color: #06131f;
    }
    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 0.74rem;
      color: #9bb1cc;
    }
    .leg-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .leg-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      display: inline-block;
    }
    .svg-wrap {
      position: relative;
      flex: 1;
      min-height: 410px;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 8px;
    }
    svg {
      width: 100%;
      height: 100%;
      max-height: 520px;
      display: block;
    }
    .pin {
      cursor: pointer;
      transition: transform 0.12s ease;
    }
    .pin circle.dot {
      stroke: #08111e;
      stroke-width: 1.5;
    }
    .pin.pinned circle.dot {
      stroke: #ffffff;
      stroke-width: 2.2;
      fill: #f59e0b !important;
    }
    .pin.selected circle.halo {
      opacity: 0.35;
    }
    .compass-rose {
      font-size: 11px;
      font-weight: 700;
      fill: rgba(148, 189, 232, 0.55);
      letter-spacing: 0.1em;
    }
    .geo-label {
      font-size: 10.5px;
      fill: rgba(186, 212, 240, 0.48);
      font-weight: 600;
      pointer-events: none;
      letter-spacing: 0.04em;
    }
    .water-label {
      font-size: 10px;
      font-style: italic;
      fill: rgba(56, 189, 248, 0.45);
      pointer-events: none;
      letter-spacing: 0.06em;
    }
    .road-label {
      font-size: 9px;
      fill: rgba(148, 189, 232, 0.52);
      font-weight: 700;
      pointer-events: none;
    }
    /* Sidebar preview */
    .sidebar {
      border-left: 1px solid rgba(148, 189, 232, 0.14);
      background: #101b2c;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    @media (max-width: 900px) {
      .sidebar {
        border-left: 0;
        border-top: 1px solid rgba(148, 189, 232, 0.14);
      }
    }
    .side-head {
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #8fa6c2;
    }
    .preview-box {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .preview-img-wrap {
      aspect-ratio: 16 / 10;
      background: #08101c;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid rgba(148, 189, 232, 0.16);
    }
    .preview-img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .preview-title {
      font-size: 0.92rem;
      font-weight: 700;
      color: #eaf2fb;
    }
    .preview-meta {
      font-size: 0.78rem;
      color: #8fa6c2;
      line-height: 1.45;
    }
    .preview-actions {
      display: flex;
      gap: 8px;
    }
    .btn {
      flex: 1;
      appearance: none;
      border: 1px solid rgba(148, 189, 232, 0.24);
      background: #152338;
      color: #eaf2fb;
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
    }
    .btn:hover {
      border-color: #38bdf8;
    }
    .btn.primary {
      background: #38bdf8;
      color: #06131f;
      border-color: #38bdf8;
    }
    .hint {
      font-size: 0.78rem;
      color: #8fa6c2;
      line-height: 1.5;
    }
  </style>

  <div class="map-shell">
    <div class="map-stage">
      <div class="map-toolbar">
        <div class="scope-btns">
          <button class="scope-btn active" data-scope="seattle" type="button">Seattle Metro</button>
          <button class="scope-btn" data-scope="wa" type="button">Washington / Cascades</button>
        </div>
        <div class="legend">
          <span class="leg-item"><i class="leg-dot" style="background:#38bdf8"></i>SDOT</span>
          <span class="leg-item"><i class="leg-dot" style="background:#4ade80"></i>WSDOT</span>
          <span class="leg-item"><i class="leg-dot" style="background:#22d3ee"></i>Ferries</span>
          <span class="leg-item"><i class="leg-dot" style="background:#fbbf24"></i>NPS</span>
          <span class="leg-item"><i class="leg-dot" style="background:#f59e0b;border:1px solid #fff"></i>Pinned</span>
        </div>
      </div>
      <div class="svg-wrap">
        <svg viewBox="0 0 800 520" role="img" aria-label="Interactive Seattle and Washington camera map"></svg>
      </div>
    </div>

    <aside class="sidebar">
      <div class="side-head">Selected Camera</div>
      <div id="previewEmpty" class="hint">
        Hover or click any camera marker on the map to inspect its live feed. Click a marker to pin or unpin it on your Watch Wall.
      </div>
      <div id="previewBox" class="preview-box" style="display:none">
        <div class="preview-img-wrap"><img id="previewImg" alt="" referrerpolicy="no-referrer" /></div>
        <div class="preview-title" id="previewTitle"></div>
        <div class="preview-meta" id="previewMeta"></div>
        <div class="preview-actions">
          <button id="previewPinBtn" class="btn primary" type="button">Pin to Wall</button>
          <button id="previewExpandBtn" class="btn" type="button">Expand</button>
        </div>
      </div>
    </aside>
  </div>
`;

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}, text = "") {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  if (text) el.textContent = text;
  return el;
}

export class GeoMap extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(TEMPLATE.content.cloneNode(true));
    this._cameras = [];
    this._pinnedIds = new Set();
    this._scope = "seattle";
    this._selected = null;

    this._svg = this.shadowRoot.querySelector("svg");
    this._previewEmpty = this.shadowRoot.getElementById("previewEmpty");
    this._previewBox = this.shadowRoot.getElementById("previewBox");
    this._previewImg = this.shadowRoot.getElementById("previewImg");
    this._previewTitle = this.shadowRoot.getElementById("previewTitle");
    this._previewMeta = this.shadowRoot.getElementById("previewMeta");
    this._previewPinBtn = this.shadowRoot.getElementById("previewPinBtn");
    this._previewExpandBtn = this.shadowRoot.getElementById("previewExpandBtn");

    this.shadowRoot.querySelectorAll(".scope-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this._scope = btn.dataset.scope;
        this.shadowRoot.querySelectorAll(".scope-btn").forEach((b) =>
          b.classList.toggle("active", b === btn)
        );
        this.render();
      });
    });

    this._previewPinBtn.addEventListener("click", () => {
      if (!this._selected) return;
      this.dispatchEvent(
        new CustomEvent("cam-pin", { detail: { camera: this._selected }, bubbles: true, composed: true })
      );
    });

    this._previewExpandBtn.addEventListener("click", () => {
      if (!this._selected) return;
      this.dispatchEvent(
        new CustomEvent("cam-expand", { detail: { camera: this._selected }, bubbles: true, composed: true })
      );
    });
  }

  setData(cameras, pinnedIds) {
    this._cameras = cameras || [];
    this._pinnedIds = pinnedIds || new Set();
    this.render();
    if (this._selected) {
      this._updatePreview(this._selected, false);
    }
  }

  _project(lat, lon, bounds) {
    const padX = 52;
    const padY = 38;
    const W = 800 - padX * 2;
    const H = 520 - padY * 2;
    const x = padX + ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * W;
    const y = padY + ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * H;
    return [x, y];
  }

  _drawPoly(pointsLatLon, bounds, attrs) {
    const pts = pointsLatLon
      .map(([lat, lon]) => this._project(lat, lon, bounds).map((n) => n.toFixed(1)).join(","))
      .join(" ");
    return svgEl("polygon", { points: pts, ...attrs });
  }

  _drawLine(pointsLatLon, bounds, attrs) {
    const pts = pointsLatLon
      .map(([lat, lon]) => this._project(lat, lon, bounds).map((n) => n.toFixed(1)).join(","))
      .join(" ");
    return svgEl("polyline", { points: pts, fill: "none", ...attrs });
  }

  render() {
    const svg = this._svg;
    svg.innerHTML = "";
    const bounds = BOUNDS[this._scope];

    // Subtle lat/lon graticule
    const gridGroup = svgEl("g", { stroke: "rgba(148,189,232,0.08)", "stroke-width": 1 });
    for (let i = 1; i <= 4; i++) {
      const y = (520 / 5) * i;
      gridGroup.appendChild(svgEl("line", { x1: 24, y1: y, x2: 776, y2: y }));
      const x = (800 / 5) * i;
      gridGroup.appendChild(svgEl("line", { x1: x, y1: 20, x2: x, y2: 500 }));
    }
    svg.appendChild(gridGroup);

    // Stylized geographic features (water & land silhouettes)
    const geoGroup = svgEl("g");
    if (this._scope === "seattle") {
      // Puget Sound (West side water)
      geoGroup.appendChild(
        this._drawPoly(
          [
            [47.745, -122.44],
            [47.745, -122.382],
            [47.69, -122.405],
            [47.66, -122.42],
            [47.63, -122.385],
            [47.605, -122.343],
            [47.585, -122.365],
            [47.575, -122.415],
            [47.53, -122.40],
            [47.49, -122.385],
            [47.49, -122.44],
          ],
          bounds,
          { fill: "rgba(14, 116, 144, 0.28)", stroke: "rgba(56, 189, 248, 0.3)", "stroke-width": 1.2 }
        )
      );
      // Lake Washington (East side water)
      geoGroup.appendChild(
        this._drawPoly(
          [
            [47.745, -122.275],
            [47.745, -122.245],
            [47.69, -122.215],
            [47.64, -122.225],
            [47.585, -122.21],
            [47.505, -122.205],
            [47.505, -122.245],
            [47.56, -122.26],
            [47.61, -122.275],
            [47.66, -122.27],
          ],
          bounds,
          { fill: "rgba(14, 116, 144, 0.28)", stroke: "rgba(56, 189, 248, 0.3)", "stroke-width": 1.2 }
        )
      );
      // Lake Union
      geoGroup.appendChild(
        this._drawPoly(
          [
            [47.648, -122.343],
            [47.648, -122.323],
            [47.628, -122.329],
            [47.628, -122.341],
          ],
          bounds,
          { fill: "rgba(14, 116, 144, 0.35)", stroke: "rgba(56, 189, 248, 0.35)", "stroke-width": 1 }
        )
      );
      // Major corridors: I-5, SR-520, I-90
      geoGroup.appendChild(
        this._drawLine(
          [
            [47.742, -122.323],
            [47.69, -122.329],
            [47.625, -122.328],
            [47.602, -122.325],
            [47.572, -122.318],
            [47.495, -122.28],
          ],
          bounds,
          { stroke: "rgba(74, 222, 128, 0.32)", "stroke-width": 2.2, "stroke-dasharray": "4 3" }
        )
      );
      geoGroup.appendChild(
        this._drawLine(
          [
            [47.644, -122.323],
            [47.641, -122.26],
            [47.638, -122.19],
          ],
          bounds,
          { stroke: "rgba(56, 189, 248, 0.35)", "stroke-width": 2 }
        )
      );
      geoGroup.appendChild(
        this._drawLine(
          [
            [47.593, -122.322],
            [47.589, -122.25],
            [47.581, -122.16],
          ],
          bounds,
          { stroke: "rgba(56, 189, 248, 0.35)", "stroke-width": 2 }
        )
      );

      // Geographic labels
      const labels = [
        [47.615, -122.418, "PUGET SOUND", "water-label"],
        [47.67, -122.252, "LAKE WA", "water-label"],
        [47.718, -122.355, "NORTH SEATTLE", "geo-label"],
        [47.61, -122.345, "DOWNTOWN", "geo-label"],
        [47.555, -122.388, "WEST SEATTLE", "geo-label"],
        [47.615, -122.195, "BELLEVUE / EASTSIDE", "geo-label"],
        [47.646, -122.258, "SR-520", "road-label"],
        [47.594, -122.255, "I-90", "road-label"],
        [47.675, -122.316, "I-5", "road-label"],
      ];
      for (const [lat, lon, txt, cls] of labels) {
        const [x, y] = this._project(lat, lon, bounds);
        geoGroup.appendChild(svgEl("text", { x, y, class: cls }, txt));
      }
    } else {
      // Washington / Puget Sound regional water corridor
      geoGroup.appendChild(
        this._drawPoly(
          [
            [48.75, -123.15],
            [48.75, -122.55],
            [48.1, -122.42],
            [47.6, -122.38],
            [47.25, -122.55],
            [47.05, -122.92],
            [47.05, -123.15],
          ],
          bounds,
          { fill: "rgba(14, 116, 144, 0.25)", stroke: "rgba(56, 189, 248, 0.28)", "stroke-width": 1.2 }
        )
      );
      // I-5 spine
      geoGroup.appendChild(
        this._drawLine(
          [
            [48.76, -122.48],
            [47.98, -122.21],
            [47.61, -122.33],
            [47.25, -122.44],
            [47.04, -122.9],
          ],
          bounds,
          { stroke: "rgba(74, 222, 128, 0.3)", "stroke-width": 2, "stroke-dasharray": "4 3" }
        )
      );
      const labels = [
        [48.62, -122.9, "SAN JUANS", "water-label"],
        [48.7, -121.6, "NORTH CASCADES", "geo-label"],
        [47.76, -121.35, "STEVENS PASS", "geo-label"],
        [47.61, -122.32, "SEATTLE", "geo-label"],
        [47.43, -121.65, "SNOQUALMIE PASS", "geo-label"],
        [47.25, -122.42, "TACOMA", "geo-label"],
        [46.84, -121.85, "MT. RAINIER", "geo-label"],
      ];
      for (const [lat, lon, txt, cls] of labels) {
        const [x, y] = this._project(lat, lon, bounds);
        geoGroup.appendChild(svgEl("text", { x, y, class: cls }, txt));
      }
    }
    svg.appendChild(geoGroup);

    // Compass rose markers
    svg.appendChild(svgEl("text", { x: 400, y: 18, "text-anchor": "middle", class: "compass-rose" }, "N ↑"));
    svg.appendChild(svgEl("text", { x: 400, y: 512, "text-anchor": "middle", class: "compass-rose" }, "↓ S"));
    svg.appendChild(svgEl("text", { x: 14, y: 262, class: "compass-rose" }, "W"));
    svg.appendChild(svgEl("text", { x: 778, y: 262, class: "compass-rose" }, "E"));

    // Plot cameras inside bounds
    const pinsGroup = svgEl("g");
    const visible = this._cameras.filter(
      (c) =>
        c.lat >= bounds.minLat &&
        c.lat <= bounds.maxLat &&
        c.lon >= bounds.minLon &&
        c.lon <= bounds.maxLon
    );

    for (const cam of visible) {
      const [x, y] = this._project(cam.lat, cam.lon, bounds);
      const isPinned = this._pinnedIds.has(cam.id);
      const isSelected = this._selected?.id === cam.id;
      const g = svgEl("g", {
        class: `pin${isPinned ? " pinned" : ""}${isSelected ? " selected" : ""}`,
        transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)})`,
        tabindex: "0",
        role: "button",
        "aria-label": `${cam.title} (${cam.area})`,
      });
      const color = SOURCE_COLOR[cam.source] || "#38bdf8";
      g.appendChild(svgEl("circle", { r: 11, fill: color, opacity: 0, class: "halo" }));
      g.appendChild(svgEl("circle", { r: isPinned ? 6.5 : 5.2, fill: color, class: "dot" }));
      g.appendChild(svgEl("title", {}, `${cam.title} · ${cam.area} (${cam.source})`));

      g.addEventListener("mouseenter", () => this._updatePreview(cam, true));
      g.addEventListener("focus", () => this._updatePreview(cam, true));
      g.addEventListener("click", () => {
        this._updatePreview(cam, true);
        this.dispatchEvent(
          new CustomEvent("cam-pin", { detail: { camera: cam }, bubbles: true, composed: true })
        );
      });
      pinsGroup.appendChild(g);
    }
    svg.appendChild(pinsGroup);
  }

  _updatePreview(cam, refreshImg = true) {
    this._selected = cam;
    this._previewEmpty.style.display = "none";
    this._previewBox.style.display = "flex";
    this._previewTitle.textContent = cam.title;
    this._previewMeta.textContent = `${cam.area} · ${cam.source} · ${cam.lat.toFixed(4)}, ${cam.lon.toFixed(4)}`;
    const pinned = this._pinnedIds.has(cam.id);
    this._previewPinBtn.textContent = pinned ? "Unpin from Wall" : "Pin to Wall";
    if (refreshImg) {
      const sep = cam.imageUrl.includes("?") ? "&" : "?";
      this._previewImg.src = `${cam.imageUrl}${sep}t=${Date.now()}`;
      this._previewImg.alt = cam.title;
    }
  }
}

customElements.define("geo-map", GeoMap);
