/**
 * <cam-lightbox> Web Component
 * Full-screen modal viewer with:
 *  - Graceful snapshot refresh
 *  - On-demand HLS Live Video Play / Stop (via vendored hls.min.js)
 *  - On-demand 1-Frame HLS Grab & Delayed HLS Frame-Grab (every 15s: start -> grab -> stop)
 *  - Pin toggle, Copy HLS URL, Google Maps link, and Prev/Next keyboard nav.
 */

import { attachLiveVideo, grabStreamFrame, canPlayHls } from "../hls-helper.js";

const TEMPLATE = document.createElement("template");
TEMPLATE.innerHTML = `
  <style>
    :host {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 90;
    }
    :host([open]) {
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(4, 9, 17, 0.86);
      backdrop-filter: blur(8px);
      padding: 20px;
    }
    .dialog {
      width: min(980px, 100%);
      background: #0f1b2d;
      border: 1px solid rgba(56, 189, 248, 0.35);
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
      display: flex;
      flex-direction: column;
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      border-bottom: 1px solid rgba(148, 189, 232, 0.16);
    }
    .head-info h3 {
      margin: 0;
      font-size: 1rem;
      color: #eaf2fb;
    }
    .head-info p {
      margin: 2px 0 0;
      font-size: 0.78rem;
      color: #8fa6c2;
    }
    .close-btn {
      appearance: none;
      background: #16263d;
      color: #eaf2fb;
      border: 1px solid rgba(148, 189, 232, 0.22);
      border-radius: 8px;
      width: 32px;
      height: 32px;
      font-size: 1.1rem;
      cursor: pointer;
    }
    .close-btn:hover {
      border-color: #38bdf8;
    }
    .media-stage {
      position: relative;
      background: #050a12;
      aspect-ratio: 16 / 10;
      max-height: 68vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    img, video, iframe {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border: 0;
      display: block;
    }
    .hidden {
      display: none !important;
    }
    .nav-btn {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      background: rgba(8, 15, 26, 0.72);
      color: #eaf2fb;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 50%;
      width: 38px;
      height: 38px;
      font-size: 1.1rem;
      cursor: pointer;
    }
    .nav-btn:hover {
      border-color: #38bdf8;
      background: rgba(56, 189, 248, 0.22);
    }
    .nav-prev { left: 12px; }
    .nav-next { right: 12px; }
    .foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 16px;
      border-top: 1px solid rgba(148, 189, 232, 0.16);
      font-size: 0.8rem;
      color: #8fa6c2;
    }
    .foot-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .btn {
      appearance: none;
      text-decoration: none;
      background: #152338;
      color: #eaf2fb;
      border: 1px solid rgba(148, 189, 232, 0.24);
      border-radius: 8px;
      padding: 6px 11px;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
    }
    .btn:hover {
      border-color: #38bdf8;
    }
    .btn.active {
      background: rgba(34, 211, 238, 0.22);
      border-color: #22d3ee;
      color: #67e8f9;
    }
    .btn.pinned {
      background: rgba(245, 158, 11, 0.22);
      border-color: #f59e0b;
      color: #fbbf24;
    }
    .btn:disabled {
      opacity: 0.55;
      cursor: wait;
    }
  </style>

  <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="lbTitle">
    <div class="head">
      <div class="head-info">
        <h3 id="lbTitle"></h3>
        <p id="lbSub"></p>
      </div>
      <button class="close-btn" id="closeBtn" type="button" aria-label="Close">×</button>
    </div>

    <div class="media-stage">
      <img id="lbImg" alt="" referrerpolicy="no-referrer" />
      <video id="lbVideo" class="hidden" muted autoplay playsinline controls></video>
      <div id="lbYtHost" class="hidden" style="width:100%;height:100%;"></div>
      <button class="nav-btn nav-prev" id="prevBtn" type="button" aria-label="Previous camera">‹</button>
      <button class="nav-btn nav-next" id="nextBtn" type="button" aria-label="Next camera">›</button>
    </div>

    <div class="foot">
      <span id="lbClock">Live snapshot</span>
      <div class="foot-actions">
        <button id="lbPinBtn" class="btn" type="button">Pin</button>
        <button id="lbVideoToggle" class="btn hidden" type="button">Play Live HLS</button>
        <button id="lbGrabBtn" class="btn hidden" type="button" title="Start HLS stream, capture 1 fresh frame, and immediately stop">Grab HLS Frame</button>
        <button id="lbAutoGrabBtn" class="btn hidden" type="button" title="Capture 1 fresh HLS frame every 15s (stops stream between grabs)">Auto-Grab 15s</button>
        <button id="lbHlsBtn" class="btn hidden" type="button">Copy M3U8</button>
        <a id="lbYtLink" class="btn hidden" target="_blank" rel="noopener noreferrer">YouTube</a>
        <a id="lbMapsLink" class="btn" target="_blank" rel="noopener noreferrer">Maps</a>
        <button id="lbRefreshBtn" class="btn" type="button">Refresh</button>
      </div>
    </div>
  </div>
`;

