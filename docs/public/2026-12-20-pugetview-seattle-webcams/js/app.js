import "./components/cam-card.js";
import "./components/geo-map.js";
import "./components/cam-lightbox.js";
import "./components/wa-weather-bar.js";

const SCROLL_DEBOUNCE_MS = 450;
const STAGGER_MS = 110;
const SCHEDULER_TICK_MS = 5000;

const state = {
  bands: [],
  cameras: [],
  filtered: [],
  view: "geo", // "geo" | "map" | "pinned"
  scope: "featured", // "featured" | "all"
  category: "all",
  query: "",
  cols: 4,
  refreshPolicy: "auto", // "auto" | "30" | "60" | "120" | "300" | "0"
  pinnedIds: new Set(),
  schedulerTimer: null,
  activeLightboxId: null,
  isScrolling: false,
  scrollDebounceTimer: null,
  staggerTimers: [],
};

const inViewCards = new Set();

const viewportObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        inViewCards.add(entry.target);
      } else {
        inViewCards.delete(entry.target);
        if (typeof entry.target.stopLiveVideo === "function") {
          entry.target.stopLiveVideo();
        }
      }
    }
    // If not actively scrolling, gracefully catch up any newly visible overdue cards
    if (!state.isScrolling && !document.hidden) {
      scheduleStaggeredRefresh(getOverdueInViewCards());
    }
  },
  { rootMargin: "120px 0px", threshold: 0.01 }
);

const els = {
  searchInput: document.getElementById("searchInput"),
  categoryFilters: document.getElementById("categoryFilters"),
  scopeToggleBtn: document.getElementById("scopeToggleBtn"),
  scopeLabel: document.getElementById("scopeLabel"),
  colsSlider: document.getElementById("colsSlider"),
  colsOut: document.getElementById("colsOut"),
  refreshSelect: document.getElementById("refreshSelect"),
  refreshNowBtn: document.getElementById("refreshNowBtn"),
  exportM3uBtn: document.getElementById("exportM3uBtn"),
  compassStrip: document.getElementById("compassStrip"),
  compassLinks: document.getElementById("compassLinks"),
  pinnedBadge: document.getElementById("pinnedBadge"),
  pinnedTray: document.getElementById("pinnedTray"),
  pinnedTrayCount: document.getElementById("pinnedTrayCount"),
  pinnedTrayGrid: document.getElementById("pinnedTrayGrid"),
  copyShareUrlBtn: document.getElementById("copyShareUrlBtn"),
  clearPinnedBtn: document.getElementById("clearPinnedBtn"),
  mapSection: document.getElementById("mapSection"),
  geoMap: document.getElementById("geoMap"),
  mainContent: document.getElementById("mainContent"),
  bandsContainer: document.getElementById("bandsContainer"),
  loadingState: document.getElementById("loadingState"),
  emptyState: document.getElementById("emptyState"),
  resetFiltersBtn: document.getElementById("resetFiltersBtn"),
  lightbox: document.getElementById("camLightbox"),
  toast: document.getElementById("toast"),
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2600);
}

function clearStaggerTimers() {
  for (const id of state.staggerTimers) clearTimeout(id);
  state.staggerTimers = [];
}

function getOverdueInViewCards() {
  const now = Date.now();
  const overdue = [];
  for (const card of inViewCards) {
    if (!card.isConnected) {
      inViewCards.delete(card);
      continue;
    }
    if (card.isOverdue(now)) overdue.push(card);
  }
  return overdue;
}

function scheduleStaggeredRefresh(cards) {
  if (!cards.length || state.isScrolling || document.hidden) return;
  clearStaggerTimers();
  cards.forEach((card, i) => {
    const t = setTimeout(() => {
      if (state.isScrolling || document.hidden || !card.isConnected) return;
      if (!inViewCards.has(card)) return;
      card.refresh(false);
    }, i * STAGGER_MS);
    state.staggerTimers.push(t);
  });
}

function observeCard(card) {
  card.setRefreshPolicy(state.refreshPolicy);
  viewportObserver.observe(card);
}

function resetObservedCards() {
  clearStaggerTimers();
  viewportObserver.disconnect();
  inViewCards.clear();
}

function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  const view = params.get("view");
  if (view === "geo" || view === "map" || view === "pinned") state.view = view;
  const scope = params.get("scope");
  if (scope === "featured" || scope === "all") state.scope = scope;
  const cat = params.get("cat");
  if (cat) state.category = cat;
  const q = params.get("q");
  if (q) state.query = q;
  const cols = Number(params.get("cols"));
  if (cols >= 2 && cols <= 6) state.cols = cols;

  const hash = window.location.hash.replace(/^#/, "").trim();
  if (hash) {
    hash
      .split(",")
      .map((s) => decodeURIComponent(s.trim()))
      .filter(Boolean)
      .forEach((id) => state.pinnedIds.add(id));
  }
}

