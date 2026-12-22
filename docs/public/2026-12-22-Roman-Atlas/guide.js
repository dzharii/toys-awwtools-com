/* The guide is a separate page. The map has no dependency on this script.
 * All examples remain readable when scripting or clipboard access is off. */
(() => {
  "use strict";
  /** @param {string} id @returns {HTMLElement} */
  const select = (id) => document.getElementById(id);
  const building = select("building");
  const heading = select("heading");
  const story = select("story");
  const code = document.querySelector("#place pre code");
  const catalog = window.RomanAtlasBuildings;
  const search = select("purpose");
  const matches = select("matches");
  const status = select("match-count");
  const use = select("use");

  // The catalog and the on-map directory share a ranking function. Keep a
  // native selector as a second, keyboard-friendly way to explore the art.
  const params = new URLSearchParams(location.search);
  const pageSize = 6;
  let results = [],
    page = 0,
    chosen = null;
  const edited = new Set();
  const insert = select("insert-example");

  /** @param {string} value @returns {void} */
  function runQuery(value) {
    search.value = value;
    applySearch();
    search.focus({ preventScroll: true });
    search.select();
    select("finder").scrollIntoView({ block: "start" });
  }

  /** @returns {void} */
  function renderPage() {
    matches.replaceChildren();
    const q = search.value.trim();
    const start = page * pageSize;
    const count = results.length;
    const last = Math.min(count, start + pageSize);
    status.textContent = !q
      ? count + " landmarks. Browse by family below."
      : !count
        ? "No matches. Try fewer words. Your last selection is still below."
        : count +
          (count === 1 ? " match" : " matches") +
          " out of " +
          catalog.entries.length +
          " landmarks";
    select("clear-query").hidden = !q;
    select("pages").hidden = !q || count <= pageSize;
    select("earlier").disabled = !page;
    select("later").disabled = last >= count;
    select("page-number").textContent =
      start + 1 + " to " + last + " of " + count;
    if (!q) return;
    for (const { entry } of results.slice(start, last)) {
      const choice = document.createElement("button");
      choice.type = "button";
      choice.dataset.building = entry.id;
      choice.title = entry.purpose;
      choice.setAttribute("aria-pressed", String(entry.id === building.value));
      const art = document.createElement("img");
      art.src = "art/" + entry.id + ".webp";
      art.alt = "";
      const idea = document.createElement("small");
      idea.textContent = entry.idea;
      choice.append(art, entry.name, idea);
      choice.addEventListener("click", () => {
        building.value = entry.id;
        updateExample();
        inspect();
      });
      matches.append(choice);
    }
  }

  /** @returns {void} */
  function inspect() {
    select("analogy").focus({ preventScroll: true });
    select("analogy").scrollIntoView({ block: "nearest" });
  }

  /** @returns {void} */
  function applySearch() {
    const q = search.value.trim();
    results = catalog.search(q);
    page = 0;
    if (results.length) {
      const before = building.value;
      building.replaceChildren();
      const families = new Map();
      for (const { entry } of results) {
        if (!q && !families.has(entry.family)) {
          const group = document.createElement("optgroup");
          group.label = entry.family;
          building.append(group);
          families.set(entry.family, group);
        }
        (q ? building : families.get(entry.family)).append(
          new Option(entry.name, entry.id),
        );
      }
      building.value = q ? results[0].entry.id : before || results[0].entry.id;
      updateExample();
    }
    renderPage();
  }

  /** @param {AtlasArt} entry @returns {void} */
  function describe(entry) {
    chosen = entry;
    use.textContent = entry.purpose;
    select("chosen").textContent = entry.name;
    select("idea").textContent = entry.idea;
    use.hidden = entry.idea === entry.purpose;
    select("situation").textContent = entry.example;
    select("profile").textContent = entry.sound;
    const tags = select("associations");
    tags.replaceChildren();
    for (const tag of entry.tags) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = tag;
      b.addEventListener("click", () => runQuery(tag));
      tags.append(b);
    }
    // Keep large records compact. Hidden tags are still indexed.
    if (entry.tags.length > 10) {
      const extra = Array.from(tags.children).slice(8);
      const toggle = document.createElement("button");
      toggle.type = "button";
      /** @param {boolean} open @returns {void} */
      const reveal = (open) => {
        for (const b of extra) b.hidden = !open;
        toggle.setAttribute("aria-expanded", String(open));
        toggle.textContent = open
          ? "Show fewer"
          : "Show " + extra.length + " more";
      };
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        reveal(open);
        if (open) extra[0].focus();
      });
      reveal(false);
      tags.append(toggle);
    }
    // Leave the original shipbuilding tutorial intact until the first
    // selection. Preserve each edited field independently during browsing.
    if (search.value.trim() || params.has("art") || heading.dataset.started) {
      if (!edited.has(heading))
        heading.value = entry.idea.slice(0, heading.maxLength);
      if (!edited.has(story)) story.value = entry.example || entry.purpose;
    }
    heading.dataset.started = "yes";
    insert.hidden = !edited.size && !insert.draft;
  }

  // Treat input as plain text, even if it looks like markup. Never execute
  // the snippet. Escape it for the HTML document it will be pasted into.
  /** @param {string} text @returns {string} */
  const escapeHTML = (text) =>
    text
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");

  /** @returns {void} */
  function updateExample() {
    const path = "art/" + building.value + ".webp";
    const entry = catalog.find(path);
    if (chosen !== entry) describe(entry);
    const name = entry.name;
    const label = heading.value.trim() || name;
    select("icon").src = path;
    for (const button of matches.children) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.building === building.value),
      );
    }
    select("caption").textContent = label === name ? "" : name;
    select("preview").textContent = label;
    code.textContent = [
      '<atlas-place name="' +
        escapeHTML(name) +
        '" heading="' +
        escapeHTML(label) +
        '"',
      '    src="' + path + '">',
      "  <p>" + escapeHTML(story.value.trim()) + "</p>",
      "</atlas-place>",
    ].join("\n");
  }

  for (const field of [heading, story])
    field.addEventListener("input", () => {
      edited.add(field);
      insert.hidden = false;
      updateExample();
    });
  insert.addEventListener("click", () => {
    // Replacing a draft should be explicit and reversible.
    if (insert.draft) {
      [heading.value, story.value] = insert.draft;
      edited.add(heading);
      edited.add(story);
      insert.draft = null;
      insert.textContent = "Use this example";
    } else {
      insert.draft = [heading.value, story.value];
      edited.clear();
      heading.value = chosen.idea.slice(0, heading.maxLength);
      story.value = chosen.example || chosen.purpose;
      insert.textContent = "Restore my draft";
    }
    updateExample();
  });
  building.addEventListener("change", () => {
    if (search.value.trim() && results.length) {
      page = Math.floor(building.selectedIndex / pageSize);
      renderPage();
    }
    updateExample();
  });
  search.addEventListener("input", applySearch);
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && results.length && !event.isComposing)
      inspect();
  });
  for (const button of select("try-ideas").children)
    button.addEventListener("click", () => runQuery(button.textContent));
  select("clear-query").addEventListener("click", () => runQuery(""));
  for (const [key, delta] of [
    ["earlier", -1],
    ["later", 1],
  ]) {
    select(key).addEventListener("click", () => {
      page += delta;
      renderPage();
      matches.firstElementChild?.focus();
    });
  }

  // Only treat deep-link parameters as plain text or an exact catalog ID.
  const selected = catalog.entries.find((e) => e.id === params.get("art"));
  if (!selected) search.value = params.get("idea") || "";
  applySearch();
  if (selected) {
    building.value = selected.id;
    updateExample();
  }

  // File URLs and embedded browsers may restrict the async Clipboard API.
  // Select the exact text for manual copying in that case.
  for (const sample of document.querySelectorAll(".sample")) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Copy code";
    button.setAttribute("aria-live", "polite");
    const target = sample.querySelector("code");
    let feedback;
    button.addEventListener("click", async () => {
      clearTimeout(feedback);
      try {
        await navigator.clipboard.writeText(target.textContent);
        button.textContent = "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(target);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = /Mac|iPhone|iPad/.test(navigator.platform)
          ? "Press Cmd+C"
          : "Press Ctrl+C";
      }
      feedback = setTimeout(() => {
        button.textContent = "Copy code";
      }, 3200);
    });
    sample.querySelector(".bar").append(button);
  }
})();