export class CamLightbox extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(TEMPLATE.content.cloneNode(true));
    this._camera = null;
    this._timer = null;
    this._hlsHandle = null;
    this._mode = "snapshot"; // "snapshot" | "live" | "autograb"
    this._grabbing = false;

    this._title = this.shadowRoot.getElementById("lbTitle");
    this._sub = this.shadowRoot.getElementById("lbSub");
    this._img = this.shadowRoot.getElementById("lbImg");
    this._video = this.shadowRoot.getElementById("lbVideo");
    this._ytHost = this.shadowRoot.getElementById("lbYtHost");
    this._clock = this.shadowRoot.getElementById("lbClock");
    this._pinBtn = this.shadowRoot.getElementById("lbPinBtn");
    this._hlsBtn = this.shadowRoot.getElementById("lbHlsBtn");
    this._ytLink = this.shadowRoot.getElementById("lbYtLink");
    this._videoToggle = this.shadowRoot.getElementById("lbVideoToggle");
    this._grabBtn = this.shadowRoot.getElementById("lbGrabBtn");
    this._autoGrabBtn = this.shadowRoot.getElementById("lbAutoGrabBtn");
    this._mapsLink = this.shadowRoot.getElementById("lbMapsLink");

    this.addEventListener("click", (e) => {
      if (e.target === this) this.close();
    });
    this.shadowRoot.getElementById("closeBtn").addEventListener("click", () => this.close());
    this.shadowRoot.getElementById("lbRefreshBtn").addEventListener("click", () => {
      if (this._mode === "autograb") this._grabSingleFrame();
      else this._refreshSnapshot();
    });

    this.shadowRoot.getElementById("prevBtn").addEventListener("click", () => {
      this.dispatchEvent(new CustomEvent("lightbox-step", { detail: { delta: -1 }, bubbles: true, composed: true }));
    });
    this.shadowRoot.getElementById("nextBtn").addEventListener("click", () => {
      this.dispatchEvent(new CustomEvent("lightbox-step", { detail: { delta: 1 }, bubbles: true, composed: true }));
    });

    this._pinBtn.addEventListener("click", () => {
      if (!this._camera) return;
      this.dispatchEvent(
        new CustomEvent("cam-pin", { detail: { camera: this._camera }, bubbles: true, composed: true })
      );
    });

    this._hlsBtn.addEventListener("click", () => {
      if (!this._camera) return;
      this.dispatchEvent(
        new CustomEvent("cam-copy-hls", { detail: { camera: this._camera }, bubbles: true, composed: true })
      );
    });

    this._videoToggle.addEventListener("click", () => {
      this._setMode(this._mode === "live" ? "snapshot" : "live");
    });

    this._grabBtn.addEventListener("click", () => {
      if (this._mode === "live") this._setMode("snapshot");
      this._grabSingleFrame();
    });

    this._autoGrabBtn.addEventListener("click", () => {
      this._setMode(this._mode === "autograb" ? "snapshot" : "autograb");
    });
  }

  open(camera, isPinned) {
    this._stopAll();
    this._camera = camera;
    this.setAttribute("open", "");
    this._title.textContent = camera.title;
    this._sub.textContent = `${camera.area} · ${camera.source} · ${camera.lat.toFixed(5)}, ${camera.lon.toFixed(5)}`;
    this._mapsLink.href = `https://www.google.com/maps?q=${camera.lat},${camera.lon}`;

    const hasHls = Boolean(camera.streamUrl && canPlayHls());
    const hasYt = Boolean(camera.youtubeId);
    this._hlsBtn.classList.toggle("hidden", !camera.streamUrl);
    this._ytLink.classList.toggle("hidden", !hasYt);
    if (hasYt) this._ytLink.href = `https://www.youtube.com/watch?v=${encodeURIComponent(camera.youtubeId)}`;
    this._videoToggle.classList.toggle("hidden", !(hasHls || hasYt));
    this._grabBtn.classList.toggle("hidden", !hasHls);
    this._autoGrabBtn.classList.toggle("hidden", !hasHls);

    this.setPinned(isPinned);
    this._setMode(hasYt ? "live" : "snapshot");
  }

  setPinned(isPinned) {
    this._pinBtn.classList.toggle("pinned", Boolean(isPinned));
    this._pinBtn.textContent = isPinned ? "Pinned ★" : "Pin to Wall";
  }

  close() {
    this._stopAll();
    this.removeAttribute("open");
  }

  _stopAll() {
    clearInterval(this._timer);
    this._timer = null;
    if (this._hlsHandle) {
      this._hlsHandle.stop();
      this._hlsHandle = null;
    }
    if (this._ytHost) {
      this._ytHost.innerHTML = "";
      this._ytHost.classList.add("hidden");
    }
  }

  _setMode(mode) {
    this._stopAll();
    this._mode = mode;
    const isYt = Boolean(this._camera?.youtubeId);

    this._videoToggle.classList.toggle("active", mode === "live");
    this._videoToggle.textContent =
      mode === "live"
        ? isYt ? "Stop YouTube" : "Stop Live HLS"
        : isYt ? "Play YouTube Live" : "Play Live HLS";
    this._autoGrabBtn.classList.toggle("active", mode === "autograb");
    this._autoGrabBtn.textContent = mode === "autograb" ? "Stop Auto-Grab" : "Auto-Grab 15s";

    if (mode === "live" && isYt) {
      this._img.classList.add("hidden");
      this._video.classList.add("hidden");
      this._ytHost.classList.remove("hidden");
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(this._camera.youtubeId)}?autoplay=1&mute=1&rel=0`;
      iframe.title = this._camera.title;
      iframe.allow = "autoplay; encrypted-media; picture-in-picture";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      this._ytHost.appendChild(iframe);
      this._clock.textContent = "YouTube Live stream active";
    } else if (mode === "live" && this._camera?.streamUrl) {
      this._img.classList.add("hidden");
      this._video.classList.remove("hidden");
      this._clock.textContent = "Live HLS stream active (click Stop to pause bandwidth)";
      this._hlsHandle = attachLiveVideo(this._video, this._camera.streamUrl, {
        onError: () => {
          this._clock.textContent = "HLS stream error — switched back to snapshot";
          this._setMode("snapshot");
        },
      });
    } else if (mode === "autograb" && this._camera?.streamUrl) {
      this._video.classList.add("hidden");
      this._img.classList.remove("hidden");
      this._grabSingleFrame();
      this._timer = setInterval(() => this._grabSingleFrame(), 15000);
    } else {
      this._video.classList.add("hidden");
      this._img.classList.remove("hidden");
      this._refreshSnapshot();
      const ttl = Number(this._camera?.refreshSeconds) || 60;
      const ms = Math.max(15, Math.min(ttl, 60)) * 1000;
      this._timer = setInterval(() => this._refreshSnapshot(), ms);
    }
  }

  async _grabSingleFrame() {
    if (!this._camera?.streamUrl || this._grabbing) return;
    this._grabbing = true;
    this._grabBtn.disabled = true;
    this._clock.textContent = "Capturing 1 live frame from HLS stream…";
    try {
      const dataUrl = await grabStreamFrame(this._camera.streamUrl, 12000);
      this._img.src = dataUrl;
      this._img.alt = this._camera.title;
      const now = Date.now();
      const nextStr = new Date(now + 15000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
      this._clock.textContent =
        this._mode === "autograb"
          ? `HLS frame captured ${new Date(now).toLocaleTimeString()} · next grab ${nextStr}`
          : `HLS frame captured ${new Date(now).toLocaleTimeString()} · stream stopped`;
    } catch {
      this._clock.textContent = "HLS frame grab failed — showing snapshot";
    } finally {
      this._grabbing = false;
      this._grabBtn.disabled = false;
    }
  }

  _refreshSnapshot() {
    if (!this._camera || this._mode !== "snapshot") return;
    const sep = this._camera.imageUrl.includes("?") ? "&" : "?";
    const nextUrl = `${this._camera.imageUrl}${sep}t=${Date.now()}`;
    const pre = new Image();
    pre.referrerPolicy = "no-referrer";
    pre.onload = () => {
      this._img.src = nextUrl;
      this._img.alt = this._camera.title;
      const ttl = Number(this._camera?.refreshSeconds) || 60;
      const intervalSec = Math.max(15, Math.min(ttl, 60));
      const nextStr = new Date(Date.now() + intervalSec * 1000).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
      this._clock.textContent = `Snapshot updated ${new Date().toLocaleTimeString()} · next ${nextStr}`;
    };
    pre.src = nextUrl;
  }
}

customElements.define("cam-lightbox", CamLightbox);