function syncUrlState() {
  const url = new URL(window.location.href);
  if (state.view === "geo") url.searchParams.delete("view");
  else url.searchParams.set("view", state.view);

  if (state.scope === "featured") url.searchParams.delete("scope");
  else url.searchParams.set("scope", state.scope);

  if (state.category === "all") url.searchParams.delete("cat");
  else url.searchParams.set("cat", state.category);

  if (!state.query) url.searchParams.delete("q");
  else url.searchParams.set("q", state.query);

  if (state.cols === 4) url.searchParams.delete("cols");
  else url.searchParams.set("cols", String(state.cols));

  url.hash = state.pinnedIds.size ? "#" + [...state.pinnedIds].join(",") : "";
  window.history.replaceState(null, "", url.toString());
}

function applyCols() {
  document.documentElement.style.setProperty("--cols", String(state.cols));
  els.colsSlider.value = String(state.cols);
  els.colsOut.textContent = String(state.cols);
}

function getScopedPool() {
  if (state.scope === "all" || state.query.trim().length > 0 || state.view === "pinned") {
    return state.cameras;
  }
  return state.cameras.filter((c) => c.featured);
}

function updateCategoryCounts() {
  const pool = getScopedPool();
  const counts = { all: pool.length, street: 0, highway: 0, ferry: 0, pass: 0, scenic: 0, youtube: 0 };
  for (const c of pool) {
    if (c.category in counts) counts[c.category]++;
  }
  for (const [cat, n] of Object.entries(counts)) {
    const el = els.categoryFilters.querySelector(`[data-count="${cat}"]`);
    if (el) el.textContent = String(n);
  }
  if (els.scopeLabel) {
    els.scopeLabel.textContent =
      state.scope === "all"
        ? `All (${state.cameras.length})`
        : `Featured (${state.cameras.filter((c) => c.featured).length})`;
    els.scopeToggleBtn.classList.toggle("active", state.scope === "all");
  }
}

function computeFiltered() {
  const q = state.query.trim().toLowerCase();
  const pool = getScopedPool();
  state.filtered = pool.filter((c) => {
    if (state.category !== "all" && c.category !== state.category) return false;
    if (state.view === "pinned" && !state.pinnedIds.has(c.id)) return false;
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      c.area.toLowerCase().includes(q) ||
      c.source.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.band.toLowerCase().includes(q)
    );
  });
}

function renderCompassStrip() {
  els.compassLinks.innerHTML = "";
  const showStrip = state.view === "geo";
  els.compassStrip.classList.toggle("hidden", !showStrip);
  if (!showStrip) return;

  for (const band of state.bands) {
    const count = state.filtered.filter((c) => c.band === band.id).length;
    if (count === 0) continue;
    const a = document.createElement("a");
    a.className = "compass-link";
    a.href = `#band-${band.id}`;
    a.textContent = `${band.label} (${count})`;
    els.compassLinks.appendChild(a);
  }
}

function renderPinnedTray() {
  els.pinnedBadge.textContent = String(state.pinnedIds.size);
  const showTray = state.pinnedIds.size > 0 && state.view !== "pinned";
  els.pinnedTray.classList.toggle("hidden", !showTray);
  if (!showTray) return;

  const pinnedCams = state.cameras.filter((c) => state.pinnedIds.has(c.id));
  els.pinnedTrayCount.textContent = `(${pinnedCams.length} active)`;
  els.pinnedTrayGrid.innerHTML = "";
  for (const cam of pinnedCams) {
    const card = document.createElement("cam-card");
    card.camera = cam;
    card.pinned = true;
    els.pinnedTrayGrid.appendChild(card);
    observeCard(card);
  }
}

function renderBands() {
  els.bandsContainer.innerHTML = "";
  const isMapOnly = state.view === "map";
  els.mapSection.classList.toggle("hidden", !isMapOnly);
  if (isMapOnly) {
    els.geoMap.setData(state.filtered, state.pinnedIds);
  }

  if (state.filtered.length === 0) {
    els.emptyState.classList.remove("hidden");
    els.emptyState.querySelector("p").textContent =
      state.view === "pinned"
        ? "No pinned cameras yet. Click the ★ icon on any camera or click a pin on the Puget Map to build your Watch Wall."
        : "No cameras match your current filter.";
    return;
  }
  els.emptyState.classList.add("hidden");

  // Group filtered cameras into North -> South bands
  let bandIdx = 0;
  for (const band of state.bands) {
    const cams = state.filtered.filter((c) => c.band === band.id);
    if (cams.length === 0) continue;
    bandIdx++;

    const section = document.createElement("section");
    section.className = "geo-band";
    section.id = `band-${band.id}`;

    const header = document.createElement("div");
    header.className = "geo-band-header";
    header.innerHTML = `
      <div class="geo-band-title-wrap">
        <span class="geo-band-index">${bandIdx === 1 ? "NORTH" : bandIdx === state.bands.length ? "SOUTH" : `ZONE ${bandIdx}`}</span>
        <h2>${band.label}</h2>
        <span class="geo-band-sub">${band.subtitle} · ${cams.length} cams</span>
      </div>
      <span class="geo-axis-hint" title="Sorted left-to-right from West (Puget Sound) to East (Lake Washington / Cascades)">
        ← West · Puget Sound &nbsp;|&nbsp; East · Cascades →
      </span>
    `;

    const grid = document.createElement("div");
    grid.className = "cam-grid";
    for (const cam of cams) {
      const card = document.createElement("cam-card");
      card.camera = cam;
      card.pinned = state.pinnedIds.has(cam.id);
      grid.appendChild(card);
      observeCard(card);
    }

    section.appendChild(header);
    section.appendChild(grid);
    els.bandsContainer.appendChild(section);
  }
}