// The guide uses the public catalog, so a new assignment cannot make the
// displayed profile list disagree with a map. No live AudioContext here.
(() => {
  const provider = window.RomanSynthProvider;
  const catalog = window.RomanAtlasBuildings;
  /** @param {string} id @returns {HTMLElement} */
  const el = (id) => document.getElementById(id);
  for (const profile of catalog.profiles) {
    const code = document.createElement("code");
    code.textContent = profile;
    el("sound-keys").append(code);
  }
  for (const key of provider.profiles.filter(
    (k) => !catalog.profiles.includes(k),
  )) {
    const figure = document.createElement("figure");
    const image = document.createElement("img"),
      name = document.createElement("figcaption");
    image.alt = "";
    image.loading = "lazy";
    image.src = "art/travelers/" + key + ".webp";
    name.textContent = key;
    figure.append(image, name);
    el("procession").append(figure);
  }
  // Render through the real spatial strip, not just a mock oscillator.
  // One offline context per instrument bounds the resident audio graph.
  // One longer pass also verifies the reader gate after the reverb return.
  /**
   * @param {string} profile
   * @param {number} position
   * @param {boolean} fade
   * @returns {Promise<number>}
   */
  async function measure(profile, position, fade) {
    const rate = 44100,
      duration = fade ? 6.5 : 1.35;
    const Offline =
      window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ctx = new Offline(2, Math.floor(rate * duration), rate);
    const synth = new provider();
    const bus = ctx.createGain(),
      room = fade ? synth.createRoom(ctx) : null;
    if (room) room.connect(bus);
    const pair = new window.RomanAudio.Pair(ctx, synth, bus, room);
    const gate = ctx.createGain();
    const level = new window.RomanAudio.Envelope(gate.gain, 1, 0);
    bus.connect(gate).connect(ctx.destination);
    if (fade) level.ramp(0, 1, 5);
    const seed =
      catalog.entries.find((e) => e.sound === profile)?.seedParams ||
      catalog.seedFor(profile, profile);
    pair.update(
      [
        {
          id: profile,
          profile,
          seed,
          focus: false,
          gain: 1,
          pan: position,
          proximity: 1,
        },
      ],
      0,
    );
    pair.slots[0].voice.scheduleThrough(duration);
    const rendered = await ctx.startRendering();
    let peak = 0;
    const energy = [0, 0];
    for (let c = 0; c < 2; c++) {
      const data = rendered.getChannelData(c);
      for (let i = 0; i < data.length; i++) {
        const magnitude = Math.abs(data[i]);
        if (
          !Number.isFinite(magnitude) ||
          (fade && i > rate * 6.02 && magnitude !== 0)
        )
          throw Error("Unexpected output on " + profile);
        if (i > rate * 0.45 && i < rate * 1.31)
          energy[c] += magnitude * magnitude;
        peak = Math.max(peak, magnitude);
      }
    }
    pair.reset();
    synth.dispose();
    if (energy[position < 0 ? 0 : 1] <= energy[position < 0 ? 1 : 0])
      throw Error("Stereo placement failed on " + profile);
    if (peak < 0.001 || peak >= 1)
      throw Error(
        "Check the level of " + profile + " (" + peak.toFixed(4) + ")",
      );
    return peak;
  }
  const button = el("render-check"),
    result = el("render-result");
  button.addEventListener("click", async () => {
    button.disabled = true;
    result.textContent = "Rendering into memory…";
    try {
      let count = 0,
        peak = 0;
      for (const key of provider.profiles) {
        peak = Math.max(
          peak,
          await measure(key, count % 2 ? -0.6 : 0.6, key === "stone-hall"),
        );
        count++;
      }
      result.textContent =
        count +
        " instruments passed. Both stereo directions worked. The five-second fade reached silence. Highest individual peak " +
        (20 * Math.log10(peak)).toFixed(1) +
        " dBFS.";
    } catch (err) {
      result.textContent = "Sound check could not finish. " + err.message;
    } finally {
      button.disabled = false;
    }
  });
})();
