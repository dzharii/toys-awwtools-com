/**
 * A small, file://-safe deck. The index and chapter links are derived from
 * real headings. Bookmarks use stable section IDs rather than slide numbers.
 * Demonstrations have no access to editor state, storage or audio. They use
 * the production catalog and cubic paths so an example survives a redesign.
 */
(() => {
  "use strict";
  const catalog = window.RomanAtlasBuildings;
  const geometry = window.RomanAtlasLayout;
  const slides = Array.from(document.querySelectorAll("main > section"));
  const contents = document.getElementById("contents");
  const back = document.getElementById("back");
  const next = document.getElementById("next");
  const chapterBar = document.querySelector("footer nav");
  const meter = document.querySelector("progress");
  let current = 0;
  meter.max = slides.length;

  /** @param {string} tag @param {string} [label] @returns {HTMLElement} */
  function make(tag, label = "") {
    const el = document.createElement(tag);
    el.textContent = label;
    return el;
  }
  /** @param {HTMLElement} slide @returns {HTMLElement} */
  const heading = (slide) => slide.querySelector("h1,h2");

  const chapters = new Map();
  for (const [index, slide] of slides.entries()) {
    const chapter = slide.dataset.chapter;
    const link = make("a", index + 1 + ". " + heading(slide).textContent);
    link.href = "#" + slide.id;
    link.addEventListener("click", () => contents.close());
    contents.querySelector("nav").append(link);
    if (!chapters.has(chapter)) {
      const item = make("a", chapter);
      item.href = link.hash;
      chapters.set(chapter, item);
      chapterBar.append(item);
    }
  }

  /** @param {boolean} [focus] @returns {void} */
  function show(focus = true) {
    const found = slides.findIndex((slide) => "#" + slide.id === location.hash);
    current = Math.max(0, found);
    const slide = slides[current];
    for (const item of slides) item.hidden = item !== slide;
    for (const [name, a] of chapters) {
      if (name === slide.dataset.chapter)
        a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
    }
    for (const a of contents.querySelectorAll("a")) {
      if (a.hash === "#" + slide.id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    back.disabled = current === 0;
    next.textContent = current === slides.length - 1 ? "Restart" : "Next";
    meter.value = current + 1;
    document.getElementById("page").textContent =
      meter.value + " / " + meter.max;
    document.title = heading(slide).textContent + " | Roman Atlas";
    if (focus) heading(slide).focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  /** @param {number} index @returns {void} */
  function go(index) {
    if (slides[index]) location.hash = slides[index].id;
  }
  document
    .getElementById("outline")
    .addEventListener("click", () => contents.showModal());
  back.addEventListener("click", () => go(current - 1));
  next.addEventListener("click", () => go((current + 1) % slides.length));
  window.addEventListener("hashchange", () => show());
  document.addEventListener("keydown", (event) => {
    // Inputs keep caret navigation. A long code line needs its own arrows.
    if (
      contents.open ||
      event.isComposing ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.target.closest?.("input,textarea,pre,select,[contenteditable]")
    )
      return;
    const steps = {
      ArrowLeft: current - 1,
      ArrowRight: current + 1,
      Home: 0,
      End: slides.length - 1,
    };
    if (Object.hasOwn(steps, event.key)) {
      event.preventDefault();
      go(steps[event.key]);
    }
  });
  show(false);

  /** Bind a small group of mutually exclusive preview buttons.
   * @param {string} selector
   * @param {(button:HTMLButtonElement)=>void} update
   * @returns {void}
   */
  function options(selector, update) {
    const buttons = Array.from(document.querySelectorAll(selector));
    for (const button of buttons)
      button.addEventListener("click", () => {
        for (const other of buttons)
          other.setAttribute("aria-pressed", String(button === other));
        update(button);
      });
    update(
      buttons.find((b) => b.getAttribute("aria-pressed") === "true") ||
        buttons[0],
    );
  }
  options(".sources button", (button) => {
    for (const list of document.querySelectorAll(".source-list"))
      list.hidden = list.id !== button.getAttribute("aria-controls");
  });

  // Local coordinates below describe small explanatory drawings, never
  // author positions. Only the actual map computes seats and collision boxes.
  const width = 660,
    height = 490,
    ns = "http://www.w3.org/2000/svg";
  /** @param {string} scene @returns {HTMLElement} */
  const figure = (scene) =>
    document.querySelector('figure[data-scene="' + scene + '"]');
  /** @param {string} scene @returns {HTMLElement} */
  function sheet(scene) {
    const map = figure(scene).querySelector(".map");
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("aria-hidden", "true");
    map.replaceChildren(svg);
    return map;
  }
  /** @param {HTMLElement} map @param {HTMLElement} el @param {AtlasPoint} at @param {number} [size] @returns {void} */
  function position(map, el, at, size) {
    el.style.left = (100 * at.x) / width + "%";
    el.style.top = (100 * at.y) / height + "%";
    if (size) el.style.width = (100 * size) / width + "%";
    map.append(el);
  }
  /** @param {string} id @returns {HTMLImageElement} */
  function art(id) {
    const img = new Image();
    img.alt = "";
    img.src = "art/" + id + ".webp";
    return img;
  }
  /** @param {HTMLElement} map @param {string} id @param {string} text @param {number} x @param {number} y @param {number} [size] @returns {AtlasPoint} */
  function stop(map, id, text, x, y, size = 150) {
    const el = make("div");
    el.className = "stop";
    el.append(art(id));
    if (text) el.append(make("b", text));
    position(map, el, { x, y }, size);
    return { x, y };
  }
  /** @param {HTMLElement} map @param {string} text @param {number} x @param {number} y @param {string} [color] @returns {AtlasPoint} */
  function ribbon(map, text, x, y, color = "jade") {
    const el = make("span", text);
    el.className = "ribbon";
    el.style.setProperty("--dye", geometry.pigment(color));
    position(map, el, { x, y });
    return { x, y };
  }
  /** @param {HTMLElement} map @param {AtlasPoint} a @param {AtlasPoint} b @param {string} [color] @param {string} [bend] @returns {AtlasSegment} */
  function road(map, a, b, color = "jade", bend = "auto") {
    const route = geometry.segment(a, { ...b, branch: "right" }, bend);
    // Use the reader's layered ink and dashed paving at diagram scale.
    for (const [ink, size] of [
      ["#b69b74", 7],
      ["#fffdf6", 5],
      [geometry.pigment(color), 3.7],
      ["#fffadc", 1.3],
    ]) {
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", route.path);
      path.setAttribute("stroke", ink);
      path.setAttribute("stroke-width", size);
      path.setAttribute("fill", "none");
      if (size === 1.3) path.setAttribute("stroke-dasharray", "3 5");
      map.querySelector("svg").append(path);
    }
    return route;
  }

  /** @param {string} scene @returns {void} */
  function whole(scene) {
    const map = sheet(scene),
      hero = scene === "cover";
    // Keep the second view faithful to the editor's two top quarters.
    // The port has a left branch. The mill has a right one.
    const center = stop(
      map,
      "forum",
      hero ? "" : "Feed the city",
      330,
      hero ? 215 : 344,
      hero ? 254 : 210,
    );
    const port = stop(
      map,
      "harbor",
      hero ? "Harbor" : "Unload the ship",
      hero ? 103 : 209,
      hero ? 113 : 79,
      hero ? 163 : 133,
    );
    const store = stop(
      map,
      "granary",
      hero ? "Granary" : "Keep it dry",
      hero ? 102 : 72,
      hero ? 373 : 205,
      hero ? 146 : 119,
    );
    const mill = stop(
      map,
      "mill",
      hero ? "Mill" : "Grind the grain",
      hero ? 557 : 453,
      hero ? 109 : 79,
      hero ? 150 : 133,
    );
    const bakery = stop(
      map,
      "bakery",
      hero ? "Bakery" : "Light the ovens",
      hero ? 558 : 586,
      hero ? 369 : 205,
      hero ? 152 : 119,
    );
    const left = ribbon(
      map,
      "Bring in grain",
      hero ? 164 : 135,
      hero ? 264 : 331,
    );
    const right = ribbon(
      map,
      "Bake bread",
      hero ? 496 : 525,
      hero ? 253 : 331,
      "blue",
    );
    road(map, center, left);
    road(map, left, port);
    road(map, port, store, "jade", hero ? "right" : "auto");
    road(map, center, right, "blue");
    road(map, right, mill, "blue");
    road(map, mill, bakery, "blue", hero ? "left" : "auto");
  }
  whole("cover");
  whole("whole");
  /** @param {string} scene @param {string} label @param {boolean} [release] @returns {void} */
  function single(scene, label, release = false) {
    const map = sheet(scene),
      initial = scene === "start";
    const city = stop(
      map,
      "forum",
      initial ? "Start here" : release ? "Ship the update" : "Feed the city",
      490,
      287,
      273,
    );
    const port = stop(
      map,
      "harbor",
      initial
        ? "Pilot Harbor"
        : release
          ? "Import the data"
          : "Unload the ship",
      154,
      129,
      226,
    );
    const hub = ribbon(map, label || "Road 1", 208, 316);
    road(map, city, hub);
    road(map, hub, port);
  }
  single("start", "First road");
  options("[data-topic]", (button) => {
    const release = button.dataset.topic === "release";
    single("idea", release ? "Prepare the data" : "Bring in grain", release);
  });
  const input = document.getElementById("rename");
  single("rename", input.value);
  input.addEventListener(
    "input",
    () =>
      (figure("rename").querySelector(".ribbon").textContent =
        input.value.trim() || "Road 1"),
  );

  const query = document.getElementById("query");
  /** @returns {void} */
  function search() {
    const results = document.getElementById("hits");
    results.replaceChildren();
    for (const { entry } of catalog.search(query.value).slice(0, 3)) {
      const item = make("article");
      item.append(
        art(entry.id),
        make("b", entry.name),
        make("span", entry.idea),
      );
      results.append(item);
    }
    if (!results.children.length)
      results.append(
        make("p", "No matches. Try a shorter phrase or choose a suggestion."),
      );
  }
  query.addEventListener("input", search);
  for (const button of document.querySelectorAll(".suggest button"))
    button.addEventListener("click", () => {
      query.value = button.textContent;
      search();
    });
  search();
  for (const answer of document.querySelectorAll("[data-reply]"))
    answer.addEventListener("click", () => {
      document.getElementById("feedback").textContent = answer.dataset.reply;
    });

  /** @returns {void} */
  function fork() {
    const map = sheet("fork");
    const hub = stop(map, "loop", "Circular Road", 315, 227, 155);
    road(map, stop(map, "harbor", "Harbor", 87, 227, 139), hub);
    const status = figure("fork").querySelector("figcaption");
    status.textContent = "Choose an open side of the junction.";
    for (const [side, id, name, x, y] of [
      ["above", "granary", "Store", 305, 58],
      ["right", "mill", "Grind", 552, 174],
      ["below", "bakery", "Bake", 365, 395],
    ]) {
      const add = make("button", "+");
      add.className = "port";
      add.setAttribute("aria-label", "Add " + name + " " + side);
      position(map, add, { x, y });
      add.addEventListener("click", () => {
        add.remove();
        road(map, hub, stop(map, id, name, x, y, 112));
        const left = map.querySelectorAll("button");
        status.textContent = left.length
          ? name + " added. Open sides remaining: " + left.length + "."
          : "All three open sides are connected.";
        (left[0] || document.getElementById("clear-fork")).focus({
          preventScroll: true,
        });
      });
    }
  }
  fork();
  document.getElementById("clear-fork").addEventListener("click", fork);
  const junction = sheet("junction");
  const sort = ribbon(junction, "Sort the grain", 305, 231);
  road(junction, stop(junction, "harbor", "Unload", 108, 227, 188), sort);
  road(junction, sort, stop(junction, "granary", "Store", 502, 104, 174));
  road(junction, sort, stop(junction, "mill", "Grind", 527, 349, 176));

  options("[data-gap]", (button) => {
    const map = sheet("space"),
      key = button.dataset.gap,
      scale = geometry.spacings[key];
    const x = 77 + scale * 162;
    const first = stop(map, "harbor", "Harbor", 77, 163, 142);
    const next = stop(map, "granary", "Granary", x, 300, 138);
    road(map, first, next);
    road(map, next, stop(map, "mill", "Mill", x + 162, 163, 140));
    figure("space").querySelector("figcaption").textContent =
      scale + "× the usual forward step from Harbor to Granary.";
  });
  let swapped = false;
  /** @returns {void} */
  function swap() {
    const map = sheet("swap");
    const first = stop(
      map,
      "mill",
      "Grind the grain",
      swapped ? 514 : 142,
      swapped ? 126 : 278,
      210,
    );
    const other = stop(
      map,
      "bakery",
      "Light the ovens",
      swapped ? 142 : 514,
      swapped ? 278 : 126,
      210,
    );
    road(map, first, other, "blue");
    figure("swap").querySelector("figcaption").textContent =
      (swapped ? "Bakery" : "Mill") +
      " on the left. Each story stays with its picture.";
  }
  swap();
  document.getElementById("swap").addEventListener("click", () => {
    swapped = !swapped;
    swap();
  });
  options("[data-source]", (button) => {
    const map = sheet("origin");
    const mill = stop(map, "mill", "Mill", 123, 112, 165);
    const store = stop(map, "granary", "Granary", 125, 341, 168);
    const bakery = stop(map, "bakery", "Bakery", 515, 231, 217);
    const flour = button.dataset.source === "mill";
    road(map, flour ? mill : store, bakery, "blue");
    figure("origin").querySelector("figcaption").textContent = flour
      ? "The bakery receives flour from the mill."
      : "A direct delivery from the granary skips the mill.";
  });
  options("[data-bend]", (button) => {
    const map = sheet("curve");
    const path = road(
      map,
      stop(map, "mill", "Mill", 100, 271, 180),
      stop(map, "bakery", "Bakery", 555, 162, 181),
      "blue",
      button.dataset.bend,
    );
    const bridge = art("stone-bridge");
    bridge.className = "cross";
    bridge.alt = "Stone bridge at the curve midpoint";
    position(map, bridge, geometry.sample(path, 0.5), 108);
  });

  options("[data-layout]", (button) => {
    const map = sheet("layout");
    const legs = [
      ["harbor", "Unload", "jade"],
      ["granary", "Store", "blue"],
      ["mill", "Grind", "plum"],
      ["bakery", "Bake", "red"],
    ];
    if (button.dataset.layout === "classic") {
      const center = stop(map, "forum", "Goal", 330, 222, 202);
      for (const [i, [id, text, color]] of legs.entries()) {
        road(
          map,
          center,
          stop(map, id, text, i % 2 ? 548 : 112, i < 2 ? 100 : 370, 151),
          color,
        );
      }
    } else {
      let prior = stop(map, "forum", "Goal", 102, 120, 170);
      for (const [i, [id, text, color]] of legs.entries()) {
        const [x, y] = [
          [330, 85],
          [548, 137],
          [506, 363],
          [257, 326],
        ][i];
        const here = stop(map, id, i + 1 + ". " + text, x, y, 146);
        road(map, prior, here, color);
        prior = here;
      }
    }
  });

  const badge = document.getElementById("badge");
  badge.addEventListener("click", () => {
    const scene = figure("status");
    const hidden = scene.querySelector(".seal-scene").classList.toggle("bare");
    badge.setAttribute("aria-pressed", String(!hidden));
    badge.textContent = hidden ? "Show signs" : "Hide signs";
    scene.querySelector("figcaption").textContent = hidden
      ? "The Granary"
      : "Dock crew · Grain inspected";
  });

  // Match the order authored in library.html, including the damaged stages.
  const stages = [
    "plot",
    "foundation",
    "small",
    "active",
    "expanded",
    "neglected",
    "fire",
    "ruins",
    "restored",
  ];
  let stageIndex = 0;
  /** @param {number} delta @returns {void} */
  function stage(delta) {
    stageIndex = (stageIndex + delta + stages.length) % stages.length;
    const src = "library-" + stages[stageIndex] + ".webp";
    const scene = figure("stages");
    const img = scene.querySelector("img");
    img.src = "art/" + src;
    img.alt = catalog.find(src).name;
    scene.querySelector("h3").textContent = img.alt;
    document.getElementById("stage-count").textContent =
      stageIndex + 1 + " / " + stages.length;
  }
  document
    .getElementById("next-stage")
    .addEventListener("click", () => stage(1));
  document
    .getElementById("prior-stage")
    .addEventListener("click", () => stage(-1));

  options("[data-flow]", (button) => {
    const map = sheet("traffic");
    const path = road(
      map,
      stop(map, "mill", "Mill", 108, 222, 198),
      stop(map, "bakery", "Bakery", 552, 221, 193),
      "blue",
    );
    if (button.dataset.flow === "none") return;
    const cart = art("travelers/merchant");
    const reverse = button.dataset.flow === "reverse";
    cart.className = reverse ? "caravan reverse" : "caravan";
    cart.alt = reverse ? "Returning to the mill" : "Delivering to the bakery";
    const here = geometry.sample(path, 0.5);
    position(map, cart, { x: here.x, y: here.y - 34 }, 118);
  });
  options("[data-face]", (button) => {
    figure("type").querySelector(".specimen").dataset.face =
      button.dataset.face;
  });

  const release = sheet("release");
  const ship = stop(release, "forum", "Ship the update", 136, 226, 212);
  const test = stop(release, "workshop", "Run a trial", 353, 98, 160);
  const approval = stop(release, "senate", "Decide", 364, 363, 159);
  const notice = stop(release, "bell", "Tell the team", 547, 209, 157);
  road(release, ship, test);
  road(release, ship, approval, "blue");
  road(release, approval, notice, "blue");
})();