function renderAll() {
  resetObservedCards();
  updateCategoryCounts();
  computeFiltered();
  renderCompassStrip();
  renderPinnedTray();
  renderBands();
  syncUrlState();
}

function refreshInViewNow() {
  const targets = [...inViewCards].filter((c) => c.isConnected);
  if (targets.length === 0) {
    showToast("No cameras currently in view");
    return;
  }
  scheduleStaggeredRefresh(targets);
  showToast(`Refreshing ${targets.length} camera${targets.length === 1 ? "" : "s"} in view`);
}

function startScheduler() {
  clearInterval(state.schedulerTimer);
  state.schedulerTimer = setInterval(() => {
    if (state.refreshPolicy === "0" || state.isScrolling || document.hidden) return;
    const overdue = getOverdueInViewCards();
    if (overdue.length > 0) {
      scheduleStaggeredRefresh(overdue);
    }
  }, SCHEDULER_TICK_MS);
}

function togglePin(cam) {
  if (!cam) return;
  if (state.pinnedIds.has(cam.id)) {
    state.pinnedIds.delete(cam.id);
    showToast(`Unpinned ${cam.title}`);
  } else {
    state.pinnedIds.add(cam.id);
    showToast(`Pinned ${cam.title}`);
  }
  if (state.activeLightboxId === cam.id) {
    els.lightbox.setPinned(state.pinnedIds.has(cam.id));
  }
  renderAll();
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    showToast("Copy failed — check clipboard permissions");
  }
}

