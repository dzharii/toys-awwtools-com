/**
 * Roman Atlas • DOM adapter for layout.js.
 *
 * The four HTML elements are the public authoring API. Only <roman-atlas>
 * draws anything. Its children stay as the source document in light DOM.
 * The generated controls, roads and dialogs live in a separate shadow tree.
 * This lets authors edit a paragraph at runtime without touching the view.
 *
 * Classic scripts run offline. Drafts are local to authors who opt in.
 * Every instance owns its camera, observers and event listeners.
 */
/** @typedef {{capital:AtlasEntry, groups:AtlasGroup[], reader:string, winding:boolean, columns:number, audio:boolean, density:string, heading:string, subtitle:string, font:string, background:string, guide:string, companion:string, companionLabel:string}} AtlasModel */
/** @typedef {{pointerType:string, buttons:number}} AtlasPointer */
/** @typedef {Record<string,string|number|boolean>} AtlasAttributes */
/** @typedef {HTMLElement & {draftKey:string, plan:AtlasPlan, places:AtlasStop[], model:AtlasModel, refresh:()=>void, layout:()=>void}} AtlasHost */
/** @typedef {{source:HTMLElement, editing:boolean, html:()=>string, enter:(resume:boolean)=>Promise<void>, dispose:()=>void}} AtlasEditorInstance */
/** @typedef {new (app:AtlasHost,api:AtlasEditorAPI)=>AtlasEditorInstance} AtlasEditorConstructor */
(() => {
  "use strict";
  const geometry = window.RomanAtlasLayout;
  const catalog = window.RomanAtlasBuildings;
  const base = new URL(".", document.currentScript.src);
  /** @param {string} name @returns {string} */
  const file = (name) => new URL(name, base).href;
  /** @param {string} name @returns {string} */
  const art = (name) => file("art/" + name + ".webp");
  const svgNS = "http://www.w3.org/2000/svg";
  const looks = { classic: "classic", book: "book", system: "system" };
  const defaults = [
    "way-station",
    "harbor",
    "academy",
    "workshop",
    "dispatch",
    "shipyards",
    "bell",
    "senate",
    "mosaic",
    "mint",
    "gates",
    "observatory",
  ];

  // Font faces need to be registered in the owner document, not just in a
  // shadow root. One sheet serves any number of maps on the same page.
  if (!document.querySelector("link[data-roman-fonts]")) {
    const fonts = document.createElement("link");
    fonts.rel = "stylesheet";
    fonts.href = file("fonts.css");
    fonts.setAttribute("data-roman-fonts", "");
    document.head.append(fonts);
  }

  const icons = {
    sound: "M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
    muted: "M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6",
    armed: "M3 9h4l5-4v14l-5-4H3z M16 9l5 3-5 3z",
    index: "M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12",
    guide:
      "M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2Zm0 0v15",
    minus: "M5 12h14",
    plus: "M5 12h14M12 5v14",
    close: "M5 5l14 14M19 5 5 19",
    expand: "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
    reduce: "M3 9h6V3m6 0v6h6M9 21v-6H3m12 6v-6h6",
    fit: "M9 3H5a2 2 0 0 0-2 2v4m12-6h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 0 2 2h4m6 0h4a2 2 0 0 0 2-2v-4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    help: "M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.1-1.5 2.4m0 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    search: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM16 16l5 5",
  };
  /**
   * @param {string} tag
   * @param {string} [cls]
   * @param {string} [text]
   * @returns {HTMLElement}
   */
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  /** @param {string} tag @param {AtlasAttributes} attrs @returns {SVGElement} */
  function svg(tag, attrs) {
    const el = document.createElementNS(svgNS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }
  /** @param {string} name @returns {SVGElement} */
  function icon(name) {
    const el = svg("svg", {
      viewBox: "0 0 24 24",
      class: "icon",
      "aria-hidden": true,
    });
    el.append(svg("path", { d: icons[name] }));
    return el;
  }
  /**
   * @param {string} label
   * @param {() => void} action
   * @param {string} [cls]
   * @param {string} [glyph]
   * @returns {HTMLButtonElement}
   */
  function button(label, action, cls, glyph) {
    const b = node("button", cls);
    b.type = "button";
    b.setAttribute("aria-label", label);
    if (glyph) {
      b.append(icon(glyph));
      b.title = label;
    } else b.textContent = label;
    b.addEventListener("click", action);
    return b;
  }
  /**
   * @param {string} source
   * @param {string} fallback
   * @param {boolean} [lazy]
   * @returns {HTMLImageElement}
   */
  function picture(source, fallback, lazy = false) {
    const img = node("img");
    if (lazy) {
      img.loading = "lazy";
      img.decoding = "async";
    }
    img.alt = ""; // Each interactive image already has a complete button name.
    img.draggable = false;
    img.addEventListener("error", () => {
      if (img.src !== fallback) img.src = fallback;
      else img.hidden = true;
    });
    img.src = source || fallback;
    return img;
  }
  /** @param {Element} el @param {string} key @returns {string} */
  const attr = (el, key) => el.getAttribute(key)?.trim() || "";
  /** @param {string} value @param {boolean} [image] @returns {string} */
  function safeURL(value, image = false) {
    if (!value) return "";
    if (
      image &&
      /^data:image\/(?:avif|webp|png|jpeg|gif|svg\+xml)[;,]/i.test(value)
    )
      return value;
    try {
      const u = new URL(value, document.baseURI);
      if (
        ["https:", "http:"].includes(u.protocol) ||
        (u.protocol === "file:" && location.protocol === "file:") ||
        (image && u.protocol === "blob:")
      )
        return u.href;
    } catch {
      /* A typo should leave a usable default. */
    }
    return "";
  }

  // Use a small HTML vocabulary for the reader. Do not copy inline handlers,
  // arbitrary styles, IDs or event listeners into the shadow tree. The source
  // HTML itself must still be trusted, like any other HTML on your site.
  /** @param {HTMLElement} el @returns {HTMLDivElement} */
  function details(el) {
    const allowed = new Set([
      "P",
      "Q",
      "EM",
      "STRONG",
      "CODE",
      "B",
      "I",
      "A",
      "BR",
      "UL",
      "OL",
      "LI",
      "SMALL",
      "BLOCKQUOTE",
      "CITE",
      "DL",
      "DT",
      "DD",
      "H2",
      "H3",
      "H4",
      "H5",
      "H6",
      "PRE",
      "KBD",
      "MARK",
      "S",
      "SUP",
      "SUB",
      "DETAILS",
      "SUMMARY",
      "IMG",
      "FIGURE",
      "FIGCAPTION",
      "TABLE",
      "THEAD",
      "TR",
      "TH",
      "TD",
      "TBODY",
      "TFOOT",
      "CAPTION",
      "HR",
      "TIME",
      "SPAN",
      "DIV",
      "SECTION",
      "ABBR",
      "U",
    ]);
    /** @param {Node} source @returns {Node} */
    function copy(source) {
      if (source.nodeType === Node.TEXT_NODE)
        return document.createTextNode(source.data);
      if (!allowed.has(source.tagName))
        return document.createDocumentFragment();
      const n = node(source.localName);
      if (source.tagName === "IMG") {
        const src = safeURL(attr(source, "src"), true);
        if (!src) return document.createDocumentFragment();
        n.src = src;
        n.alt = attr(source, "alt");
      }
      if (source.tagName === "DETAILS") n.open = source.open;
      if (source.tagName === "ABBR") n.title = attr(source, "title");
      if (source.tagName === "A") {
        const href = safeURL(attr(source, "href"));
        if (href) {
          n.href = href;
          n.target = "_blank";
          n.rel = "noopener noreferrer";
        }
      }
      for (const child of source.childNodes) n.append(copy(child));
      return n;
    }
    const f = node("div", "prose");
    for (const child of el.childNodes) f.append(copy(child));
    return f;
  }

  /** Resolve connections by ID in a second pass. A misspelling, duplicate ID
   * or cycle would otherwise create roads with no path back to the capital.
   * @param {HTMLElement} host
   * @returns {AtlasModel}
   */
  function readAtlas(host) {
    const warnings = [];
    /** @param {HTMLElement} el @param {string} tag @returns {HTMLElement[]} */
    const children = (el, tag) =>
      Array.from(el.children).filter((n) => n.localName === tag);
    const capitals = children(host, "atlas-capital");
    if (capitals.length !== 1)
      throw Error(
        "Add exactly one <atlas-capital> directly inside <roman-atlas>.",
      );
    let counter = 0;
    // Overlay names are local catalog keys. Unknown keys never trigger a
    // request for an unintended URL. A missing overlay keeps the place usable.
    /** @param {HTMLElement} el @param {string} key @returns {AtlasArt|null} */
    const lookup = (el, key) => {
      const id = attr(el, key);
      if (!id) return null;
      const item = catalog?.find(id + ".webp");
      if (!item || id !== item.id) {
        warnings.push("Unknown " + key + ' "' + id + '". Check buildings.js.');
        return null;
      }
      return item;
    };
    /** @param {HTMLElement} el @returns {string} */
    const direction = (el) => {
      const value = attr(el, "direction");
      if (!value || ["both", "forward", "reverse", "none"].includes(value))
        return value;
      warnings.push(
        'Unknown direction "' + value + '". Using the inherited direction.',
      );
      return "";
    };
    // Never treat an unrecognized profile key as a relative network request.
    // Only an explicit URL or a filename with an audio suffix opts into a clip.
    /** @param {HTMLElement} el @returns {string} */
    const sound = (el) => {
      const value = attr(el, "sound");
      if (/^data:audio\/[a-z0-9.+-]+;base64,/i.test(value)) return value;
      if (
        /^(https?:|file:|\/|\.{1,2}\/)/i.test(value) ||
        /\.(ogg|wav|mp3|opus|m4a|flac)([?#]|$)/i.test(value)
      ) {
        return safeURL(value) || "none";
      }
      return value;
    };
    /** @param {HTMLElement} el @param {boolean} [main] @returns {AtlasEntry} */
    const readPlace = (el, main = false) => {
      const ribbon = !main && attr(el, "kind") === "ribbon";
      const name = attr(el, "name");
      const heading =
        attr(el, "heading") ||
        name ||
        (main ? "Start here" : ribbon ? "New ribbon" : "Untitled place");
      const fallback = ribbon
        ? ""
        : art(main ? "forum" : defaults[counter++ % defaults.length]);
      const url = safeURL(attr(el, "src"), true);
      if (attr(el, "src") && !url)
        warnings.push(
          "Invalid image URL on " +
            heading +
            ". The default image will be used.",
        );
      // Stage data belongs to the authored node. A derived layout can be
      // rebuilt on resize without changing the current point in its story.
      const stages = attr(el, "stages")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => {
          const item = catalog?.find(id + ".webp");
          if (!item || id !== item.id)
            warnings.push('Unknown stage "' + id + '" on ' + heading + ".");
          return item && id === item.id ? item : null;
        })
        .filter(Boolean);
      const sequence = !ribbon && stages.length ? { stages, index: 0 } : null;
      const branch = main ? "" : attr(el, "branch");
      if (branch && !geometry.sides.includes(branch))
        throw Error(
          "Choose up, right, down or left for the branch to " + heading + ".",
        );
      let spacing = (branch && attr(el, "spacing")) || "normal";
      if (
        spacing !== "normal" &&
        !Object.hasOwn(geometry.spacings || {}, spacing)
      ) {
        warnings.push(
          "Unknown road spacing on " + heading + ". Using normal spacing.",
        );
        spacing = "normal";
      }
      if (branch && !attr(el, "from"))
        throw Error(
          "Give the branch to " + heading + ' a starting place with from="id".',
        );
      return {
        el,
        sequence,
        id: el.id,
        name: name === heading ? "" : name,
        heading,
        fallback,
        src: ribbon ? "" : url || fallback,
        ribbon,
        ribbonColor: ribbon ? geometry.pigment(attr(el, "color")) : null,
        branch,
        spacing,
        sound: ribbon ? "none" : sound(el),
        direction: direction(el),
        travelers: attr(el, "travelers"),
        team: attr(el, "faction"),
        ink: geometry.pigment(attr(el, "flag") || "red") || "#a53e28",
        insignia: Array.from(attr(el, "insignia") || attr(el, "faction"))
          .slice(0, 2)
          .join("")
          .toUpperCase(),
        badge: lookup(el, "marker"),
        crossing: main ? null : lookup(el, "via"),
        relation: attr(el, "relation"),
        position: attr(el, "position"),
        from: attr(el, "from"),
        bend: attr(el, "bend"),
        extend: branch ? "" : attr(el, "extend"),
        keywords: attr(el, "keywords"),
        main,
      };
    };
    const capital = readPlace(capitals[0], true);
    const raw = children(host, "atlas-road").map((el, i) => {
      const places = children(el, "atlas-place").map((n) => readPlace(n));
      const label = attr(el, "label") || "Road " + (i + 1);
      if (!places.length)
        throw Error("Add at least one <atlas-place> to " + label + ".");
      return {
        el,
        label,
        places,
        crossing: lookup(el, "via"),
        color: attr(el, "color"),
        region: attr(el, "region"),
        bend: attr(el, "bend"),
        direction: direction(el) || "both",
        travelers: attr(el, "travelers") || "auto",
      };
    });
    if (!raw.length)
      throw Error(
        "Add an <atlas-road> with at least one <atlas-place> to begin.",
      );
    const winding = attr(host, "layout") === "route";
    const cols = Number(attr(host, "columns"));
    const columns =
      Number.isInteger(cols) && cols >= 2 && cols <= 64 ? cols : 0;
    const { groups, issues } = geometry.arrange(raw, winding);
    const all = groups.flatMap((r) => r.places);
    const ids = new Map();
    for (const place of [capital, ...all]) {
      if (!place.id) continue;
      if (ids.has(place.id))
        throw Error(
          'Two places use id="' + place.id + '". Give each a different ID.',
        );
      ids.set(place.id, place);
    }
    // Store each parent by source element. Coordinates are recreated on
    // resize, but the authored element survives changes in layout mode.
    const parents = new Map();
    for (const group of groups) {
      let previous = null;
      group.places.forEach((p) => {
        if (p.from && !ids.has(p.from)) {
          if (p.branch)
            throw Error(
              "The branch to " +
                p.heading +
                ' needs an existing starting place. Check from="' +
                p.from +
                '".',
            );
          warnings.push(
            'Missing source "' +
              p.from +
              '" on ' +
              p.heading +
              ". Using the default route.",
          );
          p.from = "";
        }
        const parent = ids.get(p.from) || (p.extend ? previous : null);
        if (!p.branch) previous = p;
        p.parentElement = parent?.el;
        if (parent) parents.set(p, parent);
      });
    }
    const verified = new Set();
    for (const p of all) {
      const chain = new Set();
      for (let a = p; a && !verified.has(a); a = parents.get(a)) {
        if (chain.has(a))
          throw Error(
            'Road loop at "' +
              p.heading +
              '". Check the from and extend attributes.',
          );
        chain.add(a);
      }
      for (const a of chain) verified.add(a);
    }
    const mode = attr(host, "reader") || "modal";
    const reader = ["modal", "floating", "side"].includes(mode)
      ? mode
      : "modal";
    if (mode !== reader)
      warnings.push('Unknown reader "' + mode + '". Using modal.');
    for (const message of [...warnings, ...issues])
      console.warn("[Roman Atlas]", message);
    const density = attr(host, "travelers");
    return {
      capital,
      groups,
      reader,
      winding,
      columns,
      audio: attr(host, "audio") !== "off",
      density: ["off", "medium", "low"].includes(density) ? density : "low",
      companion: safeURL(attr(host, "companion")),
      companionLabel: attr(host, "companion-label") || "All landmarks",
      heading: attr(host, "heading") || "My atlas",
      subtitle: attr(host, "subtitle"),
      guide: safeURL(attr(host, "guide")),
      background: safeURL(attr(host, "background"), true),
      font: Object.hasOwn(looks, attr(host, "typeface"))
        ? attr(host, "typeface")
        : "classic",
    };
  }

  // One SVG for main roads, placed labels, directory thumbnails and the picker.
  /** @param {string} text @returns {DocumentFragment} */
  function ribbonFace(text) {
    // The ends and rolled folds use the same ink as the route. The label
    // stays real text, so keyboard and screen-reader users get it too.
    const banner = svg("svg", { viewBox: "0 0 230 49", "aria-hidden": true });
    const tails =
      "M4 11 L39 14 40 46 3 43 12 27Z M226 11 L191 14 190 46 227 43 218 27Z";
    banner.append(
      svg("path", {
        d: tails,
        fill: "currentColor",
        stroke: "#322a27",
        "stroke-width": 0.8,
      }),
      svg("path", { d: "M22 40L40 46V38ZM208 40L190 46V38Z", fill: "#322621" }),
      svg("path", {
        d: "M22 5Q115 -2 208 5V40Q115 33 22 40Z",
        fill: "currentColor",
        stroke: "#453319",
        "stroke-width": 1,
      }),
      svg("path", {
        d: "M25 8Q115 1 205 8V37Q115 30 25 37Z",
        fill: "none",
        stroke: "#f0d99e",
        "stroke-width": 0.9,
      }),
    );
    const label = node("span", "", text);
    const face = document.createDocumentFragment();
    face.append(banner, label);
    if (text.length > 16) label.classList.add("small");
    return face;
  }

  /** Single road geometry, four strokes: edge, pale stone, color and pavers.
   * Vector paths remain sharp and are recomputed only when the layout changes.
   * @param {SVGElement} layer
   * @param {AtlasPoint} a
   * @param {AtlasPoint} b
   * @param {string} color
   * @param {string} bend
   * @param {boolean} [trunk]
   * @param {AtlasArt|null} [crossing]
   * @returns {AtlasSegment}
   */
  function paintRoad(layer, a, b, color, bend, trunk = false, crossing = null) {
    const group = svg("g", { "stroke-linecap": "round", fill: "none" });
    const segment = geometry.segment(a, b, bend);
    const d = segment.path;
    const s = trunk ? 5 : 3.5;
    // Center each foot inside the pale paving, on its own side of the
    // dashed line. In particular, the branches are narrower than a trunk.
    segment.laneWidth = (s + 1.6) / 3;
    for (const [stroke, w] of [
      ["#af956e", s + 2.5],
      ["#fffcf3", s + 1.6],
      [color, s],
    ]) {
      group.append(svg("path", { d, stroke, "stroke-width": w }));
    }
    group.append(
      svg("path", {
        d,
        stroke: "#fff6dc",
        "stroke-width": 1,
        "stroke-dasharray": "2 4",
        opacity: 0.86,
      }),
    );
    // Place the crossing on the actual bend, not the straight chord.
    if (crossing) {
      const size = Math.min(72, 0.26 * Math.hypot(b.x - a.x, b.y - a.y));
      const mid = geometry.sample(segment, 0.5);
      group.append(
        svg("image", {
          href: art(crossing.id),
          width: size,
          height: size,
          x: mid.x - size / 2,
          y: mid.y - size / 2,
        }),
      );
    }
    layer.append(group);
    return segment;
  }

  /** The viewport is independent of the authoring model. Pointer capture keeps
   * a drag alive when the pointer crosses a label. Two touches scale around
   * their shared midpoint. Mobile trails leave native vertical scrolling alone. */
  class Camera {
    /**
     * @param {HTMLElement} view
     * @param {HTMLElement} paper
     * @param {HTMLElement} readout
     * @param {HTMLElement} terrain
     * @constructor
     */
    constructor(view, paper, readout, terrain) {
      this.terrain = terrain;
      this.view = view;
      this.paper = paper;
      this.readout = readout;
      this.points = new Map();
      this.state = { x: 0, y: 0, scale: 1 };
      this.pressed = false;
      // A drag or a wheel gesture can move many targets under a still
      // pointer. Only a deliberate pointer move should re-enable hover.
      /** @returns {void} */
      const resumeHover = () => {
        if (!this.points.size) view.classList.remove("navigating");
      };
      view.addEventListener("pointerleave", resumeHover);
      view.addEventListener("pointerdown", (e) => this.down(e));
      view.addEventListener("pointermove", (e) => this.move(e));
      for (const kind of ["pointerup", "pointercancel", "lostpointercapture"]) {
        view.addEventListener(kind, (e) => {
          this.points.delete(e.pointerId);
          if (!this.points.size) view.classList.remove("moving");
        });
      }
      view.addEventListener(
        "click",
        (e) => {
          if (this.pressed && e.detail > 0) {
            e.preventDefault();
            e.stopPropagation();
          }
        },
        true,
      );
      view.addEventListener(
        "wheel",
        (e) => {
          if (this.mobile || e.ctrlKey || e.metaKey) return;
          if (!e.deltaY) return;
          e.preventDefault();
          this.view.classList.add("navigating");
          const pt = this.local(e);
          this.zoom(
            Math.exp(
              -Math.sign(e.deltaY) *
                Math.min(0.25, Math.abs(e.deltaY) * 0.0025),
            ),
            pt.x,
            pt.y,
          );
        },
        { passive: false },
      );
    }
    /** @param {MouseEvent} e @returns {AtlasPoint} */
    local(e) {
      const r = this.view.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    /** @param {PointerEvent} e @returns {void} */
    down(e) {
      if (e.button !== 0 || this.mobile) return;
      if (!this.points.size) this.pressed = false;
      const pt = this.local(e);
      this.points.set(e.pointerId, { ...pt, start: pt });
    }
    /** @param {PointerEvent} e @returns {void} */
    move(e) {
      const old = this.points.get(e.pointerId);
      if (this.mobile) return;
      if (!old) {
        if (!this.points.size && !e.buttons)
          this.view.classList.remove("navigating");
        return;
      }
      // A mouse may leave the viewport before the 5px capture threshold and
      // be released outside it. Discard that stale press on reentry.
      if (e.pointerType === "mouse" && !e.buttons) {
        this.points.delete(e.pointerId);
        this.view.classList.remove("moving");
        return;
      }
      const now = this.local(e);
      if (
        !this.pressed &&
        Math.hypot(now.x - old.start.x, now.y - old.start.y) < 5
      )
        return;
      this.pressed = true;
      this.view.classList.add("moving");
      this.view.classList.add("navigating");
      if (this.view.hasPointerCapture?.(e.pointerId) === false && e.buttons)
        this.view.setPointerCapture(e.pointerId);
      const pair = [...this.points.keys()].find((id) => id !== e.pointerId);
      const partner = this.points.get(pair);
      if (partner) {
        const before = Math.max(
          1,
          Math.hypot(old.x - partner.x, old.y - partner.y),
        );
        const after = Math.hypot(now.x - partner.x, now.y - partner.y);
        this.zoom(after / before, partner.x, partner.y);
      } else {
        this.state.x += now.x - old.x;
        this.state.y += now.y - old.y;
        this.apply();
      }
      this.points.set(e.pointerId, { ...now, start: old.start });
    }
    /** @param {AtlasPlan} plan @returns {void} */
    resize(plan) {
      this.points.clear();
      this.pressed = false;
      this.view.classList.remove("moving");
      this.view.classList.remove("navigating");
      this.moveBounds = null;
      this.width = plan.width;
      this.height = plan.height;
      this.mobile = plan.mobile;
      this.winding = plan.winding;
      // The normal map already leaves room for the masthead. Extra waves
      // reach into that space, so give them a separate safe margin.
      const margin = plan.winding
        ? Math.min(310, this.view.clientHeight * 0.3)
        : plan.branched ||
            plan.routes.some(
              (r) => r.places.filter((p) => !p.extend).length > 3,
            )
          ? Math.min(225, this.view.clientHeight * 0.245)
          : 0;
      this.fit = plan.mobile
        ? 1
        : Math.min(
            1,
            this.view.clientWidth / this.width,
            (this.view.clientHeight - margin) / this.height,
          );
      if (this.fit <= 0) this.fit = 1;
      this.reset();
      // Start at reading size. Fitting hundreds of labels on the first
      // screen would make every one illegible. Fit remains one click away.
      if (plan.winding && !plan.mobile) {
        const scale = Math.max(this.fit, plan.initialScale);
        this.state = {
          scale,
          x: -(plan.startX || 0) * scale,
          y: -(plan.startY || 0) * scale,
        };
        this.apply();
      }
    }
    /** @returns {void} */
    reset() {
      this.state = { x: 0, y: 0, scale: this.fit };
      this.apply();
    }
    /**
     * @param {number} factor
     * @param {number} [x]
     * @param {number} [y]
     * @returns {void}
     */
    zoom(
      factor,
      x = this.view.clientWidth / 2,
      y = this.view.clientHeight / 2,
    ) {
      if (this.mobile) return;
      const scale = geometry.clamp(
        this.state.scale * factor,
        this.fit * 0.72,
        3.5,
      );
      this.state = geometry.zoomAt(this.state, scale, x, y);
      this.apply();
    }
    /** @returns {void} */
    apply() {
      this.view.classList.toggle(
        "zoomed",
        !this.mobile && this.state.scale > this.fit + 0.005,
      );
      if (this.mobile) {
        this.paper.style.transform = "";
        this.terrain.style.transform = "";
        return;
      }
      const s = this.state;
      if (this.winding) {
        this.view.classList.toggle("overview", s.scale < 0.48);
        this.view.classList.toggle(
          "at-start",
          s.y >= -10 && s.scale <= 1.1 && s.scale >= 0.8,
        );
      }
      // Move mode can offer a drop cell just beyond the current sheet.
      // Only widen the pan limits for that operation. Keep the real paper
      // size and Fit zoom intact, including on very small maps.
      const area = this.moveBounds;
      /**
       * @param {number} offset
       * @param {number} end
       * @param {number} before
       * @param {number} after
       * @returns {number}
       */
      const bound = (offset, end, before, after) => {
        if (!area) return end >= 0 ? end / 2 : geometry.clamp(offset, end, 0);
        return geometry.clamp(
          offset,
          Math.min(end, 0) - after * s.scale,
          Math.max(end, 0) + before * s.scale,
        );
      };
      s.x = bound(
        s.x,
        this.view.clientWidth - this.width * s.scale,
        area?.left,
        area?.right,
      );
      s.y = bound(
        s.y,
        this.view.clientHeight - this.height * s.scale,
        area?.top,
        area?.bottom,
      );
      this.paper.style.transform =
        "translate(" + s.x + "px," + s.y + "px) scale(" + s.scale + ")";
      const land = geometry.terrain(
        s,
        this.fit,
        this.width,
        this.height,
        this.view.clientWidth,
        this.view.clientHeight,
      );
      this.terrain.style.transform =
        "translate(" +
        land.x +
        "px," +
        land.y +
        "px) scale(" +
        land.scale +
        ")";
      this.readout.textContent =
        Math.round((100 * s.scale) / (this.winding ? 1 : this.fit)) + "%";
      this.readout.previousElementSibling.disabled =
        s.scale <= this.fit * 0.72 + 0.001;
      this.readout.nextElementSibling.disabled = s.scale >= 3.499;
      this.changed?.();
    }
    // Intentional navigation changes the camera only. It never modifies
    // a landmark's position, dimensions or hit area in map coordinates.
    /** @param {AtlasStop} point @returns {void} */
    visit(point) {
      if (this.mobile) return;
      const scale = Math.max(1.15, this.fit);
      this.view.classList.add("navigating");
      this.state = {
        scale,
        x: this.view.clientWidth * 0.5 - point.x * scale,
        y: this.view.clientHeight * 0.42 - point.y * scale,
      };
      this.apply();
    }
    // Keyboard traversal of a zoomed map must never leave focus off screen.
    /** @param {AtlasPoint} point @returns {void} */
    reveal(point) {
      if (this.mobile) return;
      const s = this.state,
        vx = point.x * s.scale + s.x,
        vy = point.y * s.scale + s.y;
      const w = this.view.clientWidth,
        h = this.view.clientHeight;
      if (vx < 90 || vx > w - 90 || vy < 85 || vy > h - 90) {
        s.x = w / 2 - point.x * s.scale;
        s.y = h / 2 - point.y * s.scale;
        this.apply();
      }
    }
  }

  // Only this entry point lives in the reader. Classic script loading also
  // works on file://. Never download tools or add editable DOM on page load.
  // Bump the editor revision when publishing either lazy asset. Browsers
  // can retain these independent requests across a page reload. Local
  // folders use ordinary filenames, even with no network connection.
  /** @param {string} name @returns {string} */
  const editorFile = (name) =>
    file(name) + (base.protocol === "file:" ? "" : "?v=20.0");
  let toolsReady;
  /** @returns {Promise<AtlasEditorConstructor>} */
  function loadEditor() {
    if (!toolsReady)
      toolsReady = new Promise((resolve, reject) => {
        const s = node("script");
        s.src = editorFile("editor.js");
        /** @returns {void} */
        s.onload = () => {
          s.remove();
          resolve(window.RomanAtlasEditor);
        };
        /** @returns {void} */
        s.onerror = () => {
          s.remove();
          toolsReady = null;
          reject(Error("Keep editor.js beside atlas.js."));
        };
        document.head.append(s);
      });
    return toolsReady;
  }

  class RomanAtlas extends HTMLElement {
    /** @constructor */
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.sheet = node("link");
      this.sheet.rel = "stylesheet";
      this.sheet.href = file("atlas.css");
      this.theme = "loading";
      this.sourceObserver = new MutationObserver(() => this.refresh());
      this.boundsObserver = new ResizeObserver(() => this.layout());
      // A stylesheet linked inside a shadow tree does not block the first
      // paint. Keep the controls hidden until it is ready. Register listeners
      // before insertion so a local or cached response cannot race setup.
      this.sheet.addEventListener("load", () => {
        this.theme = "ready";
        if (this.frame) this.frame.hidden = false;
        this.sizeKey = "";
        this.layout();
      });
      this.sheet.addEventListener("error", () => {
        this.theme = "failed";
        this.refresh();
      });
      this.shadowRoot.append(this.sheet);
    }
    /** @returns {boolean} */
    get editing() {
      return !!this.editor?.editing;
    }
    /** @returns {HTMLElement} */
    get source() {
      return this.editor?.source || this;
    }
    /** @returns {string} */
    get draftKey() {
      const page = (location.pathname || "").replace(/\/index\.html$/, "/");
      const id =
        this.id ||
        Array.from(document.querySelectorAll("roman-atlas")).indexOf(this);
      return "roman-atlas:draft:1:" + page + "#" + id;
    }
    // Readers without a draft see exactly the story. A stored draft never
    // replaces a published document without a deliberate choice.
    /** @returns {void} */
    editAccess() {
      const { signal } = this.life;
      document.addEventListener(
        "keydown",
        (e) => {
          if (
            e.defaultPrevented ||
            e.isComposing ||
            e.repeat ||
            e.altKey ||
            e.ctrlKey ||
            e.metaKey ||
            e.key.toLowerCase() !== "e" ||
            this.dialog.open
          )
            return;
          const path = e.composedPath(),
            el = path[0];
          if (
            el.isContentEditable ||
            /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)
          )
            return;
          if (
            !path.includes(this) &&
            !(
              el === document.body &&
              document.querySelector("roman-atlas") === this
            )
          )
            return;
          e.preventDefault();
          this.edit();
        },
        { signal },
      );
      if (this.checkedDraft) return;
      this.checkedDraft = true;
      if (
        new URLSearchParams(location.search).has("edit") &&
        document.querySelector("roman-atlas") === this
      )
        this.edit();
      else this.offerDraft();
    }
    /** @returns {boolean} */
    offerDraft() {
      if (this.editor?.source) return false;
      if (this.draftOffer?.isConnected) {
        this.draftOffer.querySelector("button")?.focus();
        return true;
      }
      // A notice can outlive another tab's entire editing session. Only
      // discard the exact snapshot for which we offered the choice.
      const key = this.draftKey;
      let offered;
      try {
        offered = localStorage.getItem(key);
        if (!offered) return false;
      } catch {
        return false;
      }
      const notice = (this.draftOffer = node("div", "reader-head"));
      notice.style.cssText =
        "position:fixed;inset:auto 16px 85px auto;z-index:10;max-width:calc(100% - 32px);border:1px solid #b69d68;padding:10px 14px;box-shadow:0 5px 22px #142c3f22;flex-wrap:wrap;gap:12px";
      notice.setAttribute("role", "region");
      notice.setAttribute("aria-label", "Local draft");
      notice.append(
        node("strong", "", "Draft on this device"),
        button("Resume draft", () => this.edit(true), "primary"),
        button("View original", () => notice.remove(), "plain"),
        button(
          "Discard draft",
          () => {
            if (!confirm("Delete the saved draft on this device?")) return;
            try {
              if (localStorage.getItem(key) !== offered) {
                notice.remove();
                this.offerDraft();
                this.info(
                  "Draft changed",
                  "The saved copy changed in another tab. Nothing was deleted.",
                );
                return;
              }
              localStorage.removeItem(key);
              notice.remove();
              this.edit();
            } catch {
              this.info(
                "Storage unavailable",
                "Your browser blocked changes to saved drafts.",
              );
            }
          },
          "plain",
        ),
      );
      this.frame.append(notice);
      return true;
    }
    /** @param {boolean} [resume] @returns {Promise<void>} */
    async edit(resume = false) {
      if (this.loadingEditor || this.editing) return;
      this.dialog?.close();
      if (!resume && this.offerDraft()) return;
      this.loadingEditor = true;
      try {
        if (!this.editor) {
          const Editor = await loadEditor();
          if (!this.isConnected) return;
          this.editor = new Editor(this, {
            file,
            editorFile,
            readAtlas,
            ribbonFace,
          });
        }
        await this.editor.enter(resume);
      } catch (err) {
        this.editor?.dispose();
        this.editor = null;
        this.info("Could not open the editor", err.message);
      } finally {
        this.loadingEditor = false;
      }
    }

    /** @returns {void} */
    connectedCallback() {
      // Defer one frame so an element encountered before its closing tag gets
      // its complete set of children. Mutations afterwards are batched by DOM.
      if (!geometry) {
        this.shadowRoot.append("Load layout.js before atlas.js.");
        return;
      }
      this.sourceObserver.observe(this, {
        attributes: true,
        characterData: true,
        subtree: true,
        childList: true,
      });
      this.boundsObserver.observe(this);
      this.refresh();
    }
    /** @returns {void} */
    disconnectedCallback() {
      cancelAnimationFrame(this.task);
      this.editor?.dispose();
      this.editor = null;
      this.checkedDraft = false;
      this.sourceObserver.disconnect();
      this.boundsObserver.disconnect();
      this.life?.abort();
      this.dialog?.close();
    }
    /** @returns {void} */
    refresh() {
      cancelAnimationFrame(this.task);
      this.task = requestAnimationFrame(() => {
        if (!this.isConnected) return;
        this.life?.abort();
        this.dialog?.close();
        this.life = new AbortController();
        this.mixer = this.traffic = this.soundButton = this.plan = null;
        this.loop = this.lastFrame = this.nextMix = 0;
        this.viewport =
          this.hovered =
          this.focused =
          this.touch =
          this.pending =
            null;
        this.away = false;
        // Keep the stylesheet mounted to avoid refetches during live edits.
        for (const child of [...this.shadowRoot.childNodes]) {
          if (child !== this.sheet && child !== this.editor?.sheet)
            child.remove();
        }
        this.sizeKey = "";
        try {
          if (this.theme === "failed")
            throw Error(
              "Could not load atlas.css. Keep it beside atlas.js and reload.",
            );
          this.model = readAtlas(this.source);
          this.build();
          this.layout();
        } catch (err) {
          this.model = null;
          const notice = node("div", "notice", err.message);
          notice.setAttribute("role", "alert");
          this.shadowRoot.append(notice);
        }
      });
    }
    /** @returns {void} */
    build() {
      const { heading, subtitle, guide, background, font } = this.model;
      this.frame = node("section", "frame " + font);
      this.lastVisited = null;
      this.frame.hidden = this.theme !== "ready";
      this.frame.setAttribute("aria-label", heading);
      this.frame.tabIndex = 0;
      const frame = this.frame;
      frame.classList.toggle("route-map", this.model.winding);
      const title = node("header", "title");
      const h = node("h1");
      h.append(node("span", "", heading));
      h.title = heading;
      if (heading.length > 24) title.classList.add("long");
      title.append(h);
      if (subtitle) {
        const sub = node("p", "", subtitle);
        sub.title = subtitle;
        title.append(sub);
      }
      this.view = node("div", "view");
      this.paper = node("div", "paper");
      const terrain = node("div", "terrain");
      terrain.setAttribute("aria-hidden", "true");
      this.view.append(terrain, this.paper);
      if (background)
        terrain.style.backgroundImage =
          'url("' + background.replace(/["\\\n\r]/g, encodeURIComponent) + '")';
      const index = button(
        "Place index",
        () => this.openIndex(),
        "nav index",
        "index",
      );
      index.append(node("span", "", "Place index"));
      frame.append(this.view, title, index);
      if (guide) {
        const guideLink = node("a", "nav guide");
        guideLink.href = guide;
        guideLink.append(icon("guide"), node("span", "", "Builder’s guide"));
        frame.append(guideLink);
      }

      // Optional, ordinary anchor. Relative links travel with a copied folder.
      if (this.model.companion) {
        const link = node("a", "nav companion", this.model.companionLabel);
        link.href = this.model.companion;
        frame.append(link);
        frame.classList.add("paired");
      }
      const controls = node("div", "controls");
      controls.setAttribute("role", "group");
      controls.setAttribute("aria-label", "Map controls");
      const readout = button("Reset zoom", () => this.reset(), "percentage");
      readout.title = "Reset zoom";
      const zoomOut = button(
        "Zoom out",
        () => this.camera.zoom(1 / 1.25),
        "tool",
        "minus",
      );
      const zoomIn = button(
        "Zoom in",
        () => this.camera.zoom(1.25),
        "tool",
        "plus",
      );
      controls.append(
        zoomOut,
        readout,
        zoomIn,
        node("span", "separator"),
        button("Fit map", () => this.reset(), "tool", "fit"),
      );
      if (document.fullscreenEnabled) {
        const expand = button(
          "Full screen",
          async () => {
            try {
              if (document.fullscreenElement === this)
                await document.exitFullscreen();
              else await this.requestFullscreen();
            } catch {
              this.info(
                "Full screen is unavailable",
                "Use the zoom controls or open the atlas outside this embedded view.",
              );
            }
          },
          "tool",
          "expand",
        );
        document.addEventListener(
          "fullscreenchange",
          () => {
            const full = document.fullscreenElement === this;
            expand.replaceChildren(icon(full ? "reduce" : "expand"));
            expand.title = full ? "Exit full screen" : "Full screen";
            expand.setAttribute("aria-label", expand.title);
          },
          { signal: this.life.signal },
        );
        controls.append(expand);
      }
      frame.append(
        controls,
        button("How to explore", () => this.help(), "help tool", "help"),
        node("div", "rose"),
      );
      for (const pos of ["nw", "ne", "sw", "se"])
        frame.append(node("i", "corner " + pos));
      this.camera = new Camera(this.view, this.paper, readout, terrain);
      this.installWorld(controls);
      this.readerHistory = [];
      this.currentElement = null;
      this.dialog = node("dialog", "reader reader-" + this.model.reader);
      this.dialog.setAttribute("aria-labelledby", "reader-title");
      const dialog = this.dialog;
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog && this.model.reader === "modal")
          dialog.close();
      });
      dialog.addEventListener("close", () => {
        if (dialog.open || this.dialog !== dialog) return;
        this.frame.classList.remove("reading");
        this.mixer?.read(false);
        // A stationary pointer can still be over the drawing when Escape
        // closes a story. Recheck intent only if it is still underneath.
        if (
          this.mixer &&
          !this.plan.mobile &&
          !this.view.classList.contains("navigating")
        ) {
          this.places.find((p) => p.marker.matches(":hover"))?.audition?.();
        }
        this.invalidate();
        this.readerHistory = [];
        this.setCurrent(null);
        if (this.returnTarget?.isConnected && this.model.reader !== "modal") {
          const target =
            this.model.winding && this.lastVisited?.isConnected
              ? this.lastVisited
              : this.returnTarget;
          target.focus({ preventScroll: true });
        }
      });
      if (this.model.reader !== "modal") {
        // Native show() leaves the rest of the page usable. Scope Escape
        // to this instance, including drags that leave focus on the body.
        document.addEventListener(
          "keydown",
          (e) => {
            if (!dialog.open || e.key !== "Escape" || e.defaultPrevented)
              return;
            if (e.target !== this && e.target !== document.body) return;
            e.preventDefault();
            dialog.close();
          },
          { signal: this.life.signal },
        );
      }
      frame.append(this.dialog);
      if (this.editing) this.editor.mount(frame);
      else {
        this.shadowRoot.append(frame);
        this.editAccess();
      }
      frame.addEventListener("keydown", (e) => {
        if (
          e.defaultPrevented ||
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          this.dialog.open ||
          e.target.matches("input,textarea,select")
        )
          return;
        if (e.key === "0" || e.key === "Escape") this.reset();
        else if (e.key === "+" || e.key === "=") this.camera.zoom(1.25);
        else if (e.key === "-") this.camera.zoom(0.8);
        else if (e.key.toLowerCase() === "i") this.openIndex();
        else if (e.key === "?") this.help();
        else return;
        e.preventDefault();
      });
    }

    // A single timeline drives both the sprite positions and acoustic
    // sampling. The frame scheduler sleeps at overview, including Fit on
    // the large collection. Camera and input events wake it on demand.
    /** @param {HTMLElement} controls @returns {void} */
    installWorld(controls) {
      const { signal } = this.life;
      const frame = this.frame;
      this.motion = matchMedia("(prefers-reduced-motion: reduce)");
      /** @returns {void} */
      this.camera.changed = () => {
        this.cancelHover();
        this.touch = null;
        this.invalidate();
      };
      this.motion.addEventListener("change", () => this.invalidate(), {
        signal,
      });
      if (
        !this.editing &&
        this.model.audio &&
        window.RomanAudio &&
        (window.RomanSynthProvider || this.soundProvider)
      ) {
        this.mixer = new window.RomanAudio.Mixer({
          /** @returns {AtlasProvider} */
          provider: () =>
            this.soundProvider
              ? this.soundProvider()
              : new window.RomanSynthProvider(),
          /** @returns {void} */
          notify: () => this.syncSound(),
        });
        // A first press on the waiting speaker unlocks playback. Once
        // running it becomes a mute button. M always toggles the preference.
        this.soundButton = button(
          "Enable sound",
          () => {
            if (this.mixer.status === "armed") this.mixer.unlock();
            else this.mixer.toggle();
          },
          "tool speaker",
          "armed",
        );
        this.soundButton.setAttribute("aria-keyshortcuts", "M");
        controls.append(node("span", "separator"), this.soundButton);
        this.syncSound();
        /** @param {Event} e @returns {void} */
        const gesture = (e) => {
          if (!e.composedPath().includes(this.soundButton)) this.mixer.unlock();
        };
        for (const event of ["pointerdown", "auxclick", "click"])
          frame.addEventListener(event, gesture, { signal, capture: true });
        document.addEventListener(
          "keydown",
          (e) => {
            if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented)
              return;
            const local = e.composedPath().includes(this);
            if (
              !local &&
              !(
                e.target === document.body &&
                document.querySelector("roman-atlas") === this
              )
            )
              return;
            const target = e.composedPath()[0];
            if (
              target.isContentEditable ||
              /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
            )
              return;
            if (e.key.toLowerCase() === "m") {
              if (!e.repeat) this.mixer.toggle();
              e.preventDefault();
            } else if (local) gesture(e);
          },
          { signal, capture: true },
        );
        // A phone uses the visible portion of the native vertical trail.
        // Scrolling releases an audition, including a still focused card.
        /** @returns {void} */
        const scroll = () => {
          if (!this.plan?.mobile) return;
          this.focused = this.touch = null;
          this.invalidate();
        };
        window.addEventListener("scroll", scroll, {
          capture: true,
          passive: true,
          signal,
        });
        window.addEventListener("resize", () => this.invalidate(), {
          signal,
          passive: true,
        });
      }
      /** @returns {void} */
      const visibility = () => {
        const hidden = document.hidden || this.away;
        if (hidden) {
          this.cancelHover();
          cancelAnimationFrame(this.loop);
          this.loop = this.lastFrame = 0;
        }
        this.mixer?.visibility(hidden);
        this.invalidate();
      };
      document.addEventListener("visibilitychange", visibility, { signal });
      const visibilityObserver =
        typeof IntersectionObserver === "function"
          ? new IntersectionObserver(([entry]) => {
              if (signal.aborted) return;
              this.away = !entry.isIntersecting;
              visibility();
            })
          : null;
      visibilityObserver?.observe(this);
      signal.addEventListener(
        "abort",
        () => {
          visibilityObserver?.disconnect();
          this.cancelHover();
          cancelAnimationFrame(this.loop);
          this.traffic?.clear();
          this.mixer?.dispose();
        },
        { once: true },
      );
    }

    /** @returns {void} */
    syncSound() {
      if (!this.soundButton || this.life.signal.aborted) return;
      const b = this.soundButton,
        status = this.mixer.status;
      const names = {
        armed: "Enable sound",
        on: "Mute sound",
        muted: "Unmute sound",
        unavailable: "Sound unavailable",
      };
      if (b.dataset.state !== status) {
        b.dataset.state = status;
        b.disabled = status === "unavailable";
        b.setAttribute("aria-label", names[status]);
        b.title =
          names[status] +
          (status === "armed"
            ? " · Click to listen"
            : status === "unavailable"
              ? ""
              : " (M)");
        b.replaceChildren(
          icon(
            status === "on" ? "sound" : status === "armed" ? "armed" : "muted",
          ),
        );
      }
      if (status === "on" && !this.mixer.awake) b.title = "Mute sound (M)";
      this.invalidate();
    }

    // The same image can be used several times. Its source DOM element
    // identifies the emitter, while its catalog entry describes the timbre.
    /** @param {AtlasStop} place @returns {AtlasEmitter} */
    emitter(place) {
      const record =
        place.sequence?.stages[place.sequence.index] ||
        catalog?.find(place.src);
      const theme = record?.sound || "street",
        profile = place.sound || theme;
      const key = record?.id || place.id || place.heading;
      const seed =
        (!place.sound && record?.seedParams) ||
        catalog?.seedFor(key, profile) ||
        {};
      const current = (place.emitter ||= {});
      return Object.assign(current, {
        id: place.el,
        x: place.x,
        y: place.y,
        size: place.size,
        theme,
        profile,
        seed,
      });
    }
    /** @returns {void} */
    cancelHover() {
      clearTimeout(this.intent);
      this.hovered = this.pending = null;
    }
    /** @param {HTMLButtonElement} b @param {AtlasStop} p @returns {void} */
    listenAt(b, p) {
      /** @param {AtlasPointer} e @returns {void} */
      const enter = (e) => {
        if (
          e.pointerType === "touch" ||
          e.buttons ||
          this.plan.mobile ||
          this.dialog.open ||
          this.view.classList.contains("navigating") ||
          this.pending === p.el ||
          this.hovered === p.el
        )
          return;
        clearTimeout(this.intent);
        this.pending = p.el;
        this.intent = setTimeout(() => {
          if (!b.isConnected || this.pending !== p.el || this.dialog.open)
            return;
          this.hovered = p.el;
          this.pending = null;
          this.invalidate();
        }, this.mixer.options.hoverMs);
      };
      /** @returns {void} */
      p.audition = () => enter({ pointerType: "mouse", buttons: 0 });
      b.addEventListener("pointerenter", enter);
      b.addEventListener("pointermove", enter);
      b.addEventListener("pointerleave", () => {
        if (this.hovered !== p.el && this.pending !== p.el) return;
        this.cancelHover();
        this.invalidate();
      });
      b.addEventListener("focus", () => {
        if (b.matches(":focus-visible") || this.plan.mobile) {
          this.focused = p.el;
          this.invalidate();
        }
      });
      b.addEventListener("blur", () => {
        if (this.focused === p.el) this.focused = null;
        if (this.touch === p.el) this.touch = null;
        this.invalidate();
      });
      // Touch scrolling is not a tap. Wait for a click, which the browser
      // cancels on a scroll. The reader also handles keyboard selection.
      b.addEventListener(
        "click",
        () => {
          if (this.plan.mobile && !this.dialog.open) {
            this.touch = p.el;
            this.invalidate();
          }
        },
        true,
      );
    }

    /** @returns {AtlasViewport} */
    screen() {
      if (this.viewport) return this.viewport;
      const mobile = this.plan.mobile;
      let { x, y, scale } = this.camera.state;
      let width = this.view.clientWidth,
        height = this.view.clientHeight;
      if (mobile) {
        const rect = this.paper.getBoundingClientRect();
        x = rect.left;
        y = rect.top;
        scale = 1;
        width = window.innerWidth;
        height = window.innerHeight;
      }
      const left = -x / scale,
        top = -y / scale,
        right = left + width / scale,
        bottom = top + height / scale;
      // Culling runs once per camera change, not once per animation frame.
      this.nearby = this.emitters.filter(
        (e) =>
          e.x + e.size / 2 >= left &&
          e.x - e.size / 2 <= right &&
          e.y + e.size / 2 >= top &&
          e.y - e.size / 2 <= bottom,
      );
      return (this.viewport = {
        width,
        height,
        x,
        y,
        scale,
        mobile,
        left,
        right,
        top,
        bottom,
      });
    }
    /** @returns {void} */
    invalidate() {
      this.viewport = null;
      this.nextMix = 0;
      this.wake();
    }
    /** @returns {void} */
    wake() {
      if (
        this.loop ||
        !this.plan ||
        this.life.signal.aborted ||
        this.away ||
        document.hidden ||
        (!this.traffic && !this.mixer?.awake)
      )
        return;
      this.loop = requestAnimationFrame((now) => this.tick(now));
    }
    /** @param {number} now @returns {void} */
    tick(now) {
      this.loop = 0;
      if (this.life.signal.aborted || document.hidden || this.away) return;
      const dt = this.lastFrame
        ? Math.min(0.1, (now - this.lastFrame) / 1000)
        : 0;
      const view = this.screen();
      const walking =
        this.traffic &&
        !view.mobile &&
        !this.motion.matches &&
        view.scale > Math.max(1.05, this.plan.initialScale || 1);
      const people = walking ? this.traffic.update(dt, view) : [];
      if (!walking && this.traffic?.active.size) this.traffic.clear();
      if (this.mixer?.awake && now >= this.nextMix) {
        this.nextMix = now + 32;
        this.mixer.update(
          view,
          this.nearby,
          this.hovered || this.focused || this.touch,
          people,
        );
        // A quiet tooltip names the actual mix for map authors. Do not
        // announce frame-by-frame changes through a screen reader.
        const names = this.mixer.last
          .flat()
          .map((t) => (t.profile.includes(":") ? "clip" : t.profile))
          .join(", ");
        const title = "Mute sound (M)" + (names ? " · " + names : "");
        if (this.soundButton.title !== title) this.soundButton.title = title;
      }
      const mixing =
        this.mixer?.awake &&
        (this.mixer.last.some((a) => a.length) ||
          this.mixer.pairs.some((pair) => pair.slots.some((s) => s.voice)));
      this.lastFrame = walking || mixing ? now : 0;
      if (walking || mixing) this.wake();
    }

    /** @returns {void} */
    layout() {
      if (!this.model || !this.isConnected || !this.clientWidth) return;
      const w = this.editing
        ? Math.max(1040, this.view.clientWidth)
        : this.clientWidth;
      // Container width, not user-agent detection, decides the reading mode.
      // The CSS and the layout always use the same flag, even in an embed.
      const narrow = w < 940;
      this.frame.classList.toggle("trail", narrow);
      const h = narrow ? 0 : this.view.clientHeight;
      const key =
        w + "/" + h + (this.editing ? "/" + this.view.clientWidth : "");
      if (this.sizeKey === key) return;
      this.sizeKey = key;
      this.dialog.style.left = "";
      this.dialog.style.top = "";
      this.dialog.classList.remove("positioned");
      const { groups, winding, columns } = this.model;
      const plan = this.editing
        ? this.editor.plan(groups, winding, columns, w, h)
        : narrow
          ? geometry.trail(groups, w, winding)
          : winding
            ? geometry.windingRoute(groups, columns, w, h)
            : geometry.spread(groups, w, h);
      const center = { ...this.model.capital, ...plan.center };
      this.plan = plan;
      this.places = [center];
      for (const r of plan.routes)
        for (const p of r.places) {
          p.road = r;
          this.places.push(p);
        }
      const byElement = new Map(this.places.map((p) => [p.el, p]));
      // On small screens the trail shows reading order. Explicit connections
      // still have a working origin link inside each destination story.
      const world = this.paper;
      this.traffic?.clear();
      this.traffic = null;
      this.cancelHover();
      this.focused = this.touch = null;
      this.emitters = this.places
        .filter((p) => !p.ribbon)
        .map((p) => this.emitter(p));
      // Ribbons use the same shallow endpoint clearance as road labels.
      // They are navigable stops, without a default building or room tone.
      for (const p of this.places) if (p.ribbon) p.size = 0;
      const roadsInView = [];
      /**
       * @param {AtlasSegment} path
       * @param {AtlasRoute} road
       * @param {AtlasStop} [target]
       * @returns {void}
       */
      const register = (path, road, target) => {
        if (this.editing)
          this.editor.segment(path, road, target, roads.lastElementChild);
        if (narrow || this.model.density === "off" || !window.RomanTravelers)
          return;
        const direction = target?.direction || road.direction;
        const keys = window.RomanTravelers.choices(
          target?.travelers || road.travelers,
          (target || road.places[0])?.emitter?.theme,
          path.a.emitter?.theme,
        );
        roadsInView.push({ path, rule: { direction, keys } });
      };
      world.replaceChildren();
      world.style.width = plan.width + "px";
      world.style.height = plan.height + "px";
      this.frame.style.setProperty("--unit", plan.u);
      const roads = svg("svg", {
        class: "paths",
        "aria-hidden": true,
        width: plan.width,
        height: plan.height,
      });
      world.append(roads);
      const layer = node("div", "travelers");
      layer.setAttribute("aria-hidden", "true");
      if (!narrow && this.model.density !== "off") world.append(layer);
      this.mountPlace(center);
      let previous = center;
      for (const road of plan.routes) {
        register(
          paintRoad(
            roads,
            narrow || winding ? previous : center,
            road.hub,
            road.color,
            road.bend,
            true,
            road.crossing,
          ),
          road,
        );
        this.mountRibbon(road);
        previous = road.hub;
        for (const p of road.places) {
          p.origin = byElement.get(p.parentElement);
          const source = narrow
            ? previous
            : p.origin || (winding ? previous : road.hub);
          register(
            paintRoad(
              roads,
              source,
              p,
              source.ribbonColor || road.color,
              p.bend || road.bend,
              false,
              p.crossing,
            ),
            road,
            p,
          );
          this.mountPlace(p);
          // Branches never divert the main itinerary. The mobile trail
          // stays linear, with links to each branch's actual parent.
          if (narrow || !p.branch) previous = p;
        }
      }
      if (roadsInView.some((e) => e.rule.direction !== "none")) {
        // Measure all labels together, after the last DOM insertion.
        for (const p of this.places)
          p.captionHeight =
            p.marker.querySelector(".legend")?.offsetHeight || 0;
        this.traffic = new window.RomanTravelers.Traffic(layer, roadsInView, {
          winding,
          density: this.model.density,
          unit: plan.u,
          /** @param {string} key @returns {string} */
          url: (key) => art("travelers/" + key),
          /** @param {string} id @param {string} key @returns {Partial<AtlasSeed>} */ seed: (
            id,
            key,
          ) => catalog?.seedFor(id, key) || {},
        });
      }
      this.camera.resize(plan);
      this.invalidate();
      this.setCurrent(this.currentElement);
      this.mountJourney();
      this.deck?.remove();
      this.deck = null;
      if (center.sequence) {
        this.deck = this.stageControls(center, true);
        this.frame.append(this.deck);
      }
      const active = this.places.find((p) => p.el === this.currentElement);
      if (active && winding) this.locate(active);
      if (this.editing) this.editor.decorate();
    }
    /** @returns {void} */
    reset() {
      this.lastVisited = null;
      this.camera.reset();
      this.journey?.rewind();
    }

    /** @param {AtlasStop} p @returns {void} */
    mountPlace(p) {
      const b = button(
        p.heading,
        () => this.openPlace(p),
        "place" + (p.main ? " capital" : ""),
      );
      p.marker = b;
      b.replaceChildren();
      b.setAttribute("aria-haspopup", "dialog");
      b.setAttribute(
        "aria-label",
        [p.name, p.heading, p.team, p.badge?.name, p.crossing?.name, p.relation]
          .filter(Boolean)
          .join(". "),
      );
      b.style.setProperty("--x", p.x + "px");
      b.style.setProperty("--y", p.y + "px");
      if (p.ribbon) {
        b.className = "place ribbon label-ribbon";
        b.style.setProperty("--cap", p.cap + "px");
        b.style.setProperty("--tone", p.ribbonColor || p.road.color);
        b.append(ribbonFace(p.heading));
        b.addEventListener("focus", () => {
          if (b.matches(":focus-visible")) this.camera.reveal(p);
        });
        this.paper.append(b);
        return;
      }
      b.style.setProperty("--size", p.size + "px");
      b.style.setProperty("--cap", p.cap + "px");
      b.style.setProperty("--tone", p.road?.color || "#88632b");
      const legend = node("span", "legend");
      if (p.name) legend.append(node("span", "place-name", p.name));
      const headline = node("span", "place-heading", p.heading);
      if (p.heading.length > 23) headline.classList.add("smaller");
      legend.append(headline);
      const stage = p.sequence?.stages[p.sequence.index];
      const drawing = picture(
        stage ? art(stage.id) : p.src,
        p.src,
        this.model.winding,
      );
      b.append(drawing, legend);
      if (p.sequence) {
        b.classList.add("staged");
        headline.textContent = stage.name;
        b.setAttribute("aria-label", p.heading + ". " + stage.name);
      }
      // Flag color is independent of the road. Letters and the full team
      // name in the reader also distinguish teams without relying on color.
      if (p.team) {
        const pennant = node("span", "pennant", p.insignia);
        pennant.style.setProperty("--flag", p.ink);
        pennant.setAttribute("aria-hidden", "true");
        b.append(pennant);
      }
      if (p.badge) {
        const badge = picture(
          art(p.badge.id),
          art(p.badge.id),
          this.model.winding,
        );
        badge.className = "badge";
        b.append(badge);
      }
      b.title = [p.heading, p.team, p.badge?.name, p.relation]
        .filter(Boolean)
        .join(" · ");
      b.addEventListener("focus", () => {
        if (b.matches(":focus-visible")) this.camera.reveal(p);
      });
      if (this.mixer) this.listenAt(b, p);
      this.paper.append(b);
    }
    /** @param {AtlasRoute} r @returns {void} */
    mountRibbon(r) {
      const b = button(r.label, () => this.openRoad(r), "ribbon");
      r.marker = b;
      b.setAttribute("aria-haspopup", "dialog");
      b.textContent = "";
      b.style.setProperty("--tone", r.color);
      b.style.left = r.hub.x + "px";
      b.style.top = r.hub.y + "px";
      b.title = r.label;
      b.append(ribbonFace(r.label));
      b.addEventListener("focus", () => {
        if (b.matches(":focus-visible")) this.camera.reveal(r.hub);
      });
      this.paper.append(b);
    }

    // Highlight the active story without making landmarks move. Keep a
    // reference to the source node because resize replaces every map button.
    /** @param {HTMLElement} el @returns {void} */
    setCurrent(el) {
      this.currentElement = el;
      for (const place of this.places || []) {
        place.marker.classList.toggle("current", place.el === el);
      }
    }

    // On extended maps readers can follow the longest chain without having
    // to aim at the smaller overview labels. The full map is one Fit away.
    /** @returns {void} */
    mountJourney() {
      this.journey?.remove();
      this.journey = null;
      if (!this.plan.extended) return;
      const runs = this.plan.routes.map((road) =>
        road.places.filter((p) => p.extend),
      );
      const stops = this.model.winding
        ? this.places
        : runs.sort((a, b) => b.length - a.length)[0];
      if (!stops.length) return;
      if (!this.model.winding && stops[0].origin)
        stops.unshift(stops[0].origin);
      const bar = node("div", "journey");
      bar.setAttribute("role", "group");
      bar.setAttribute("aria-label", "Follow the extended road");
      let current = -1;
      const status = node("span", "journey-status");
      status.setAttribute("aria-live", "polite");
      const back = button("Previous stop", () => visit(current - 1), "plain");
      const next = button(
        "Follow the road",
        () => visit(current + 1),
        "primary",
      );
      /** @returns {void} */
      const display = () => {
        back.hidden = current < 1;
        status.hidden = current < 0;
        status.textContent =
          current < 0 ? "" : current + 1 + " / " + stops.length;
        const label =
          current < 0
            ? "Follow the road"
            : current === stops.length - 1
              ? "Overview"
              : "Next stop";
        next.textContent = label;
        next.setAttribute("aria-label", label);
      };
      /** @param {number} i @returns {void} */
      const visit = (i) => {
        if (i >= stops.length) {
          this.reset();
          return;
        }
        current = Math.max(i, 0);
        const stop = stops[current];
        this.camera.visit(stop);
        this.setCurrent(stop.el);
        display();
      };
      bar.append(back, status, next);
      this.frame.append(bar);
      this.journey = bar;
      // Selecting from search, a map drawing or the navigation strip must
      // always resume at the same stop, including after a chapter boundary.
      /** @param {AtlasStop} p @returns {void} */
      bar.sync = (p) => {
        current = stops.indexOf(p);
        display();
      };
      /** @returns {void} */
      bar.rewind = () => {
        current = -1;
        if (!this.dialog.open) this.setCurrent(null);
        display();
      };
      display();
    }

    // A non-modal floating reader can be moved by its top bar. Clamp to the
    // viewport, release on cancellation and leave the close button clickable.
    /** @param {HTMLElement} handle @returns {void} */
    makeMovable(handle) {
      const dialog = this.dialog;
      let drag;
      handle.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || this.plan.mobile || e.target.closest("button"))
          return;
        const rect = dialog.getBoundingClientRect();
        drag = {
          x: e.clientX - rect.x,
          y: e.clientY - rect.y,
          id: e.pointerId,
        };
        handle.setPointerCapture(e.pointerId);
        e.preventDefault();
      });
      handle.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        dialog.classList.add("positioned");
        dialog.style.left =
          geometry.clamp(
            e.clientX - drag.x,
            10,
            innerWidth - dialog.offsetWidth - 10,
          ) + "px";
        dialog.style.top =
          geometry.clamp(
            e.clientY - drag.y,
            10,
            innerHeight - dialog.offsetHeight - 10,
          ) + "px";
      });
      handle.addEventListener("lostpointercapture", () => {
        drag = null;
      });
    }

    // Reuse one dialog and keep the exact previous view (including search
    // text and scroll) while reading. Closing the reader clears this history.
    /**
     * @param {string} title
     * @param {HTMLElement} content
     * @param {HTMLElement|null} [focus]
     * @param {HTMLElement|null} [selected]
     * @returns {void}
     */
    show(title, content, focus = null, selected = null) {
      const dialog = this.dialog;
      if (dialog.open) {
        this.readerHistory.push({
          view: this.readerView,
          scroll: dialog.scrollTop,
          focus: this.shadowRoot.activeElement,
          selected: this.currentElement,
        });
        if (this.readerHistory.length > 24) this.readerHistory.shift();
      } else {
        this.readerHistory = [];
        this.returnTarget = this.shadowRoot.activeElement;
      }
      this.setCurrent(selected);
      const sheet = node("div", "sheet");
      const close = button(
        "Close",
        () => dialog.close(),
        "tool dismiss",
        "close",
      );
      const heading = node("h2", "", title);
      heading.id = "reader-title";
      const slot = content.querySelector(".title-slot");
      if (slot) slot.replaceWith(heading);
      else content.prepend(heading);
      const head = node("div", "reader-head");
      if (this.readerHistory.length) {
        head.append(
          button(
            "Back",
            () => {
              const last = this.readerHistory.pop();
              if (!last) return;
              this.readerView = last.view;
              dialog.replaceChildren(...last.view);
              this.setCurrent(last.selected);
              dialog.querySelector(".stage-panel")?.update();
              const place = this.places.find((p) => p.el === last.selected);
              if (this.model.winding && place) this.locate(place);
              dialog.scrollTop = last.scroll;
              const focusTarget =
                last.focus && dialog.contains(last.focus)
                  ? last.focus
                  : dialog.querySelector(".dismiss");
              focusTarget.focus({ preventScroll: true });
            },
            "plain reader-back",
          ),
        );
      }
      head.append(node("span", "reader-label", this.model.heading));
      if (this.model.reader === "floating") {
        head.title = "Drag this bar to move the window";
        this.makeMovable(head);
      }
      if (this.model.reader === "side") {
        const move = button(
          "Move panel",
          () => dialog.classList.toggle("left"),
          "plain swap",
        );
        move.title = "Move the panel to the other side";
        head.append(move);
      }
      head.append(close);
      sheet.append(content);
      this.readerView = [head, sheet];
      dialog.replaceChildren(...this.readerView);
      this.frame.classList.add("reading");
      if (this.mixer && !dialog.open) {
        const choice = selected && this.emitters.find((e) => e.id === selected);
        const fallback =
          choice &&
          window.RomanAudio.targets([choice], this.screen(), selected);
        this.mixer.read(true, fallback);
        this.cancelHover();
        this.touch = null;
      }
      if (!dialog.open) {
        if (this.model.reader === "modal") dialog.showModal();
        else dialog.show();
      }
      if (dialog.classList.contains("positioned")) {
        dialog.style.top =
          Math.max(
            10,
            Math.min(
              parseFloat(dialog.style.top),
              innerHeight - dialog.offsetHeight - 10,
            ),
          ) + "px";
      }
      dialog.scrollTop = 0;
      (focus || close).focus({ preventScroll: true });
    }
    /**
     * Stages only swap a single WebP and its caption. Never call layout(),
     * rebuild the paper or reset the camera to advance time. Both controls
     * read the same object, even if the reader was opened before a resize.
     * @param {AtlasStop} place
     * @param {boolean} [compact]
     * @returns {HTMLElement}
     */
    stageControls(place, compact = false) {
      const panel = node("div", compact ? "stage-deck" : "stage-panel");
      panel.setAttribute("role", "group");
      panel.setAttribute("aria-label", "Illustration stages");
      const { stages } = place.sequence;
      const info = node("p", "stage-summary");
      const count = node("span", "stage-count");
      count.setAttribute("aria-live", "polite");
      const before = button("Previous stage", () => step(-1), "plain");
      const after = button("Next stage", () => step(1), "primary");
      const controls = node("div", "stage-buttons");
      controls.append(before, count, after);
      if (!compact) panel.append(info);
      panel.append(controls);

      // Obtain the live marker instead of closing over a possibly stale
      // button. Only a reader of this very place should change its hero.
      /** @param {number} delta @returns {void} */
      const step = (delta) => {
        const p = this.places.find((item) => item.el === place.el);
        if (!p?.sequence) return;
        const index =
          (p.sequence.index + delta + stages.length) % stages.length;
        p.sequence.index = index;
        this.emitter(p);
        this.invalidate();
        const stage = stages[index];
        p.marker.querySelector("img").src = art(stage.id);
        p.marker.querySelector(".place-heading").textContent = stage.name;
        p.marker.setAttribute("aria-label", p.heading + ". " + stage.name);
        p.marker.title = stage.name;
        if (p.main) this.deck?.update();
        if (this.dialog.open && this.currentElement === p.el) {
          this.dialog.querySelector(".stage-panel")?.update();
        }
        this.dispatchEvent(
          new CustomEvent("atlas-stage", {
            bubbles: true,
            detail: { id: p.id, stage: stage.id, index, count: stages.length },
          }),
        );
      };
      /** @returns {void} */
      panel.update = () => {
        const index = place.sequence.index;
        const stage = stages[index];
        count.textContent = index + 1 + " / " + stages.length;
        info.textContent = stage.name + ". " + stage.purpose;
        const hero = panel.closest(".story")?.querySelector(".hero");
        if (hero) hero.src = art(stage.id);
      };
      panel.update();
      return panel;
    }
    /** @param {AtlasStop} place @returns {void} */
    openPlace(place) {
      const p = this.places.find((n) => n.el === place.el) || place;
      const story = node("article", "story");
      story.style.setProperty(
        "--tone",
        p.ribbonColor || p.road?.color || "#856123",
      );
      if (p.road)
        story.append(
          button(p.road.label, () => this.openRoad(p.road), "route-name"),
        );
      const stage = p.sequence?.stages[p.sequence.index];
      if (!p.ribbon) {
        const image = picture(stage ? art(stage.id) : p.src, p.src);
        image.className = "hero";
        story.append(image);
      }
      if (p.name) story.append(node("div", "place-name", p.name));
      story.append(node("div", "title-slot"));
      if (p.sequence) story.append(this.stageControls(p));
      const prose = details(p.el);
      story.append(prose);
      // The collection doubles as an illustrated reference. Do not inject
      // sample scenarios into a storyteller's map unless they opt in.
      const entry = catalog?.find(p.src);
      if (attr(this.source, "show-ideas") === "on" && entry?.example) {
        const panel = node("section", "idea-panel");
        panel.append(node("h3", "", entry.idea), node("p", "", entry.example));
        const tags = node("div", "idea-tags");
        for (const tag of entry.tags)
          tags.append(button(tag, () => this.openIndex(tag), "idea-tag"));
        if (entry.tags.length > 10) {
          const extra = Array.from(tags.children).slice(8);
          const toggle = button(
            "More ideas",
            () => {
              const open = toggle.getAttribute("aria-expanded") !== "true";
              reveal(open);
              if (open) extra[0].focus();
            },
            "idea-tag",
          );
          /** @param {boolean} open @returns {void} */
          const reveal = (open) => {
            for (const b of extra) b.hidden = !open;
            toggle.setAttribute("aria-expanded", String(open));
            toggle.textContent = open
              ? "Show fewer"
              : "Show " + extra.length + " more";
            toggle.setAttribute("aria-label", toggle.textContent + " ideas");
          };
          reveal(false);
          tags.append(toggle);
        }
        panel.append(node("strong", "", "Explore related ideas"), tags);
        // The collection has a one-paragraph purpose followed by file links.
        // On an authored map, preserve the entire narrative as a unit.
        if (
          prose.children[1]?.tagName === "P" &&
          prose.children[1].querySelector("code")
        )
          prose.children[0].after(panel);
        else story.append(panel);
      }
      if (p.ribbon) {
        // A label doubles as a small directory of its outgoing branches.
        for (const destination of this.places)
          if (destination.origin === p) story.append(this.row(destination));
      }
      const notes = [
        p.team,
        p.relation,
        p.crossing?.name,
        p.badge?.name,
      ].filter(Boolean);
      if (notes.length) story.append(node("p", "notations", notes.join(" · ")));
      if (p.origin) {
        const origin = button(
          "From " + p.origin.heading,
          () => this.openPlace(p.origin),
          "plain origin",
        );
        story.append(origin);
      }
      const strip = node("footer", "reader-nav");
      strip.append(button("Back to map", () => this.dialog.close(), "plain"));
      if (this.model.winding) {
        const index = this.places.indexOf(p);
        const next = this.places[index + 1];
        if (index > 0)
          strip.append(
            button(
              "Previous",
              () => this.openPlace(this.places[index - 1]),
              "plain",
            ),
          );
        strip.append(
          next
            ? button("Next place", () => this.openPlace(next), "primary")
            : button(
                "First place",
                () => this.openPlace(this.places[0]),
                "primary",
              ),
        );
      } else if (p.road) {
        const index = p.road.places.findIndex((z) => z.el === p.el);
        const next = p.road.places[index + 1];
        strip.append(
          next
            ? button("Next place", () => this.openPlace(next), "primary")
            : button("Place index", () => this.openIndex(), "primary"),
        );
      } else
        strip.append(
          button("Explore the roads", () => this.openIndex(), "primary"),
        );
      story.append(strip);
      this.show(p.heading, story, null, p.el);
      if (this.model.winding) this.locate(p);
      this.dispatchEvent(
        new CustomEvent("atlas-select", {
          bubbles: true,
          detail: { id: p.id, heading: p.heading },
        }),
      );
    }
    // Reuse the normal reader. The selected place stays visible to one
    // side of it, even when the user jumps hundreds of landmarks at once.
    /** @param {AtlasStop} p @returns {void} */
    locate(p) {
      this.journey?.sync(p);
      this.lastVisited = p.marker;
      if (this.plan.mobile) {
        p.marker.scrollIntoView({ block: "center", inline: "nearest" });
        return;
      }
      this.camera.visit(p);
      if (this.model.reader === "side" && this.dialog.open) {
        const s = this.camera.state;
        const left = p.x * s.scale + s.x <= this.view.clientWidth / 2;
        this.dialog.classList.toggle("left", !left);
      }
    }
    /**
     * @param {AtlasStop} p
     * @param {AtlasArt|null} [entry]
     * @returns {HTMLButtonElement}
     */
    row(p, entry = null) {
      const b = button(p.heading, () => this.openPlace(p), "entry");
      b.textContent = "";
      const stage = p.sequence?.stages[p.sequence.index];
      if (p.ribbon) {
        const miniature = node("span", "ribbon-key");
        miniature.style.color = p.ribbonColor || p.road.color;
        miniature.append(ribbonFace("").firstChild);
        b.append(miniature);
      } else b.append(picture(stage ? art(stage.id) : p.src, p.fallback, true));
      const text = node("span");
      text.append(node("strong", "", p.heading));
      if (p.name) text.append(node("small", "", p.name));
      if (entry?.idea && entry.idea !== p.heading) {
        text.append(node("small", "entry-idea", entry.idea));
        b.setAttribute(
          "aria-label",
          [p.heading, p.name, entry.idea].filter(Boolean).join(". "),
        );
      }
      b.append(text);
      return b;
    }
    /** @param {AtlasRoute} road @returns {void} */
    openRoad(road) {
      const page = node("div", "directory");
      page.style.setProperty("--tone", road.color);
      page.append(node("span", "title-slot"));
      for (const p of road.places) page.append(this.row(p));
      page.append(button("All places", () => this.openIndex(), "plain"));
      this.show(road.label, page);
    }
    // Empty queries keep the map's original route order. Searches rank
    // all places together, including author-written labels and stories.
    // Build once per panel so Back also restores the query and scroll.
    /** @param {string} [initial] @returns {void} */
    openIndex(initial = "") {
      const page = node("div", "directory");
      const field = node("input");
      field.type = "search";
      field.placeholder = "Search places, ideas or purposes";
      field.value = initial;
      field.setAttribute("aria-label", field.placeholder);
      const search = node("label", "search");
      search.append(icon("search"), field);
      const list = node("div", "index-list");
      const status = node("div", "index-status");
      status.setAttribute("role", "status");
      const intro = node("div", "index-info");
      intro.append(status);
      // Don't append a user's query to a custom guide or send it to a
      // search service. A local deep link opens only on explicit navigation.
      const finder =
        this.model.guide === file("guide.html") && catalog
          ? node(
              "a",
              "",
              "Find art in all " + catalog.entries.length + " landmarks",
            )
          : null;
      if (finder) intro.append(finder);
      const routes = [null, ...this.plan.routes];
      /** @param {AtlasRoute|null} route @returns {AtlasStop[]} */
      const onRoute = (route) => (route ? route.places : [this.places[0]]);
      let rank;
      /** @returns {AtlasSearch} */
      const compile = () => {
        const records = routes.flatMap((route) =>
          onRoute(route).map((p) => ({
            place: p,
            entry: catalog?.find(p.src),
            label: p.heading,
            name: p.name,
            id: p.id,
            group: route?.label,
            keywords: [
              p.keywords,
              p.team,
              p.insignia,
              p.relation,
              p.ribbon ? "ribbon label junction" : "",
            ].join(" "),
            text: [
              p.el.textContent,
              p.badge?.search,
              p.crossing?.search,
              p.sequence?.stages.map((e) => e.search).join(" "),
            ].join(" "),
          })),
        );
        if (catalog?.makeIndex) return catalog.makeIndex(records);
        // The component also works with no catalog or an older one.
        return (q) =>
          records.filter((r) => {
            const text = [
              r.label,
              r.name,
              r.id,
              r.group,
              r.keywords,
              r.text,
              r.entry?.search,
            ].join(" ");
            return catalog
              ? catalog.matches(text, q)
              : text.toLowerCase().includes(q.toLowerCase());
          });
      };
      /** @returns {void} */
      const render = () => {
        const q = field.value.trim();
        list.replaceChildren();
        if (finder) {
          const url = new URL(this.model.guide);
          if (q) url.searchParams.set("idea", q);
          url.hash = "finder";
          finder.href = url.href;
        }
        if (q) {
          if (!rank) rank = compile();
          const hits = rank(q);
          status.textContent = hits.length
            ? hits.length +
              (hits.length === 1 ? " match" : " matches") +
              " on this map"
            : "No matches. Try fewer words.";
          for (const { place, entry } of hits)
            list.append(this.row(place, entry));
        } else {
          status.textContent = this.places.length + " places on this map";
          for (const route of routes) {
            if (route) {
              const h = node("h3", "", route.label);
              h.style.color = route.color;
              list.append(h);
            }
            for (const p of onRoute(route)) list.append(this.row(p));
          }
        }
      };
      field.addEventListener("input", render);
      field.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || e.isComposing) return;
        // Opening the story moves focus to Close. Consume the keystroke
        // here so the browser cannot activate that button with the same Enter.
        e.preventDefault();
        if (!e.repeat) list.querySelector("button")?.click();
      });
      render();
      // Keep the author entry within reach even in the full 296-place index.
      if (!this.editing)
        intro.append(button("Edit map", () => this.edit(), "plain"));
      page.append(search, intro, list);
      this.show("Place index", page, field);
    }
    /** @param {string} title @param {string} msg @returns {void} */
    info(title, msg) {
      const content = node("article", "directory");
      content.append(node("p", "", msg));
      this.show(title, content);
    }
    /** @returns {void} */
    help() {
      const msg = this.plan.mobile
        ? "Scroll along the roads. Tap a landmark for its story or a ribbon for the places on that road."
        : "Select a landmark to read its story. Select a ribbon to explore one road. Scroll or use + and − to zoom. Drag to pan. Press 0 to fit the map, I for the index, and Escape to close a story.";
      const sounds = !this.mixer
        ? ""
        : this.plan.mobile
          ? " Tap the speaker to control sound. Tap or focus a place to hear it. M switches sound on or off."
          : " Click the map or tap the speaker to unlock sound. Pause over a place or focus it to listen. M mutes or restores sound.";
      const travel = this.traffic
        ? " Zoom in to see travelers. At closer range you can hear them pass."
        : "";
      const content = node("article", "directory");
      content.append(
        node("p", "", msg + sounds + travel + " Press E to edit a local copy."),
        button("Edit map", () => this.edit(), "primary"),
      );
      // Only offer the bundled lessons when the author kept our own
      // manual. A site with a custom guide owns its navigation.
      if (this.model.guide === file("guide.html")) {
        const lesson = node("a", "plain", "Build your first atlas");
        lesson.href = file("tutorial.html");
        lesson.style.marginInlineStart = "1em";
        content.append(lesson);
      }
      this.show("How to explore", content);
    }
  }

  // Distinct constructors are required by the Custom Elements registry.
  for (const tag of ["atlas-capital", "atlas-road", "atlas-place"]) {
    if (!customElements.get(tag))
      customElements.define(tag, class extends HTMLElement {});
  }
  if (!customElements.get("roman-atlas"))
    customElements.define("roman-atlas", RomanAtlas);
})();
