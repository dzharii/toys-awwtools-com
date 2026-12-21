/**
 * <cam-card> Web Component
 * Displays a live webcam tile with source badge, compass zone, pin toggle,
 * lightbox expand, graceful flicker-free preloaded refresh, static next-refresh
 * text, AND on-demand HLS Live Video Play/Stop + 1-Frame HLS Grab for SDOT cams.
 */

import { attachLiveVideo, grabStreamFrame, canPlayHls } from "../hls-helper.js";

const FALLBACK_REFRESH_SECONDS = {
  WSDOT: 60,
  WSF: 60,
  UW: 120,
  USGS: 300,
  NPS: 180,
  SDOT: 180,
};

function formatClockShort(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatClockFull(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: block;
    }
    .card {
      position: relative;
      background: var(--bg-card, #152338);
      border: 1px solid var(--border, rgba(148, 189, 232, 0.16));
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
    }
    .card:hover {
      border-color: rgba(56, 189, 248, 0.45);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
      transform: translateY(-1px);
    }
    .card.pinned {
      border-color: rgba(245, 158, 11, 0.72);
      box-shadow: 0 0 0 1px rgba(245, 158, 11, 0.35);
    }
    .card.live-video {
      border-color: rgba(34, 211, 238, 0.78);
      box-shadow: 0 0 0 1px rgba(34, 211, 238, 0.35);
    }
    .frame {
      position: relative;
      aspect-ratio: 16 / 10;
      background: #080f1a;
      overflow: hidden;
      cursor: pointer;
    }
    img, video, iframe {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border: 0;
      display: block;
    }
    .hidden {
      display: none !important;
    }
    .error-overlay {
      position: absolute;
      inset: 0;
      display: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      background: rgba(8, 15, 26, 0.9);
      color: #94a3b8;
      font-size: 0.78rem;
      padding: 12px;
      text-align: center;
    }
    .frame.has-error .error-overlay {
      display: flex;
    }
    .retry-btn {
      background: #1e293b;
      color: #e2e8f0;
      border: 1px solid rgba(148, 189, 232, 0.25);
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 0.75rem;
      cursor: pointer;
    }
    .overlay-top {
      position: absolute;
      top: 8px;
      left: 8px;
      right: 8px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
      pointer-events: none;
    }
    .badges {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .badge {
      font-size: 0.66rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      padding: 2px 6px;
      border-radius: 5px;
      background: rgba(8, 15, 26, 0.78);
      backdrop-filter: blur(6px);
      color: #e2e8f0;
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    .badge.sdot { color: #38bdf8; border-color: rgba(56, 189, 248, 0.4); }
    .badge.wsdot { color: #4ade80; border-color: rgba(74, 222, 128, 0.4); }
    .badge.wsf { color: #22d3ee; border-color: rgba(34, 211, 238, 0.45); }
    .badge.nps { color: #fbbf24; border-color: rgba(251, 191, 36, 0.45); }
    .badge.uw { color: #c084fc; border-color: rgba(192, 132, 252, 0.45); }
    .badge.usgs { color: #fb923c; border-color: rgba(251, 146, 60, 0.45); }
    .badge.yt { color: #f87171; border-color: rgba(248, 113, 113, 0.5); }
    .badge.zone {
      color: #cbd5e1;
      font-weight: 600;
    }
    .badge.live-tag {
      background: rgba(8, 145, 178, 0.9);
      color: #ffffff;
      border-color: rgba(103, 232, 249, 0.7);
    }
    .actions {
      display: flex;
      gap: 4px;
      pointer-events: auto;
    }
    .act-btn {
      appearance: none;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(8, 15, 26, 0.78);
      backdrop-filter: blur(6px);
      color: #e2e8f0;
      border-radius: 6px;
      width: 26px;
      height: 26px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }
    .act-btn:hover {
      background: rgba(56, 189, 248, 0.25);
      border-color: #38bdf8;
    }
    .act-btn.active {
      background: rgba(34, 211, 238, 0.3);
      border-color: #22d3ee;
      color: #67e8f9;
    }
    .act-btn.pinned {
      background: rgba(245, 158, 11, 0.28);
      border-color: #f59e0b;
      color: #fbbf24;
    }
    .act-btn:disabled {
      opacity: 0.5;
      cursor: wait;
    }
    .meta {
      padding: 8px 10px 9px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .title {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--text, #eaf2fb);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .subrow {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 0.72rem;
      color: var(--text-muted, #8fa6c2);
    }
    .area {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .updated {
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      color: #7c94b2;
    }
  </style>

  <article class="card">
    <div class="frame" part="frame">
      <img loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" />
      <video class="hidden" muted playsinline></video>
      <div class="yt-host hidden" style="width:100%;height:100%;"></div>
      <div class="error-overlay">
        <span>Feed temporarily unavailable</span>
        <button class="retry-btn" type="button">Retry</button>
      </div>
      <div class="overlay-top">
        <div class="badges">
          <span class="badge source-badge"></span>
          <span class="badge zone"></span>
          <span class="badge live-tag hidden">LIVE</span>
        </div>
        <div class="actions">
          <button class="act-btn live-btn hidden" type="button" title="Play / Stop live HLS video" aria-label="Toggle live HLS video">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" stroke="none">
              <polygon points="6 4 20 12 6 20 6 4"></polygon>
            </svg>
          </button>
          <button class="act-btn grab-btn hidden" type="button" title="Grab 1 fresh live frame from HLS stream and stop" aria-label="Grab single HLS frame">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
              <circle cx="12" cy="13" r="4"></circle>
            </svg>
          </button>
          <button class="act-btn pin-btn" type="button" title="Pin to Watch Wall" aria-label="Pin camera">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
          </button>
          <button class="act-btn expand-btn" type="button" title="Expand live view" aria-label="Expand camera">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="15 3 21 3 21 9"></polyline>
              <polyline points="9 21 3 21 3 15"></polyline>
              <line x1="21" y1="3" x2="14" y2="10"></line>
              <line x1="3" y1="21" x2="10" y2="14"></line>
            </svg>
          </button>
        </div>
      </div>
    </div>
    <div class="meta">
      <div class="title"></div>
      <div class="subrow">
        <span class="area"></span>
        <span class="updated"></span>
      </div>
    </div>
  </article>
`;

const ZONE_LABELS = { west: "W", center: "C", east: "E" };

export class CamCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(TEMPLATE.content.cloneNode(true));
    this._camera = null;
    this._pinned = false;
    this._refreshPolicy = "auto";
    this._lastLoadedAt = 0;
    this._nextRefreshAt = 0;
    this._hasLoadedOnce = false;
    this._inFlight = false;
    this._hlsHandle = null;
    this._isLiveVideo = false;

    this._card = this.shadowRoot.querySelector(".card");
    this._frame = this.shadowRoot.querySelector(".frame");
    this._img = this.shadowRoot.querySelector("img");
    this._video = this.shadowRoot.querySelector("video");
    this._ytHost = this.shadowRoot.querySelector(".yt-host");
    this._sourceBadge = this.shadowRoot.querySelector(".source-badge");
    this._zoneBadge = this.shadowRoot.querySelector(".zone");
    this._liveTag = this.shadowRoot.querySelector(".live-tag");
    this._title = this.shadowRoot.querySelector(".title");
    this._area = this.shadowRoot.querySelector(".area");
    this._updated = this.shadowRoot.querySelector(".updated");
    this._liveBtn = this.shadowRoot.querySelector(".live-btn");
    this._grabBtn = this.shadowRoot.querySelector(".grab-btn");
    this._pinBtn = this.shadowRoot.querySelector(".pin-btn");
    this._expandBtn = this.shadowRoot.querySelector(".expand-btn");
    this._retryBtn = this.shadowRoot.querySelector(".retry-btn");

    this._img.addEventListener("load", () => {
      this._hasLoadedOnce = true;
      this._frame.classList.remove("has-error");
      this._markLoaded(Date.now());
    });

    this._img.addEventListener("error", () => {
      if (!this._hasLoadedOnce) {
        this._frame.classList.add("has-error");
      }
    });

    this._frame.addEventListener("click", (e) => {
      if (e.target.closest(".actions") || e.target.closest(".retry-btn")) return;
      this.dispatchEvent(
        new CustomEvent("cam-expand", { detail: { camera: this._camera }, bubbles: true, composed: true })
      );
    });

    this._expandBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.dispatchEvent(
        new CustomEvent("cam-expand", { detail: { camera: this._camera }, bubbles: true, composed: true })
      );
    });

    this._pinBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.dispatchEvent(
        new CustomEvent("cam-pin", { detail: { camera: this._camera }, bubbles: true, composed: true })
      );
    });

    this._liveBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (this._isLiveVideo) {
        this.stopLiveVideo();
      } else {
        this.startLiveVideo();
      }
    });

    this._grabBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.grabOneHlsFrame();
    });

    this._retryBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.refresh(true);
    });
  }

  disconnectedCallback() {
    this.stopLiveVideo();
  }

  set camera(cam) {
    this.stopLiveVideo();
    this._camera = cam;
    if (!cam) return;
    this.dataset.id = cam.id;
    this._title.textContent = cam.title;
    this._title.title = cam.title;
    this._area.textContent = cam.area;
    this._sourceBadge.textContent = cam.source;
    this._sourceBadge.className = `badge source-badge ${cam.source.toLowerCase()}`;
    this._zoneBadge.textContent = ZONE_LABELS[cam.zone] || "C";
    this._zoneBadge.title = `Longitude zone: ${cam.zone} (${cam.lat.toFixed(3)}, ${cam.lon.toFixed(3)})`;
    const hasHls = Boolean(cam.streamUrl && canPlayHls());
    const hasYt = Boolean(cam.youtubeId);
    this._liveBtn.classList.toggle("hidden", !(hasHls || hasYt));
    this._liveBtn.title = hasYt ? "Play / Stop YouTube Live stream" : "Play / Stop live HLS video";
    this._grabBtn.classList.toggle("hidden", !hasHls);
    this._img.alt = `${cam.title} — ${cam.area}`;
    this._hasLoadedOnce = false;
    this._loadInitial();
  }

  get camera() {
    return this._camera;
  }

  set pinned(val) {
    this._pinned = Boolean(val);
    this._card.classList.toggle("pinned", this._pinned);
    this._pinBtn.classList.toggle("pinned", this._pinned);
    this._pinBtn.title = this._pinned ? "Unpin from Watch Wall" : "Pin to Watch Wall";
    const poly = this._pinBtn.querySelector("polygon");
    if (poly) poly.setAttribute("fill", this._pinned ? "currentColor" : "none");
  }

  get pinned() {
    return this._pinned;
  }

  startLiveVideo() {
    if (this._isLiveVideo) return;
    if (this._camera?.youtubeId) {
      this._isLiveVideo = true;
      this._card.classList.add("live-video");
      this._liveTag.classList.remove("hidden");
      this._liveBtn.classList.add("active");
      this._liveBtn.title = "Stop YouTube Live stream";
      this._liveBtn.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"></rect></svg>`;
      this._img.classList.add("hidden");
      this._ytHost.classList.remove("hidden");
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(this._camera.youtubeId)}?autoplay=1&mute=1&rel=0`;
      iframe.title = this._camera.title;
      iframe.allow = "autoplay; encrypted-media; picture-in-picture";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      this._ytHost.innerHTML = "";
      this._ytHost.appendChild(iframe);
      this._updated.textContent = "YouTube live";
      this._updated.title = "Playing YouTube Live embed (stops automatically when scrolled out of view)";
      return;
    }
    if (!this._camera?.streamUrl) return;
    this._isLiveVideo = true;
    this._card.classList.add("live-video");
    this._liveTag.classList.remove("hidden");
    this._liveBtn.classList.add("active");
    this._liveBtn.title = "Stop live HLS video";
    this._liveBtn.innerHTML = `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"></rect></svg>`;
    this._img.classList.add("hidden");
    this._video.classList.remove("hidden");
    this._updated.textContent = "live HLS";
    this._updated.title = "Streaming live HLS video (stops automatically when scrolled out of view)";

    this._hlsHandle = attachLiveVideo(this._video, this._camera.streamUrl, {
      onError: () => {
        this.stopLiveVideo();
      },
    });
  }

  stopLiveVideo() {
    if (!this._isLiveVideo && !this._hlsHandle) return;
    if (this._hlsHandle) {
      this._hlsHandle.stop();
      this._hlsHandle = null;
    }
    this._ytHost.innerHTML = "";
    this._ytHost.classList.add("hidden");
    this._isLiveVideo = false;
    this._card.classList.remove("live-video");
    this._liveTag.classList.add("hidden");
    this._liveBtn.classList.remove("active");
    this._liveBtn.title = this._camera?.youtubeId ? "Play YouTube Live stream" : "Play live HLS video";
    this._liveBtn.innerHTML = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>`;
    this._video.classList.add("hidden");
    this._img.classList.remove("hidden");
    this._renderScheduleText();
  }

  async grabOneHlsFrame() {
    if (!this._camera?.streamUrl || this._inFlight) return;
    if (this._isLiveVideo) this.stopLiveVideo();
    this._inFlight = true;
    this._grabBtn.disabled = true;
    this._updated.textContent = "grabbing frame…";
    try {
      const dataUrl = await grabStreamFrame(this._camera.streamUrl, 12000);
      this._img.src = dataUrl;
      this._hasLoadedOnce = true;
      this._frame.classList.remove("has-error");
      this._markLoaded(Date.now(), "HLS frame");
    } catch {
      this._renderScheduleText();
    } finally {
      this._inFlight = false;
      this._grabBtn.disabled = false;
    }
  }

  getRefreshIntervalSeconds() {
    if (this._refreshPolicy === "0" || this._refreshPolicy === 0) return 0;
    if (this._refreshPolicy !== "auto") {
      const n = Number(this._refreshPolicy);
      if (Number.isFinite(n) && n > 0) return n;
    }
    const camSec = Number(this._camera?.refreshSeconds);
    if (Number.isFinite(camSec) && camSec > 0) return camSec;
    return FALLBACK_REFRESH_SECONDS[this._camera?.source] ?? 120;
  }

  setRefreshPolicy(policy) {
    this._refreshPolicy = policy;
    if (this._lastLoadedAt > 0) {
      const intervalSec = this.getRefreshIntervalSeconds();
      this._nextRefreshAt = intervalSec > 0 ? this._lastLoadedAt + intervalSec * 1000 : 0;
      if (!this._isLiveVideo) this._renderScheduleText();
    }
  }

  isOverdue(now = Date.now()) {
    if (!this._camera || this._inFlight || this._isLiveVideo) return false;
    const intervalSec = this.getRefreshIntervalSeconds();
    if (intervalSec <= 0) return false;
    if (!this._hasLoadedOnce) return false;
    return this._nextRefreshAt > 0 && now >= this._nextRefreshAt;
  }

  _buildUrl() {
    const sep = this._camera.imageUrl.includes("?") ? "&" : "?";
    return `${this._camera.imageUrl}${sep}t=${Date.now()}`;
  }

  _loadInitial() {
    if (!this._camera) return;
    this._frame.classList.remove("has-error");
    this._img.src = this._buildUrl();
  }

  _markLoaded(now, sourceLabel = null) {
    this._lastLoadedAt = now;
    const intervalSec = this.getRefreshIntervalSeconds();
    this._nextRefreshAt = intervalSec > 0 ? now + intervalSec * 1000 : 0;
    this._lastSourceLabel = sourceLabel;
    if (!this._isLiveVideo) this._renderScheduleText();
  }

  _renderScheduleText() {
    if (this._camera?.youtubeId) {
      this._updated.textContent = "click ▶ for live";
      this._updated.title = "YouTube Live stream — click Play to start live video embed";
      return;
    }
    if (!this._lastLoadedAt) {
      this._updated.textContent = "";
      return;
    }
    const intervalSec = this.getRefreshIntervalSeconds();
    if (intervalSec <= 0) {
      this._updated.textContent = `${formatClockShort(this._lastLoadedAt)} · paused`;
      this._updated.title = `Updated ${formatClockFull(this._lastLoadedAt)} · auto-refresh paused`;
      return;
    }
    const nextStr = formatClockShort(this._nextRefreshAt);
    const cacheNote =
      this._lastSourceLabel ||
      (this._refreshPolicy === "auto"
        ? `TTL ${intervalSec}s (${this._camera?.cacheSource || "fallback"})`
        : `interval ${intervalSec}s`);
    this._updated.textContent = `next ${nextStr}`;
    this._updated.title = `Updated ${formatClockFull(this._lastLoadedAt)} · Next refresh ${formatClockFull(this._nextRefreshAt)} (${cacheNote})`;
  }

  /**
   * Graceful, flicker-free refresh: preloads the new snapshot offscreen and
   * swaps the displayed <img> only after it finishes loading.
   */
  refresh(forceDirect = false) {
    if (!this._camera || this._inFlight || this._isLiveVideo) return;
    if (forceDirect || !this._hasLoadedOnce) {
      this._loadInitial();
      return;
    }
    this._inFlight = true;
    const nextUrl = this._buildUrl();
    const preloader = new Image();
    preloader.referrerPolicy = "no-referrer";
    preloader.decoding = "async";
    preloader.onload = () => {
      this._inFlight = false;
      this._img.src = nextUrl;
      this._frame.classList.remove("has-error");
      this._markLoaded(Date.now());
    };
    preloader.onerror = () => {
      this._inFlight = false;
      this._markLoaded(Date.now());
    };
    preloader.src = nextUrl;
  }
}

customElements.define("cam-card", CamCard);