function exportM3U() {
  const streams = state.filtered.filter((c) => c.streamUrl);
  if (streams.length === 0) {
    showToast("No HLS stream cameras in current filter");
    return;
  }
  const lines = ["#EXTM3U"];
  for (const c of streams) {
    lines.push(`#EXTINF:0,${c.title} (${c.area})`);
    lines.push(c.streamUrl);
  }
  const blob = new Blob([lines.join("\n") + "\n"], { type: "audio/x-mpegurl" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "pugetview-seattle-cams.m3u8";
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Downloaded M3U8 playlist (${streams.length} SDOT streams)`);
}

function wireEvents() {
  // Scroll debouncing: pause refreshes while scrolling, then gracefully refresh overdue in-view cards
  window.addEventListener(
    "scroll",
    () => {
      state.isScrolling = true;
      clearStaggerTimers();
      clearTimeout(state.scrollDebounceTimer);
      state.scrollDebounceTimer = setTimeout(() => {
        state.isScrolling = false;
        if (state.refreshPolicy === "0" || document.hidden) return;
        const overdue = getOverdueInViewCards();
        if (overdue.length > 0) {
          scheduleStaggeredRefresh(overdue);
        }
      }, SCROLL_DEBOUNCE_MS);
    },
    { passive: true }
  );

  // Resume gracefully when returning to tab
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearStaggerTimers();
    } else if (state.refreshPolicy !== "0" && !state.isScrolling) {
      setTimeout(() => {
        const overdue = getOverdueInViewCards();
        if (overdue.length > 0) scheduleStaggeredRefresh(overdue);
      }, 300);
    }
  });

  // View mode tabs
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.view = btn.dataset.view;
      document.querySelectorAll(".seg-btn").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderAll();
      if (state.view === "map") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });

  // Category chips
  els.categoryFilters.addEventListener("click", (e) => {
    if (e.target.closest("#scopeToggleBtn")) {
      state.scope = state.scope === "featured" ? "all" : "featured";
      renderAll();
      showToast(
        state.scope === "all"
          ? `Showing full catalog (${state.cameras.length} cameras)`
          : "Showing curated Featured cameras"
      );
      return;
    }
    const btn = e.target.closest(".chip[data-cat]");
    if (!btn) return;
    state.category = btn.dataset.cat;
    els.categoryFilters.querySelectorAll(".chip[data-cat]").forEach((b) =>
      b.classList.toggle("active", b === btn)
    );
    renderAll();
  });

  // Search
  els.searchInput.addEventListener("input", () => {
    state.query = els.searchInput.value;
    renderAll();
  });

  // Columns slider
  els.colsSlider.addEventListener("input", () => {
    state.cols = Number(els.colsSlider.value);
    applyCols();
    syncUrlState();
  });

  // Refresh policy
  els.refreshSelect.addEventListener("change", () => {
    state.refreshPolicy = els.refreshSelect.value;
    document.querySelectorAll("cam-card").forEach((card) =>
      card.setRefreshPolicy(state.refreshPolicy)
    );
    if (state.refreshPolicy === "0") {
      clearStaggerTimers();
      showToast("Auto-refresh paused");
    } else if (state.refreshPolicy === "auto") {
      showToast("Smart cache-aware refresh enabled (in-view only)");
      scheduleStaggeredRefresh(getOverdueInViewCards());
    } else {
      showToast(`In-view refresh every ${state.refreshPolicy}s`);
      scheduleStaggeredRefresh(getOverdueInViewCards());
    }
  });

  els.refreshNowBtn.addEventListener("click", refreshInViewNow);
  els.exportM3uBtn.addEventListener("click", exportM3U);

  els.copyShareUrlBtn.addEventListener("click", () => {
    copyText(window.location.href, "Copied shareable Watch Wall URL");
  });

  els.clearPinnedBtn.addEventListener("click", () => {
    state.pinnedIds.clear();
    renderAll();
    showToast("Cleared all pinned cameras");
  });

  els.resetFiltersBtn.addEventListener("click", () => {
    state.category = "all";
    state.query = "";
    state.view = "geo";
    els.searchInput.value = "";
    document.querySelectorAll(".seg-btn").forEach((b) => {
      const active = b.dataset.view === "geo";
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    els.categoryFilters.querySelectorAll(".chip").forEach((b) =>
      b.classList.toggle("active", b.dataset.cat === "all")
    );
    renderAll();
  });

  // Custom events from Web Components
  document.addEventListener("cam-pin", (e) => togglePin(e.detail.camera));
  document.addEventListener("cam-expand", (e) => {
    const cam = e.detail.camera;
    if (!cam) return;
    state.activeLightboxId = cam.id;
    els.lightbox.open(cam, state.pinnedIds.has(cam.id));
  });
  document.addEventListener("cam-copy-hls", (e) => {
    const cam = e.detail.camera;
    if (cam?.streamUrl) copyText(cam.streamUrl, `Copied HLS URL for ${cam.title}`);
  });
  document.addEventListener("lightbox-step", (e) => {
    if (!state.activeLightboxId || state.filtered.length === 0) return;
    const idx = state.filtered.findIndex((c) => c.id === state.activeLightboxId);
    if (idx === -1) return;
    const nextIdx = (idx + e.detail.delta + state.filtered.length) % state.filtered.length;
    const nextCam = state.filtered[nextIdx];
    state.activeLightboxId = nextCam.id;
    els.lightbox.open(nextCam, state.pinnedIds.has(nextCam.id));
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    const inInput = document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "SELECT";
    if (e.key === "/" && !inInput) {
      e.preventDefault();
      els.searchInput.focus();
    } else if (e.key === "Escape" && els.lightbox.hasAttribute("open")) {
      els.lightbox.close();
      state.activeLightboxId = null;
    } else if (e.key === "ArrowLeft" && els.lightbox.hasAttribute("open")) {
      document.dispatchEvent(new CustomEvent("lightbox-step", { detail: { delta: -1 } }));
    } else if (e.key === "ArrowRight" && els.lightbox.hasAttribute("open")) {
      document.dispatchEvent(new CustomEvent("lightbox-step", { detail: { delta: 1 } }));
    } else if ((e.key === "r" || e.key === "R") && !inInput && !e.metaKey && !e.ctrlKey) {
      refreshInViewNow();
    }
  });
}

async function init() {
  readUrlState();
  applyCols();
  els.searchInput.value = state.query;

  document.querySelectorAll(".seg-btn").forEach((b) => {
    const active = b.dataset.view === state.view;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
  });
  els.categoryFilters.querySelectorAll(".chip").forEach((b) => {
    b.classList.toggle("active", b.dataset.cat === state.category);
  });

  wireEvents();

  try {
    const res = await fetch("./data/cameras.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    state.bands = data.bands || [];
    state.cameras = data.cameras || [];
    els.loadingState.classList.add("hidden");
    updateCategoryCounts();
    renderAll();
    startScheduler();
  } catch (err) {
    els.loadingState.innerHTML = `<p>Failed to load camera catalog: ${err.message}</p>`;
  }
}

init();
