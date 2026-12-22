/**
 * Roman Atlas | on-demand map editor
 *
 * No build, framework or server. The editable model is a real, inert
 * <roman-atlas> inside a template document. Only the viewer renders it.
 * This file owns transactions, tools and hit targets in the shadow tree.
 * Nothing from the interface gets written into the author's document.
 */
/** @typedef {{file:(name:string)=>string, editorFile:(name:string)=>string, readAtlas:(source:HTMLElement)=>AtlasModel, ribbonFace:(text:string)=>DocumentFragment}} AtlasEditorAPI */
/** @typedef {{lang:string, title:string, meta:string[], refs:string[], rootHooks?:string, bodyHooks?:string}} AtlasPage */
/** @typedef {{map:HTMLElement, page:AtlasPage}} AtlasHTML */
/** @typedef {{markup:string, page:AtlasPage, slot?:number, segment?:boolean}} AtlasSnapshot */
/** @typedef {{position?:string, extend?:string, branch?:string, from?:string, spacing?:string}} AtlasSlotHints */
/** @typedef {AtlasSlotHints & {road?:HTMLElement, anchor?:HTMLElement, before?:HTMLElement, el?:HTMLElement, path?:string, region?:string}} AtlasSlot */
/** @typedef {AtlasArt|{id:"ribbon",family:string,name:string,idea:string,purpose:string}} AtlasChoice */
/** @typedef {{typing?:HTMLElement, light?:boolean|string, focus?:boolean, segment?:boolean, reset?:boolean}} AtlasEditorOptions */
/** @typedef {{x0:number, x1:number, y0:number, y1:number}} AtlasBox */
/** @typedef {() => HTMLElement|void} AtlasMutation */
(function (root) {
  "use strict";
  const catalog = root.RomanAtlasBuildings;
  const geometry = root.RomanAtlasLayout;
  const quarters = {
    nw: "Top left",
    ne: "Top right",
    sw: "Bottom left",
    se: "Bottom right",
  };
  const positions = ["outer", "inner", "side"];
  const relative = {
    up: "above",
    right: "right of",
    down: "below",
    left: "left of",
  };
  const sideLabels = {
    up: "Above",
    right: "Right",
    down: "Below",
    left: "Left",
  };
  // This is a structural stop, not a 297th WebP. Offer it only where
  // a complete place can be inserted, never in marker or stage pickers.
  const ribbonEntry = Object.freeze({
    id: "ribbon",
    name: "Ribbon label",
    family: "Map elements",
    idea: "Name a junction or a new path",
    purpose: "Place a label, then branch out from it.",
  });
  /** @param {string} query @returns {boolean} */
  function ribbonMatch(query) {
    const text = query
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .trim();
    const tags =
      "ribbon label banner sign signpost junction title heading text road name branch chapter section route marker map element flag divider".split(
        " ",
      );
    return (
      !query ||
      (!!text &&
        text
          .split(/\s+/)
          .every((word) =>
            tags.some((t) => t.startsWith(word) || t + "s" === word),
          ))
    );
  }
  const palette = { jade: "Jade", blue: "Blue", plum: "Plum", red: "Red" };
  const turns = { auto: "Automatic", left: "Left", right: "Right" };
  const spacingLabels = { normal: "Normal", wide: "Wide", double: "Double" };
  const directions = {
    both: "Both ways",
    forward: "Forward",
    reverse: "Reverse",
    none: "No traffic",
  };
  const travelers = {
    soldier: "Legionary",
    courier: "Courier",
    peasant: "Farmer",
    worker: "Porter",
    merchant: "Merchant",
    scholar: "Scholar",
    magistrate: "Magistrate",
    runner: "Messenger",
  };
  /** @param {Element} el @returns {string} */
  const tag = (el) => el.localName;
  /** @param {Element} el @param {string} key @returns {string} */
  const value = (el, key) => el.getAttribute(key) || "";
  /** @param {HTMLElement} el @returns {string} */
  const label = (el) =>
    value(el, "heading") ||
    value(el, "label") ||
    value(el, "name") ||
    "Untitled";
  /** @param {string} str @returns {string[]} */
  const words = (str) => str.trim().split(/\s+/).filter(Boolean);
  /** @param {ParentNode} el @param {string} q @returns {HTMLElement[]} */
  const all = (el, q) => Array.from(el.querySelectorAll(q));
  /** @param {ParentNode} el @param {string} t @returns {HTMLElement[]} */
  const children = (el, t) =>
    Array.from(el.children).filter((n) => tag(n) === t);
  /** @param {HTMLElement} el @returns {HTMLElement[]} */
  const roads = (el) => children(el, "atlas-road");
  /** @param {HTMLElement} el @returns {HTMLElement[]} */
  const places = (el) => children(el, "atlas-place");
  /** @param {HTMLElement} el @returns {AtlasArt|undefined} */
  const artFor = (el) => catalog.find(value(el, "src"));
  /**
   * @param {HTMLElement} el
   * @param {string} key
   * @param {string|number|null|undefined} v
   * @returns {void}
   */
  const set = (el, key, v) =>
    v == null || v === "" ? el.removeAttribute(key) : el.setAttribute(key, v);
  /** @param {string} region @returns {string} */
  const angle = (region) => (region.endsWith("e") ? "right" : "left");
  const svgNS = "http://www.w3.org/2000/svg";
  const drawings = {
    undo: "M9 5 3 11l6 6M3 11h11q6 0 6 6v2",
    redo: "M15 5l6 6-6 6m6-6H10q-6 0-6 6v2",
    canvas: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16",
    code: "m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18",
    download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    open: "M2 18V5h8l3 3h8v3M2 20l3-9h17l-3 9z",
    view: "M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    add: "M12 4v16M4 12h16",
    close: "M5 5l14 14M5 19 19 5",
    connect:
      "M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 6h7a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h7",
    move: "M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3",
    copy: "M9 9h11v12H9z M5 15H3V3h12v2",
    remove: "M3 6h18M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7",
    menu: "M4 6h16M4 12h16M4 18h16",
    down: "m5 9 7 7 7-7",
    up: "m5 15 7-7 7 7",
    check: "m4 12 5 5L20 6",
    panel: "M3 4h18v16H3z M14 4v16",
    search: "M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0",
  };
  /**
   * @param {string} type
   * @param {string} [css]
   * @param {string} [text]
   * @returns {HTMLElement}
   */
  function box(type, css, text) {
    const n = document.createElement(type);
    if (css) n.className = css;
    if (text != null) n.textContent = text;
    return n;
  }
  /** @param {string} key @returns {SVGSVGElement} */
  function glyph(key) {
    const i = document.createElementNS(svgNS, "svg");
    i.setAttribute("viewBox", "0 0 24 24");
    i.setAttribute("class", "icon");
    i.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", drawings[key]);
    i.append(path);
    return i;
  }
  /**
   * @param {string} text
   * @param {() => void} fn
   * @param {string|null} [icon]
   * @param {string} [css]
   * @returns {HTMLButtonElement}
   */
  function button(text, fn, icon, css = "") {
    const b = box("button", "ed-btn " + css);
    b.type = "button";
    b.title = text;
    b.setAttribute("aria-label", text);
    if (icon) b.append(glyph(icon));
    if (!css.includes("icon-only")) b.append(box("span", "", text));
    b.addEventListener("click", fn);
    return b;
  }
  /**
   * @param {string} name
   * @param {() => void} fn
   * @param {string} icon
   * @returns {HTMLButtonElement}
   */
  const mini = (name, fn, icon) => button(name, fn, icon, "icon-only");
  /** @param {...(Node|false|null|undefined)} nodes @returns {HTMLElement} */
  function group(...nodes) {
    const row = box("div", "ed-row");
    row.append(...nodes.filter(Boolean));
    return row;
  }
  /**
   * @param {string} name
   * @param {HTMLElement} input
   * @returns {HTMLLabelElement}
   */
  function labelField(name, input) {
    const n = box("label", "ed-field");
    n.append(box("span", "", name), input);
    input.setAttribute("aria-label", name);
    return n;
  }
  /**
   * @param {string} name
   * @param {Record<string,string>} options
   * @param {string} current
   * @param {(value:string)=>void} fn
   * @returns {HTMLElement}
   */
  function select(name, options, current, fn) {
    const input = box("select");
    if (current && !Object.hasOwn(options, current))
      options = { ...options, [current]: current };
    for (const [v, t] of Object.entries(options)) input.add(new Option(t, v));
    if (current != null && Object.hasOwn(options, current))
      input.value = current;
    input.addEventListener("change", () => fn(input.value));
    return labelField(name, input);
  }
  /** @param {string} text @returns {HTMLElement} */
  const hint = (text) => box("p", "ed-hint", text);
  /**
   * @param {string} title
   * @param {...Node} content
   * @returns {HTMLDetailsElement}
   */
  function fold(title, ...content) {
    const panel = box("details", "ed-fold");
    panel.append(box("summary", "", title), ...content);
    return panel;
  }
  /** @param {HTMLElement} [el] @returns {void} */
  function scrollToRow(el) {
    el?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }

  // Coalesce a typing burst into one undo. Bound retained markup in
  // characters, keeping at least two steps even for the collection.
  const historyLimits = Object.freeze({
    typingMs: 900,
    minSteps: 2,
    maxSteps: 70,
    characters: 6000000,
  });
  // Read files in an inert template. Only sanitized story nodes reach
  // editing hosts, and the original head travels separately with undo.
  const parts = "atlas-capital,atlas-road,atlas-place";
  const nodes = new Set(
    words(
      "p h2 h3 h4 h5 h6 q blockquote cite pre code kbd em strong b i s br hr ul ol li details summary small sup sub mark a figure img figcaption abbr dl dt dd table thead tbody tfoot tr td th caption span div section u time",
    ),
  );
  /** @param {ParentNode} tree @returns {void} */
  function safeStory(tree) {
    for (const el of all(tree, "*")) {
      if (
        !nodes.has(tag(el)) ||
        el.namespaceURI !== "http://www.w3.org/1999/xhtml"
      ) {
        if (
          [
            "script",
            "style",
            "object",
            "iframe",
            "template",
            "svg",
            "math",
          ].includes(tag(el))
        )
          el.remove();
        else el.replaceWith(...el.childNodes);
        continue;
      }
      for (const { name, value: v } of [...el.attributes]) {
        const url =
          (name === "src" && tag(el) === "img") ||
          (name === "href" && tag(el) === "a");
        if (url && usable(v, name === "src")) continue;
        if (
          ![
            "title",
            "open",
            "alt",
            "lang",
            "dir",
            "datetime",
            "colspan",
            "rowspan",
            "start",
          ].includes(name)
        )
          el.removeAttribute(name);
      }
    }
  }
  /** @param {string} str @param {boolean} [image] @returns {boolean} */
  function usable(str, image = false) {
    const clean = str.replace(/[\u0000-\u0020]/g, "");
    return (
      !/^[a-z][a-z0-9+.-]*:/i.test(clean) ||
      /^(https?|file):/i.test(clean) ||
      (image &&
        /^data:image\/(png|webp|gif|jpeg|avif|svg\+xml)[;,]/i.test(clean))
    );
  }
  /** @param {string} text @returns {DocumentFragment} */
  function template(text) {
    const t = box("template");
    t.innerHTML = text;
    return t.content;
  }
  /** @param {HTMLElement} map @returns {void} */
  function cleanMap(map) {
    for (const el of [map, ...all(map, parts)]) {
      for (const a of [...el.attributes]) {
        if (
          /^on|^is$|^srcdoc$/i.test(a.name) ||
          (["src", "background", "guide", "companion"].includes(a.name) &&
            !usable(a.value, true))
        )
          el.removeAttribute(a.name);
      }
      if (el === map || tag(el) === "atlas-road") {
        const allowed =
          el === map ? ["atlas-capital", "atlas-road"] : ["atlas-place"];
        for (const c of [...el.children])
          if (!allowed.includes(tag(c))) c.remove();
      } else safeStory(el);
    }
  }
  // The shell and map travel together in a snapshot. Head nodes are only
  // serialized, never installed into this page. Keep paths relative for
  // offline use. Files opened from disk can reference the six local modules,
  // while a page being edited in place retains its own trusted head.
  const scripts = [
    "buildings.js",
    "layout.js",
    "synth-provider.js",
    "audio.js",
    "travelers.js",
    "atlas.js",
  ];
  /** @param {unknown} s @returns {string} */
  const attrText = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  /**
   * @param {ParentNode} head
   * @param {string} [lang]
   * @param {boolean} [trusted]
   * @returns {AtlasPage}
   */
  function shell(head, lang = "en", trusted = false) {
    const refs = [],
      meta = [],
      runtime = new Map();
    for (const el of head.children) {
      const type = tag(el);
      if (!["meta", "link", "style", "script"].includes(type)) continue;
      if (el.hasAttribute("data-atlas-tool") || el.hasAttribute("http-equiv"))
        continue;
      const src = value(el, "src");
      const file = src.split(/[?#]/)[0].split("/").pop();
      if (type === "script") {
        if (
          !trusted &&
          (!scripts.includes(file) ||
            !/^(?:[\w.-]+\/)*[\w.-]+(?:[?#].*)?$/.test(src))
        )
          continue;
        if (scripts.includes(file)) runtime.set(file, src);
        if (!trusted) {
          // Rebuild the dependency order once, even for a partial page.
          continue;
        }
      }
      if (
        type === "link" &&
        (!usable(value(el, "href")) ||
          ![
            "stylesheet",
            "icon",
            "preload",
            "preconnect",
            "shortcut icon",
          ].includes(el.rel))
      )
        continue;
      if (!trusted)
        for (const a of [...el.attributes])
          if (/^on|^is$/i.test(a.name)) el.removeAttribute(a.name);
      (type === "meta" ? meta : refs).push(el.outerHTML);
    }
    if (!meta.some((s) => /charset=/i.test(s)))
      meta.unshift('<meta charset="utf-8">');
    if (!meta.some((s) => /viewport/i.test(s)))
      meta.push(
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
      );
    if (!trusted || !runtime.size) {
      // The editor already has these modules in memory. A downloaded page
      // has to bootstrap itself, including dependencies omitted on import.
      const main = (
        runtime.get("atlas.js") ||
        runtime.values().next().value ||
        ""
      ).split(/[?#]/)[0];
      const base = main.slice(0, main.lastIndexOf("/") + 1);
      for (const f of scripts)
        refs.push(
          '<script defer="" src="' +
            attrText(runtime.get(f) || base + f) +
            '"></script>',
        );
    }
    return {
      lang,
      meta,
      refs,
      title: head.querySelector("title")?.textContent || "",
    };
  }
  // Template parsing deliberately discards the document wrappers. Recover
  // only presentation hooks used by theme selectors, never event handlers.
  /** @param {string} text @param {string} kind @returns {Element|null} */
  function wrapper(text, kind) {
    const start =
      kind === "html"
        ? /<html\b((?:[^"'<>]|"[^"]*"|'[^']*')*)>/i
        : /<body\b((?:[^"'<>]|"[^"]*"|'[^']*')*)>/i;
    const match = text.match(start);
    return match
      ? template("<span " + match[1] + "></span>").firstElementChild
      : null;
  }
  /** @param {Element|null} node @returns {string} */
  function themeHooks(node) {
    if (!node) return "";
    return Array.from(node.attributes)
      .filter((a) => /^(?:id|class|dir|style|data-[\w.-]+)$/.test(a.name))
      .map((a) => " " + a.name + '="' + attrText(a.value) + '"')
      .join("");
  }
  /** @param {string} text @param {boolean} [original] @returns {AtlasHTML} */
  function readPage(text, original = false) {
    const t = template(text),
      maps = all(t, "roman-atlas");
    if (maps.length !== 1)
      throw Error("Choose an HTML file with exactly one Roman Atlas map.");
    const map = maps[0];
    // Reject misplaced stops before cleaning unknown wrappers. Otherwise
    // a plausible preview can silently replace the draft with fewer places.
    for (const el of all(map, parts)) {
      const parent = tag(el) === "atlas-place" ? "atlas-road" : "roman-atlas";
      if (tag(el.parentElement) !== parent)
        throw Error(
          "Move <" +
            tag(el) +
            "> directly inside <" +
            parent +
            "> before opening this map.",
        );
    }
    cleanMap(map);
    const html = original ? document.documentElement : wrapper(text, "html");
    const body = original ? document.body : wrapper(text, "body");
    const page = shell(
      original ? document.head : t,
      html?.lang || "en",
      original,
    );
    page.rootHooks = themeHooks(html);
    page.bodyHooks = themeHooks(body);
    return { map, page };
  }
  // Whitespace around elements can be indented. Never reflow mixed text,
  // inline links, literal code or a preformatted block within a story.
  /** @param {HTMLElement} map @param {string} [indent] @returns {string} */
  function formatMap(map, indent = "") {
    const out = [];
    /** @param {HTMLElement} el @param {string} pad @returns {void} */
    const write = (el, pad) => {
      const attrs = Array.from(
        el.attributes,
        (a) => a.name + '="' + attrText(a.value) + '"',
      );
      let line = pad + "<" + tag(el);
      for (const a of attrs) {
        if (
          line.length + a.length > 105 &&
          line.length > pad.length + tag(el).length + 1
        ) {
          out.push(line);
          line = pad + "    " + a;
        } else line += " " + a;
      }
      out.push(line + ">");
      const structural = el === map || tag(el) === "atlas-road";
      if (structural) {
        for (const item of el.children) write(item, pad + "  ");
      } else {
        const mixed = Array.from(el.childNodes).some(
          (n) => n.nodeType === 3 && n.data.trim(),
        );
        if (mixed) out.push(pad + "  " + el.innerHTML.trim());
        else
          for (const item of el.children) out.push(pad + "  " + item.outerHTML);
      }
      out.push(pad + "</" + tag(el) + ">");
    };
    write(map, indent);
    return out.join("\n");
  }
  /** @param {HTMLElement} map @param {AtlasPage} page @returns {string} */
  function exportPage(map, page) {
    return [
      "<!doctype html>",
      '<html lang="' + attrText(page.lang) + '"' + page.rootHooks + ">",
      "<head>",
      ...page.meta.map((s) => "  " + s),
      "  <title>" + attrText(page.title || label(map)) + "</title>",
      ...page.refs.map((s) => "  " + s),
      "</head>",
      "<body" + page.bodyHooks + ">",
      formatMap(map, "  "),
      "</body>",
      "</html>",
      "",
    ].join("\n");
  }
  /** @param {HTMLElement} map @param {HTMLElement} el @returns {string} */
  function freshID(map, el) {
    if (el.id) return el.id;
    const taken = new Set(all(map, "[id]").map((n) => n.id));
    const base =
      value(el, "kind") === "ribbon"
        ? "ribbon"
        : artFor(el)?.id || (tag(el) === "atlas-capital" ? "capital" : "place");
    let id = base,
      i = 1;
    while (taken.has(id)) id = base + "-" + ++i;
    return (el.id = id);
  }
  // Change positions independently of identity. A swapped-in place keeps
  // its own story, ID and explicit links. Only its slot belongs to the road.
  /** @param {HTMLElement} el @returns {AtlasSlotHints} */
  const slotOf = (el) => ({
    position: value(el, "position"),
    extend: value(el, "extend"),
    branch: value(el, "branch"),
    from: value(el, "from"),
    spacing: value(el, "spacing"),
  });
  /** @param {HTMLElement} el @param {AtlasSlotHints} slot @returns {void} */
  function giveSlot(el, slot) {
    // For a branch its parent is part of its position. Ordinary cross-road
    // links still travel with the story when two regular seats are swapped.
    if (slot.branch || value(el, "branch"))
      set(el, "from", slot.branch ? slot.from : "");
    set(el, "branch", slot.branch);
    set(el, "spacing", slot.branch ? slot.spacing : "");
    set(el, "position", slot.position);
    set(el, "extend", slot.extend);
  }
  /** @param {HTMLElement} el @returns {void} */
  function resetLink(el) {
    el.removeAttribute("from");
    el.removeAttribute("branch");
    el.removeAttribute("spacing");
  }
  /** @param {HTMLElement} a @param {HTMLElement} b @returns {void} */
  function swap(a, b) {
    if (a === b) return;
    const hold = a.ownerDocument.createComment("swap");
    const one = slotOf(a),
      two = slotOf(b);
    a.replaceWith(hold);
    b.replaceWith(a);
    hold.replaceWith(b);
    giveSlot(a, two);
    giveSlot(b, one);
  }
  /** @param {HTMLElement} road @returns {void} */
  function fixRoad(road) {
    const stops = places(road);
    if (!stops.length) {
      road.remove();
      return;
    }
    const first = stops.find((p) => !value(p, "branch"));
    if (first) first.removeAttribute("extend");
    for (const stop of stops)
      if (value(stop, "extend") && value(road, "region"))
        set(stop, "extend", angle(value(road, "region")));
  }
  /** @param {HTMLElement} map @param {HTMLElement[]} els @returns {void} */
  function removeLinks(map, els) {
    const ids = new Set(els.map((el) => el.id).filter(Boolean));
    for (const p of all(map, "atlas-place[from]"))
      if (ids.has(value(p, "from"))) resetLink(p);
  }

  class Editor {
    /** @param {AtlasHost} app @param {AtlasEditorAPI} api @constructor */
    constructor(app, api) {
      this.app = app;
      this.api = api;
      this.original = readPage(app.outerHTML, true);
      this.key = app.draftKey;
      this.undoStack = [];
      this.redoStack = [];
      this.target = null;
      this.action = null;
      this.mode = "canvas";
      this.stored = null;
      // The reader preview replaces the editing frame. Keep this safety
      // net with the draft itself and only attach it while storage fails.
      /** @param {BeforeUnloadEvent} e @returns {void} */
      this.protectDraft = (e) => {
        e.preventDefault();
        e.returnValue = true;
      };
    }
    /** @param {boolean} resume @returns {Promise<void>} */
    async enter(resume) {
      if (!this.source) {
        const draft = resume ? localStorage.getItem(this.key) : null;
        this.stored = draft;
        const { map, page } = draft ? readPage(draft) : this.original;
        this.api.readAtlas(map);
        this.source = map;
        this.page = page;
        // A tutorial can point straight at one named stop with ?edit=loop.
        // Plain ?edit still opens the map settings, as do missing IDs.
        const requested = new URLSearchParams(location.search).get("edit");
        this.target =
          (requested &&
            all(map, "atlas-place").find((p) => p.id === requested)) ||
          map;
        this.locateFirst = this.target !== map;
        this.current = this.snapshot();
        this.saved = draft ? "Draft saved" : "Local copy";
      }
      if (!this.sheet) {
        this.sheet = box("link");
        this.sheet.rel = "stylesheet";
        this.sheet.href = this.api.editorFile("editor.css");
        await new Promise((resolve, reject) => {
          this.sheet.onload = resolve;
          /** @returns {void} */
          this.sheet.onerror = () =>
            reject(Error("Keep editor.css beside atlas.js."));
          this.app.shadowRoot.append(this.sheet);
        });
      }
      if (!this.app.isConnected) return;
      this.editing = true;
      this.app.refresh();
    }
    /** @returns {void} */
    dispose() {
      this.pendingFile = null;
      clearTimeout(this.messageTimer);
      window.removeEventListener("beforeunload", this.protectDraft);
      this.sheet?.remove();
      this.editing = false;
    }
    /** @returns {void} */
    view() {
      this.pendingFile = null;
      this.endAction();
      this.editing = false;
      this.mode = "canvas";
      this.app.refresh();
    }
    // The stored file is also a usable export. Keep only one per page.
    // History is separate and bounded, including on the 296-place route.
    /** @param {string|null} [expected] @returns {void} */
    save(expected = this.stored) {
      try {
        const html = this.html();
        const prior = localStorage.getItem(this.key);
        if (prior !== expected && prior !== html) {
          this.conflictingCopy = prior;
          this.saved = "Another tab changed this draft";
          this.conflict = true;
        } else {
          localStorage.setItem(this.key, html);
          this.stored = html;
          this.conflictingCopy = undefined;
          this.conflict = false;
          this.saved = "Draft saved";
        }
      } catch {
        this.conflict = false;
        this.saved = "Storage full or blocked";
      }
      this.dirty = this.saved !== "Draft saved";
      if (this.dirty)
        window.addEventListener("beforeunload", this.protectDraft);
      else window.removeEventListener("beforeunload", this.protectDraft);
      this.status();
    }
    /** @returns {void} */
    status() {
      if (!this.bar) return;
      this.back.disabled = !this.undoStack.length;
      this.forward.disabled = !this.redoStack.length;
      this.saveLabel.textContent = this.saved;
      this.saveLabel.title = this.dirty
        ? "Download HTML to keep your work"
        : "Stored only in this browser";
      this.saveLabel.classList.toggle("warn", !!this.dirty);
      this.warning.hidden = !this.dirty;
      if (this.dirty) {
        this.warning.replaceChildren(
          document.createTextNode(
            this.saved + ". Download HTML to keep these changes. ",
          ),
        );
        if (this.conflict)
          this.warning.append(
            button("Replace saved draft", () => {
              if (
                !confirm(
                  "Replace the draft saved by the other tab with this map?",
                )
              )
                return;
              // Compare again. A third write since the warning needs a new
              // decision, and a failed write must never advance this.stored.
              this.save(this.conflictingCopy);
            }),
          );
      }
      if (this.mode === "code") this.showCode();
    }
    /** @returns {AtlasSnapshot} */
    snapshot() {
      return { markup: this.source.outerHTML, page: { ...this.page } };
    }
    /** @param {AtlasSnapshot} [snapshot] @returns {AtlasSnapshot} */
    anchor(snapshot = this.current) {
      const slot = all(this.source, parts).indexOf(this.target);
      return { ...snapshot, slot, segment: this.isSegment };
    }
    /** @param {AtlasSnapshot} item @returns {void} */
    restore(item) {
      this.source = template(item.markup).querySelector("roman-atlas");
      this.page = { ...item.page };
      this.target = all(this.source, parts)[item.slot] || this.source;
      this.isSegment = item.segment;
      this.current = item;
      this.merge = null;
      this.endAction();
      this.redraw(true);
      this.inspect();
    }
    /** @param {boolean} undo @returns {void} */
    history(undo) {
      const [from, to] = undo
        ? [this.undoStack, this.redoStack]
        : [this.redoStack, this.undoStack];
      if (!from.length) return;
      this.dismissInline();
      to.push(this.anchor());
      this.restore(from.pop());
      this.save();
    }
    // Every structural change is atomic. Run the reader's own validator
    // before committing, so a cycle or invalid layout cannot corrupt a file.
    /**
     * @param {AtlasMutation} fn
     * @param {AtlasEditorOptions} [options]
     * @returns {boolean} Whether validation and rendering succeeded.
     */
    transact(fn, options = {}) {
      const {
        typing,
        light,
        focus = false,
        segment = false,
        reset = false,
      } = options;
      const before = this.anchor();
      const time = Date.now();
      try {
        const next = fn();
        if (next?.nodeType === 1) {
          this.target = next;
          this.isSegment = segment;
        }
        if (!light) this.redraw(focus, reset);
        else if (light === "text") this.patchText();
        const snapshot = this.snapshot();
        if (
          snapshot.markup === before.markup &&
          snapshot.page.title === before.page.title &&
          snapshot.page.refs === before.page.refs
        )
          return true;
        // Build the inspector before mutating history. A failed render
        // should leave both undo and redo pointing at the previous state.
        if (!typing) this.inspect(!focus);
        if (
          !typing ||
          this.merge !== typing ||
          time - this.lastInput > historyLimits.typingMs
        ) {
          this.undoStack.push(before);
          const { minSteps, maxSteps, characters } = historyLimits;
          const capacity = Math.max(
            minSteps,
            Math.min(maxSteps, Math.floor(characters / snapshot.markup.length)),
          );
          if (this.undoStack.length > capacity)
            this.undoStack.splice(0, this.undoStack.length - capacity);
        }
        this.merge = typing;
        this.lastInput = time;
        this.redoStack = [];
        this.current = snapshot;
      } catch (err) {
        this.restore(before);
        this.message(err.message, true);
        return false;
      }
      // Storage failure leaves a valid, downloadable in-memory edit.
      this.save();
      return true;
    }
    /** @returns {string} */
    html() {
      return exportPage(this.source, this.page);
    }
    /** @returns {void} */
    download() {
      const url = URL.createObjectURL(
        new Blob([this.html()], { type: "text/html;charset=utf-8" }),
      );
      const link = box("a");
      link.href = url;
      const slug = label(this.source)
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 86);
      link.download = (slug || "my-atlas") + ".html";
      this.bar.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      this.message(
        "Save " + link.download + " beside atlas.js and the art folder.",
      );
    }
    /** @param {File} file @returns {Promise<void>} */
    async openFile(file) {
      if (!file) return;
      // A large file can finish after a later selection or after View map.
      // Only the latest request in this editing session may replace a draft.
      const request = (this.pendingFile = Symbol());
      try {
        const text = await file.text();
        if (!this.editing || request !== this.pendingFile) return;
        const { map, page } = readPage(text);
        this.api.readAtlas(map);
        if (this.dirty || this.stored) {
          if (
            !confirm(
              "Open " +
                file.name +
                " in this tab? It replaces this page’s draft. You can undo.",
            )
          )
            return;
        }
        if (this.replace(map, page))
          this.message(
            "Opened " + file.name + " locally. The original file is unchanged.",
          );
      } catch (err) {
        if (request === this.pendingFile) this.message(err.message, true);
      } finally {
        if (request === this.pendingFile) this.pendingFile = null;
      }
    }
    /** @param {HTMLElement} map @param {AtlasPage} page @returns {boolean} */
    replace(map, page) {
      this.switchTab("canvas");
      this.endAction();
      return this.transact(
        () => {
          this.source = map;
          this.page = page;
          return map;
        },
        { reset: true, focus: true },
      );
    }
    /** @param {string} text @returns {Promise<void>} */
    async copy(text) {
      try {
        await navigator.clipboard.writeText(text);
        this.message("Copied to clipboard.");
      } catch {
        const area = box("textarea");
        area.value = text;
        this.codeView.append(area);
        area.select();
        let ok = false;
        try {
          ok = document.execCommand("copy");
        } catch {
          /* select the preview instead */
        }
        area.remove();
        if (!ok) {
          const range = document.createRange();
          range.selectNodeContents(this.code);
          const s = window.getSelection();
          s.removeAllRanges();
          s.addRange(range);
        }
        this.message(
          ok
            ? "Copied to clipboard."
            : "Select the text and use your browser’s Copy command.",
        );
      }
    }
    /** @param {string} text @param {boolean} [error] @returns {void} */
    message(text, error = false) {
      clearTimeout(this.messageTimer);
      this.toast.hidden = false;
      this.toast.textContent = text;
      this.toast.classList.toggle("warn", error);
      this.messageTimer = setTimeout(
        () => (this.toast.hidden = true),
        error ? 7500 : 4400,
      );
    }

    // A persistent shell shares the reader's real frame, camera and SVG.
    // Only a structural operation or a resize regenerates the paper.
    /** @param {HTMLElement} frame @returns {void} */
    mount(frame) {
      const { app } = this;
      const { signal } = app.life;
      const shell = (this.shell = box("section", "ed-shell"));
      shell.setAttribute("aria-label", "Atlas editor");
      this.bar = box("header", "ed-bar");
      const brand = box("div", "ed-brand", "Atlas editor");
      const logo = box("img");
      logo.alt = "";
      logo.src = this.api.file("art/compass.webp");
      brand.prepend(logo);
      this.saveLabel = box("span", "ed-save");
      this.back = mini("Undo", () => this.history(true), "undo");
      this.forward = mini("Redo", () => this.history(false), "redo");
      this.back.setAttribute("aria-keyshortcuts", "Control+z Meta+z");
      this.forward.setAttribute(
        "aria-keyshortcuts",
        "Control+Shift+z Meta+Shift+z",
      );
      const tabs = box("div", "ed-tabs");
      const canvas = (this.canvasTab = button(
        "Canvas",
        () => this.switchTab("canvas"),
        "canvas",
      ));
      const code = (this.codeTab = button(
        "HTML",
        () => this.switchTab("code"),
        "code",
      ));
      tabs.append(canvas, code);
      const open = button(
        "Open HTML",
        () => this.inputFile.click(),
        "open",
        "ed-open",
      );
      this.inputFile = box("input");
      this.inputFile.type = "file";
      this.inputFile.accept = ".htm,.html,text/html";
      this.inputFile.hidden = true;
      this.inputFile.addEventListener("change", () => {
        this.openFile(this.inputFile.files[0]);
        this.inputFile.value = "";
      });
      const preview = button("View map", () => this.view(), "view", "ed-view");
      preview.title = "View this draft as a reader. Press E to return.";
      const download = button(
        "Download HTML",
        () => this.download(),
        "download",
        "ed-download",
      );
      this.bar.append(
        brand,
        this.back,
        this.forward,
        this.saveLabel,
        tabs,
        group(open, preview, download),
        this.inputFile,
      );
      this.warning = box("div", "ed-warning");
      this.warning.setAttribute("role", "alert");
      this.workspace = box("div", "ed-work");
      this.inspector = box("aside", "ed-inspector");
      this.inspector.setAttribute("aria-label", "Properties");
      const toggle = mini(
        "Toggle inspector",
        () => {
          shell.classList.toggle("ed-closed");
          toggle.setAttribute(
            "aria-expanded",
            String(!shell.classList.contains("ed-closed")),
          );
          this.measure();
        },
        "panel",
      );
      toggle.classList.add("ed-toggle");
      toggle.setAttribute("aria-expanded", "true");
      this.toggle = toggle;
      this.workspace.append(frame, toggle, this.inspector);
      this.codeView = box("section", "ed-code");
      this.code = box("pre");
      this.code.tabIndex = 0;
      this.code.setAttribute("aria-label", "Generated HTML");
      this.codeView.append(
        group(
          box("h2", "", "HTML preview"),
          button("Copy map", () => this.copy(formatMap(this.source)), "copy"),
          button("Copy page", () => this.copy(this.html()), "copy", "ed-solid"),
        ),
        this.code,
      );
      this.toast = box("div", "ed-toast");
      this.toast.setAttribute("role", "status");
      this.toast.hidden = true;
      this.prompt = box("div", "ed-prompt");
      this.prompt.hidden = true;
      frame.append(this.prompt);
      shell.append(
        this.bar,
        this.warning,
        this.workspace,
        this.codeView,
        this.toast,
      );
      app.shadowRoot.append(shell);
      this.switchTab("canvas");
      this.status();
      this.onCanvas(frame, signal);
      const resize = new ResizeObserver(() => this.measure());
      resize.observe(frame);
      signal.addEventListener("abort", () => resize.disconnect(), {
        once: true,
      });
      document.addEventListener("keydown", (e) => this.keydown(e), {
        capture: true,
        signal,
      });
      this.needsInspector = true;
    }
    /** @returns {void} */
    measure() {
      if (this.mode !== "canvas" || !this.editing || !this.app.view.clientWidth)
        return;
      this.app.layout();
    }
    /** @param {KeyboardEvent} e @returns {void} */
    keydown(e) {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        this.app.dialog.open ||
        (this.picker?.open && e.key !== "Escape")
      )
        return;
      const path = e.composedPath(),
        el = path[0];
      if (!path.includes(this.app) && el !== document.body) return;
      const ctrl = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (this.picker?.open) return;
      if (key === "escape" && this.cancelDrag) {
        e.preventDefault();
        this.cancelDrag();
        return;
      }
      if (ctrl && ["s", "z", "y"].includes(key)) {
        e.preventDefault();
        if (key === "s") this.download();
        else this.history(key === "z" && !e.shiftKey);
        return;
      }
      if (
        el.isContentEditable ||
        /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) ||
        ctrl ||
        e.altKey
      )
        return;
      if (key === "escape") {
        e.preventDefault();
        if (this.action) this.endAction();
        else if (this.mode === "code") this.switchTab("canvas");
        else this.select(this.source);
      } else if (key === "e" && !e.repeat) {
        e.preventDefault();
        this.view();
      } else if (key === "delete" && tag(this.target) === "atlas-place") {
        e.preventDefault();
        this.removePlace(this.target);
      }
    }
    /** @param {string} mode @returns {void} */
    switchTab(mode) {
      this.endAction();
      this.mode = mode;
      this.workspace.hidden = mode === "code";
      this.codeView.hidden = mode !== "code";
      this.canvasTab.setAttribute("aria-pressed", String(mode === "canvas"));
      this.codeTab.setAttribute("aria-pressed", String(mode === "code"));
      if (mode === "code") this.showCode();
      else if (this.app.plan) this.measure();
    }
    /** @returns {void} */
    showCode() {
      this.code.textContent = this.html();
    }

    /**
     * @param {AtlasGroup[]} groups
     * @param {boolean} winding
     * @param {number} columns
     * @param {number} width
     * @param {number} height
     * @returns {AtlasPlan}
     */
    plan(groups, winding, columns, width, height) {
      this.cancelDrag?.();
      this.clearSpacingSlots();
      this.segments = [];
      this.slots = new Map();
      this.anchors = new Map();
      const h = Math.max(height, 760);
      this.sheetSize = { width, h };
      return this.arrange(groups, winding, columns);
    }
    /**
     * @param {AtlasGroup[]} groups
     * @param {boolean} winding
     * @param {number} columns
     * @returns {AtlasPlan}
     */
    arrange(groups, winding, columns) {
      const { width, h } = this.sheetSize;
      return winding
        ? geometry.windingRoute(groups, columns, width, h)
        : geometry.spread(groups, width, h);
    }
    /**
     * @param {AtlasSegment} path
     * @param {AtlasRoute} road
     * @param {AtlasStop|null} place
     * @param {SVGElement} g
     * @returns {void}
     */
    segment(path, road, place, g) {
      // Enlarge the invisible stroke for selection without changing the
      // geometry used by a crossing, dashed centerline or moving traveler.
      const hit = document.createElementNS(svgNS, "path");
      hit.setAttribute("d", path.path);
      hit.setAttribute("class", "ed-hit");
      g.append(hit);
      this.segments.push({ path, g, el: (place || road).el, place });
    }
    /**
     * @param {AtlasPoint} point
     * @param {AtlasSlot} location
     * @param {string} title
     * @param {string} [type]
     * @returns {HTMLButtonElement}
     */
    slot(point, location, title, type = "empty") {
      const target = button(
        title,
        () => this.slotClick(location),
        type === "gap" ? null : "add",
        "ed-slot ed-" + type,
      );
      target.style.left = point.x + "px";
      target.style.top = point.y + "px";
      if (type === "gap")
        target.lastChild.textContent = spacingLabels[location.spacing];
      else if (type === "empty") {
        target.style.setProperty(
          "--tile",
          Math.round(point.size * 0.83) + "px",
        );
        target.lastChild.textContent = "Add place";
      } else if (type === "new-road") target.lastChild.textContent = "New road";
      else target.lastChild.remove();
      if (location.road)
        target.style.setProperty(
          "--slot-color",
          this.road(location.road)?.color,
        );
      location.point = point;
      this.slots.set(target, location);
      this.app.paper.append(target);
      return target;
    }
    /** @returns {void} */
    classicSlots() {
      const { width, h } = this.sheetSize,
        plan = this.app.plan;
      // Use the SAME allocator as the viewer for missing seats. The
      // difference between capitals accounts for western and northern runs.
      const empty = geometry.spread(
        Object.keys(quarters).map((region) => ({
          region,
          places: [0, 1, 2].map((seat) => ({ seat })),
        })),
        width,
        h,
      );
      const x = plan.center.x - empty.center.x - (plan.startX || 0),
        y = plan.center.y - empty.center.y - (plan.startY || 0);
      /** @param {AtlasPoint} p @returns {AtlasPoint} */
      const offset = (p) =>
        plan.project
          ? plan.project({ ...p, x: p.x + x, y: p.y + y })
          : { ...p, x: p.x + x, y: p.y + y };
      for (const q of empty.routes) {
        const road = plan.routes.find((r) => r.region === q.region);
        const base = { road: road?.el, region: q.region };
        const name = road?.label || quarters[q.region];
        if (!road)
          this.slot(offset(q.hub), base, "Start a road at " + name, "new-road");
        for (const p of q.places) {
          if (road?.places.some((n) => n.seat === p.seat)) continue;
          this.slot(
            offset(p),
            { ...base, position: positions[p.seat] },
            "Add place to " + name + " (" + positions[p.seat] + ")",
          );
        }
        if (!road) continue;
        const last = road.places.filter((p) => p.extend).at(-1);
        const west = q.region.endsWith("w"),
          north = q.region.startsWith("n");
        const end = last
          ? { x: last.x + (west ? -1 : 1) * width * 0.092, y: last.y }
          : offset({
              x: (west ? 0.046 : 0.954) * width,
              y: (north ? 0.194 : 0.806) * h,
            });
        const endPlace = road.places.filter((p) => !p.branch).at(-1);
        if (
          !endPlace ||
          road.places.some(
            (p) => p.branch === angle(q.region) && p.origin === endPlace,
          )
        )
          continue;
        this.slot(
          { x: geometry.clamp(end.x, 42, plan.width - 42), y: end.y },
          { ...base, extend: angle(q.region) },
          "Extend " + name + " to the " + angle(q.region),
          "expand",
        );
      }
    }
    /** @returns {void} */
    routeSlots() {
      // The painted itinerary stays exactly where readers see it. One
      // insertion handle per gap can add or move a stop without empty rows.
      const plan = this.app.plan;
      plan.routes.forEach((r, i) => {
        const stops = r.places.filter((p) => !p.branch);
        const list = [r.hub, ...stops];
        for (const [j, a] of list.entries()) {
          const b = list[j + 1] || plan.routes[i + 1]?.hub;
          const turn = b && Math.abs(a.x - b.x) < 5;
          const x = b ? (a.x + b.x) / 2 + (turn ? 89 : 0) : a.x;
          const y = b ? (a.y + b.y) / 2 + (turn ? 28 : -49) : a.y + 184;
          this.slot(
            { x, y },
            { road: r.el, before: stops[j]?.el },
            "Insert " + (j ? "after " + label(a.el) : "at start of " + r.label),
            "insert",
          );
        }
      });
    }
    /** @param {HTMLElement} el @returns {AtlasRoute|undefined} */
    road(el) {
      return this.app.plan.routes.find((r) => r.el === el);
    }
    /** @param {HTMLElement} el @returns {AtlasStop|undefined} */
    place(el) {
      return this.app.places.find((p) => p.el === el);
    }
    /** @returns {void} */
    decorate() {
      const { app } = this;
      const title = app.frame.querySelector(".title");
      title.setAttribute("role", "button");
      title.tabIndex = 0;
      title.title = "Edit map title";
      this.anchors.set(title, this.source);
      for (const marker of [...app.places, ...app.plan.routes]) {
        const b = marker.marker;
        b.removeAttribute("aria-haspopup");
        this.anchors.set(b, marker.el);
      }
      if (app.model.winding) this.routeSlots();
      else this.classicSlots();
      if (this.needsInspector) {
        this.needsInspector = false;
        this.inspect();
      }
      this.highlight();
      if (this.locateFirst) {
        this.locateFirst = false;
        const focus = this.place(this.target);
        if (focus) app.camera.visit(focus);
      }
    }
    // Inspect actual drawn edges, including cross-road links and turns in
    // the route. An authored branch has a stable side even on a tight bend.
    /** @param {AtlasStop} p @returns {string[]} */
    freeSides(p) {
      const used = new Set();
      for (const {
        path: { a, b },
      } of this.segments) {
        if (a !== p && b !== p) continue;
        const side =
          b.branch ||
          (b.extend && !b.from ? b.extend : geometry.sideBetween(a, b));
        used.add(a === p ? side : geometry.opposite(side));
      }
      return geometry.sides.filter((side) => !used.has(side));
    }
    /** @param {AtlasStop} p @param {string} branch @returns {AtlasSlot} */
    branchAt(p, branch) {
      return { road: p.road.el, anchor: p.el, branch };
    }
    /** @returns {void} */
    branchSlots() {
      // Only the current place sprouts handles. Restore normal insertion
      // targets when it is deselected, and never keep stale references.
      const selected = !this.isSegment && this.place(this.target);
      const p = selected && !selected.main && !this.action ? selected : null;
      const ports = [];
      this.clearSpacingSlots();
      for (const [button, slot] of this.slots)
        if (slot.branch) {
          button.remove();
          this.slots.delete(button);
        }
      if (p) {
        const u = this.app.plan.u;
        const half = p.ribbon ? Math.max(22, 25 * u) : p.size / 2;
        const wide = p.ribbon ? Math.max(86, 116 * u) : half;
        const caption = p.marker.querySelector(".legend")?.offsetHeight || 0;
        const gap = this.app.view.clientWidth < 720 ? 34 : 26;
        for (const side of this.freeSides(p)) {
          const point = {
            x:
              p.x +
              (side === "left"
                ? -wide - gap
                : side === "right"
                  ? wide + gap
                  : 0),
            y:
              p.y +
              (side === "up"
                ? -half - gap
                : side === "down"
                  ? half + caption + gap
                  : 0),
          };
          const b = this.slot(
            point,
            this.branchAt(p, side),
            "Add " + relative[side] + " " + p.heading,
            "branch",
          );
          b.dataset.side = side;
          if (p.ribbonColor) b.style.setProperty("--slot-color", p.ribbonColor);
          ports.push(point);
        }
      }
      // Never place a second, ambiguous + underneath a direction handle.
      // Smaller interstitial route handles return when selection changes.
      const children = this.app.places.filter(
        (item) => item.branch || item.extend,
      );
      for (const [button, slot] of this.slots) {
        if (slot.branch) continue;
        const { point } = slot;
        const half = (point.size || 0) * 0.42 || 21;
        button.hidden = !!(
          (p && slot.extend && slot.road === p.road.el) ||
          ports.some(
            (q) =>
              Math.abs(q.x - point.x) < half + 24 &&
              Math.abs(q.y - point.y) < half + 24,
          ) ||
          children.some(
            (q) =>
              Math.abs(q.x - point.x) <
                half + (q.ribbon ? 110 : q.size * 0.48) &&
              point.y > q.y - half - (q.ribbon ? 24 : q.size * 0.5) &&
              point.y < q.y + half + (q.ribbon ? 24 : q.size * 0.5 + 32),
          )
        );
      }
      if (this.action?.kind === "move") {
        this.spacingSlots(this.action.source);
        this.frameSpacing(this.action.source);
      }
    }
    // Run the normal, DOM-free allocator twice at pickup, never on each
    // pointermove. Preview each candidate relative to the current parent,
    // even when a new western column would shift the whole map.
    /** @param {HTMLElement} el @returns {void} */
    spacingSlots(el) {
      const p = this.place(el);
      if (!p?.branch || !p.origin) return;
      const { groups, winding, columns } = this.app.model;
      const taken = [
        ...this.app.places,
        ...this.app.plan.routes.map((r) => r.hub),
      ];
      const u = this.app.plan.u;
      for (const spacing of Object.keys(spacingLabels)) {
        if (spacing === p.spacing) continue;
        const draft = groups.map((r) =>
          r.el !== p.road.el
            ? r
            : {
                ...r,
                places: r.places.map((q) =>
                  q.el === el ? { ...q, spacing } : q,
                ),
              },
        );
        const plan = this.arrange(draft, winding, columns);
        const stops = plan.routes.flatMap((r) => r.places);
        const child = stops.find((q) => q.el === el);
        const parent = p.origin.main
          ? plan.center
          : stops.find((q) => q.el === p.origin.el);
        const point = {
          x: child.x + (p.origin.x - parent.x),
          y: child.y + (p.origin.y - parent.y),
          branch: p.branch,
        };
        // Leave occupied drawings available for the existing swap gesture.
        // All lengths remain available from the inspector on a busy map.
        if (
          taken.some((q) => {
            const ribbon = q.ribbon || !q.size;
            const rx = ribbon ? 100 * u : q.size / 2;
            const ry = ribbon ? 26 * u : q.size / 2;
            return (
              Math.abs(point.x - q.x) < rx + 53 * u &&
              point.y > q.y - ry - 34 * u &&
              point.y < q.y + ry + 34 * u + (ribbon ? 0 : 42 * u)
            );
          })
        )
          continue;
        const path = geometry.curve(p.origin, point, p.bend || p.road.bend);
        const slot = this.slot(
          point,
          { road: p.road.el, el, spacing, path },
          "Move " +
            p.heading +
            " to " +
            spacingLabels[spacing].toLowerCase() +
            " spacing",
          "gap",
        );
        slot.style.setProperty(
          "--slot-color",
          p.origin.ribbonColor || p.road.color,
        );
        // A gap is a temporary button. Its listeners expire with the
        // button and both input methods preview the same candidate path.
        for (const event of ["pointerenter", "focus"])
          slot.addEventListener(event, () => this.showSpacing(slot));
        for (const event of ["pointerleave", "blur"])
          slot.addEventListener(event, () => this.showSpacing(null));
        taken.push({ ...point, size: 86 * u });
      }
    }
    // An outer stop can have no paper left beyond it. In two-click Move
    // mode pan only as far as necessary to show the alternative spacings.
    // Never pan on pointer pickup, where the source must stay put.
    /** @param {HTMLElement} el @returns {void} */
    frameSpacing(el) {
      const p = this.place(el);
      const cells = [...this.slots.values()]
        .filter((s) => s.spacing)
        .map((s) => s.point);
      if (!p || !cells.length) return;
      const { camera, view, plan } = this.app;
      const s = camera.state;
      const pad = 60 * plan.u,
        bar = 76 / s.scale;
      let x0 = p.x - p.cap / 2,
        x1 = p.x + p.cap / 2,
        y0 = p.y - p.size / 2 - 25,
        y1 = p.y + p.size / 2 + 60;
      for (const q of cells) {
        x0 = Math.min(x0, q.x - pad);
        x1 = Math.max(x1, q.x + pad);
        y0 = Math.min(y0, q.y - pad);
        y1 = Math.max(y1, q.y + pad);
      }
      camera.moveBounds = {
        left: Math.max(0, -x0),
        right: Math.max(0, x1 - plan.width),
        top: Math.max(0, -y0),
        bottom: Math.max(0, y1 + bar - plan.height),
      };
      /**
       * @param {number} pos
       * @param {number} lo
       * @param {number} hi
       * @param {number} span
       * @returns {number}
       */
      const fit = (pos, lo, hi, span) =>
        (hi - lo) * s.scale > span
          ? pos
          : geometry.clamp(pos, -lo * s.scale, span - hi * s.scale);
      s.x = fit(s.x, x0, x1, view.clientWidth);
      s.y = fit(s.y, y0, y1, view.clientHeight - 76);
      camera.apply();
    }
    /** @param {HTMLButtonElement|null} target @returns {void} */
    showSpacing(target) {
      const slot = this.slots?.get(target);
      if (this.spacingPreview?.target === target) return;
      this.spacingPreview?.line.remove();
      this.spacingPreview = null;
      if (!slot?.spacing) return;
      const line = document.createElementNS(svgNS, "path");
      line.setAttribute("class", "ed-spacing-path");
      line.setAttribute("d", slot.path);
      line.setAttribute(
        "stroke",
        target.style.getPropertyValue("--slot-color"),
      );
      this.app.paper.querySelector(".paths").append(line);
      this.spacingPreview = { target, line };
    }
    /** @returns {void} */
    clearSpacingSlots() {
      this.showSpacing(null);
      if (!this.slots) return;
      for (const [button, slot] of this.slots)
        if (slot.spacing) {
          button.remove();
          this.slots.delete(button);
        }
    }
    /**
     * @param {HTMLElement} el
     * @param {string} spacing
     * @param {boolean} [segment]
     * @returns {void}
     */
    changeSpacing(el, spacing, segment = false) {
      this.endAction();
      if (this.place(el)?.spacing === spacing) return;
      // A longer road changes one attribute. Children keep their own side,
      // distance, and story. Undo, autosave and HTML use this one edit.
      this.transact(
        () => {
          set(el, "spacing", spacing === "normal" ? "" : spacing);
          return el;
        },
        { segment },
      );
      this.reveal(el);
    }
    /** @param {AtlasStop} p @returns {HTMLElement} */
    spacingControls(p) {
      const row = box("div", "ed-spacing");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", "Road spacing");
      row.append(box("strong", "", "Spacing"));
      for (const [key, text] of Object.entries(spacingLabels)) {
        const b = button(text, () => {
          this.changeSpacing(p.el, key, this.isSegment);
          this.inspector
            .querySelector(".ed-spacing [aria-pressed=true]")
            ?.focus({ preventScroll: true });
        });
        b.setAttribute("aria-label", text + " spacing");
        b.setAttribute("aria-pressed", String(key === p.spacing));
        b.title =
          key === "normal"
            ? "Restore the usual distance"
            : key === "wide"
              ? "Leave 50% more room"
              : "Double the distance";
        row.append(b);
      }
      return row;
    }
    /** @param {AtlasStop} p @returns {HTMLElement} */
    branchControls(p) {
      const controls = box("div", "ed-branches");
      const sides = this.freeSides(p);
      if (!sides.length) {
        controls.hidden = true;
        return controls;
      }
      controls.append(box("strong", "", "Add"));
      for (const side of sides) {
        const add = button(
          sideLabels[side],
          () => this.slotClick(this.branchAt(p, side)),
          "up",
        );
        add.dataset.side = side;
        add.title = "Add " + relative[side] + " " + p.heading;
        controls.append(add);
      }
      return controls;
    }
    /** @returns {void} */
    highlight() {
      this.branchSlots();
      for (const [button, el] of this.anchors) {
        const active = el === this.target && !this.isSegment;
        button.classList.toggle("ed-selected", active);
        button.setAttribute("aria-pressed", String(active));
      }
      // A selected segment shows its direction even at a silent overview.
      // Position each glyph on the actual cubic, clear of crossing artwork.
      this.flow?.remove();
      for (const edge of this.segments) {
        const active =
          edge.el === this.target && (this.isSegment || !edge.place);
        edge.g.classList.toggle("ed-chosen", active);
        if (!active) continue;
        const direction =
          value(edge.el, "direction") ||
          value(edge.el.parentElement, "direction") ||
          "both";
        const flow = (this.flow = document.createElementNS(svgNS, "g"));
        flow.setAttribute("class", "ed-flow");
        const { path } = edge;
        const mid = value(edge.el, "via") ? 0.32 : 0.5;
        const p = geometry.sample(path, mid);
        flow.setAttribute(
          "transform",
          "translate(" +
            p.x +
            " " +
            p.y +
            ") rotate(" +
            (p.angle * 180) / Math.PI +
            ")",
        );
        const mark = document.createElementNS(svgNS, "path");
        const right = "M-6 -6L7 0-6 6-3 0Z";
        mark.setAttribute(
          "d",
          direction === "both"
            ? "M-10 0-1 -6-1 6ZM10 0 1-6 1 6Z"
            : direction === "none"
              ? "M-3-7H3V7H-3Z"
              : right,
        );
        if (direction === "reverse")
          mark.setAttribute("transform", "rotate(180)");
        flow.append(mark);
        edge.g.append(flow);
      }
    }
    /** @param {boolean} [focus] @param {boolean} [reset] @returns {void} */
    redraw(focus = false, reset = false) {
      const { app } = this;
      const model = this.api.readAtlas(this.source);
      const old = app.plan,
        camera = { ...app.camera.state };
      const fit = app.camera.fit;
      app.model = model;
      app.dialog.className = "reader reader-" + model.reader;
      app.frame.classList.remove("classic", "book", "system");
      app.frame.classList.add(model.font);
      app.frame.classList.toggle("route-map", model.winding);
      app.view.classList.remove("overview", "at-start");
      app.camera.terrain.style.backgroundImage = model.background
        ? 'url("' +
          model.background.replace(/["\\\n\r]/g, encodeURIComponent) +
          '")'
        : "";
      this.patchTitle();
      app.sizeKey = "";
      app.layout();
      if (!app.plan) return;
      if (
        !reset &&
        old &&
        !!old.winding === model.winding &&
        (model.winding || app.plan.branched || camera.scale > fit + 0.005)
      ) {
        const dx = (app.plan.center.x - old.center.x) * camera.scale;
        const dy = (app.plan.center.y - old.center.y) * camera.scale;
        app.camera.state = {
          scale: camera.scale,
          x: camera.x - dx,
          y: camera.y - dy,
        };
        app.camera.apply();
      }
      if (focus && !reset) this.reveal(this.target);
    }
    /** @param {HTMLElement} el @returns {void} */
    reveal(el) {
      const p = this.place(el) || this.road(el)?.hub;
      if (!p) return;
      const camera = this.app.camera;
      if (p.branch) {
        // Keep the new stop and its three continuation handles in view
        // without shrinking the entire drawing after each insertion.
        const s = camera.state;
        const w = this.app.view.clientWidth,
          h = this.app.view.clientHeight;
        // An insertion can open a gap in a dense row and displace the
        // parent. Pan just far enough to show both ends of the new road.
        // At very high zoom give priority to the child and its handles.
        /** @param {AtlasStop} q @param {boolean} handles @returns {AtlasBox} */
        const frame = (q, handles) => {
          const half = q.ribbon
            ? Math.max(22, 25 * this.app.plan.u)
            : q.size / 2;
          const span = q.ribbon
            ? Math.max(86, 116 * this.app.plan.u)
            : Math.max(half, q.cap / 2);
          const caption = q.marker.querySelector(".legend")?.offsetHeight || 0;
          const extra = handles ? 52 : 10;
          return {
            x0: q.x - span - extra,
            x1: q.x + span + extra,
            y0: q.y - half - extra,
            y1: q.y + half + caption + extra,
          };
        };
        const child = frame(p, true),
          parent = p.origin ? frame(p.origin, false) : child;
        // Leave an extra half step in the chosen direction whenever it
        // fits, so the first spacing target is reachable with a short drag.
        if (p.spacing !== "double") {
          const room = geometry.branchRoom(this.app.plan.u);
          if (p.branch === "up") child.y0 = Math.min(child.y0, p.y - room);
          if (p.branch === "down") child.y1 = Math.max(child.y1, p.y + room);
          if (p.branch === "left") child.x0 = Math.min(child.x0, p.x - room);
          if (p.branch === "right") child.x1 = Math.max(child.x1, p.x + room);
        }
        /**
         * @param {number} pos
         * @param {number} span
         * @param {number} lo
         * @param {number} hi
         * @param {number} a
         * @param {number} b
         * @param {number} center
         * @returns {number}
         */
        const adjust = (pos, span, lo, hi, a, b, center) => {
          const min = Math.min(lo, a),
            max = Math.max(hi, b);
          if ((max - min) * s.scale <= span)
            return geometry.clamp(pos, -min * s.scale, span - max * s.scale);
          if ((hi - lo) * s.scale <= span)
            return geometry.clamp(pos, -lo * s.scale, span - hi * s.scale);
          return span / 2 - center * s.scale;
        };
        s.x = adjust(s.x, w, child.x0, child.x1, parent.x0, parent.x1, p.x);
        s.y = adjust(
          s.y,
          h - 55,
          child.y0,
          child.y1,
          parent.y0,
          parent.y1,
          p.y,
        );
        camera.apply();
      } else camera.reveal(p);
    }
    /** @returns {void} */
    patchTitle() {
      const { app, source } = this;
      const h = value(source, "heading").trim() || "My atlas",
        sub = value(source, "subtitle");
      const title = app.frame.querySelector(".title");
      const n = title.querySelector("h1");
      n.querySelector("span").textContent = h;
      n.title = h;
      title.classList.toggle("long", h.length > 24);
      let p = title.querySelector("p");
      if (!p && sub) {
        p = box("p");
        title.append(p);
      }
      if (p) {
        p.textContent = sub;
        p.title = sub;
        if (!sub) p.remove();
      }
      app.frame.setAttribute("aria-label", h);
      app.model.heading = h;
      app.model.subtitle = sub;
    }
    // Preserve the current input, caret and the large map's camera during
    // rapid typing. Only a single caption changes between keystrokes.
    /** @returns {void} */
    patchText() {
      const el = this.target;
      if (el === this.source) return this.patchTitle();
      const road = this.road(el);
      if (road) {
        const text =
          value(el, "label").trim() ||
          "Road " + (this.app.plan.routes.indexOf(road) + 1);
        // The rendered plan is a copy. Keep the reader's layout input in
        // step so resize and inspector collapse cannot restore old text.
        this.app.model.groups.find((r) => r.el === el).label = road.label =
          text;
        const n = road.marker.querySelector("span");
        n.textContent = text;
        n.classList.toggle("small", text.length > 16);
        road.marker.title = text;
        road.marker.setAttribute("aria-label", text);
        return;
      }
      const p = this.place(el);
      if (!p) return;
      const name = value(el, "name").trim();
      p.heading =
        value(el, "heading").trim() ||
        name ||
        (p.main ? "Start here" : p.ribbon ? "New ribbon" : "Untitled place");
      p.name = p.heading === name ? "" : name;
      p.relation = value(el, "relation").trim();
      p.keywords = value(el, "keywords").trim();
      const model = this.app.model;
      const base = p.main
        ? model.capital
        : model.groups
            .find((r) => r.el === p.road.el)
            .places.find((item) => item.el === el);
      Object.assign(base, {
        heading: p.heading,
        name: p.name,
        relation: p.relation,
        keywords: p.keywords,
      });
      p.marker.title = [p.heading, p.team, p.badge?.name, p.relation]
        .filter(Boolean)
        .join(" · ");
      p.marker.setAttribute(
        "aria-label",
        [p.name, p.heading, p.team, p.badge?.name, p.crossing?.name, p.relation]
          .filter(Boolean)
          .join(". "),
      );
      for (const b of all(this.inspector, ".ed-branches button"))
        b.title = "Add " + relative[b.dataset.side] + " " + p.heading;
      if (p.ribbon) {
        const text = p.marker.querySelector("span");
        text.textContent = p.heading;
        text.classList.toggle("small", p.heading.length > 16);
        this.branchSlots();
        return;
      }
      const legend = p.marker.querySelector(".legend");
      const headline = legend.querySelector(".place-heading");
      legend.querySelector(".place-name")?.remove();
      if (p.name) legend.prepend(box("span", "place-name", p.name));
      headline.textContent = p.sequence?.stages[0].name || p.heading;
      headline.classList.toggle("smaller", p.heading.length > 23);
      this.branchSlots();
    }

    /** @param {HTMLElement} el @param {boolean} [segment] @returns {void} */
    select(el, segment = false) {
      this.endAction();
      this.target = el;
      this.isSegment = segment;
      this.merge = null;
      this.shell.classList.remove("ed-closed");
      this.toggle.setAttribute("aria-expanded", "true");
      this.highlight();
      this.inspect();
    }
    // Pointer drags and the keyboard-friendly two-click tools share exactly
    // the same move and connect transactions. Background drags still pan.
    /** @param {HTMLElement} frame @param {AbortSignal} signal @returns {void} */
    onCanvas(frame, signal) {
      let drag = null,
        swallow = false;
      /** @param {Element|null} el @returns {Element|null|undefined} */
      const anchor = (el) => el?.closest?.(".place,.ribbon,.title");
      /** @param {Element|null} el @returns {Element|null|undefined} */
      const target = (el) => el?.closest?.(".place:not(.capital),.ed-slot");
      const options = { capture: true, signal };
      frame.addEventListener(
        "pointerdown",
        (e) => {
          swallow = false;
          const b = anchor(e.target);
          if (
            drag?.ghost ||
            e.button !== 0 ||
            this.action ||
            !b?.matches(".place:not(.capital)")
          )
            return;
          e.stopPropagation();
          this.app.camera.pressed = false;
          drag = {
            b,
            x: e.clientX,
            y: e.clientY,
            pointer: e.pointerId,
            el: this.anchors.get(b),
          };
        },
        options,
      );
      /** @param {PointerEvent} e @returns {Element|null|undefined} */
      const over = (e) => {
        const item = this.app.shadowRoot.elementFromPoint(e.clientX, e.clientY);
        return target(item);
      };
      frame.addEventListener(
        "pointermove",
        (e) => {
          if (!drag || e.pointerId !== drag.pointer) return;
          if (e.pointerType === "mouse" && !e.buttons) {
            finish(e, false);
            return;
          }
          const dx = e.clientX - drag.x,
            dy = e.clientY - drag.y;
          if (!drag.ghost) {
            if (Math.hypot(dx, dy) < 7) return;
            if (drag.b.matches(".label-ribbon")) {
              drag.ghost = box("div", "ed-ghost ed-ghost-ribbon");
              drag.ghost.style.color = drag.b.style.getPropertyValue("--tone");
              drag.ghost.append(this.api.ribbonFace("").firstChild);
            } else {
              drag.ghost = box("img", "ed-ghost");
              drag.ghost.src = drag.b.querySelector("img").src;
              drag.ghost.alt = "";
            }
            // Delay capture so an ordinary double-click still reaches the caption.
            drag.b.setPointerCapture(e.pointerId);
            frame.append(drag.ghost);
            /** @returns {void} */
            this.cancelDrag = () => {
              if (drag) finish({ pointerId: drag.pointer }, false);
            };
            this.spacingSlots(drag.el);
            if (drag.el === this.target) frame.classList.add("ed-drag-self");
            frame.classList.add("ed-moving");
          }
          const rect = frame.getBoundingClientRect();
          drag.ghost.style.transform =
            "translate(" +
            (e.clientX - rect.left - 43) +
            "px," +
            (e.clientY - rect.top - 43) +
            "px)";
          const dest = over(e);
          this.showSpacing(dest);
          drag.ghost.classList.toggle("ed-snap", !!this.spacingPreview);
          drag.hover?.classList.remove("ed-over");
          if (dest !== drag.b) dest?.classList.add("ed-over");
          drag.hover = dest;
        },
        options,
      );
      /** @param {PointerEvent} e @param {boolean} commit @returns {void} */
      const finish = (e, commit) => {
        if (!drag || drag.pointer !== e.pointerId) return;
        const { ghost, el, b, hover } = drag;
        drag = null;
        if (!ghost) return;
        swallow = true;
        const dest = commit ? over(e) : null;
        const location = this.slots.get(dest);
        this.cancelDrag = null;
        this.clearSpacingSlots();
        frame.classList.remove("ed-moving", "ed-drag-self");
        ghost.remove();
        hover?.classList.remove("ed-over");
        if (!dest || dest === b) return;
        if (location?.spacing) this.changeSpacing(el, location.spacing);
        else if (location) this.insert(location, el);
        else if (this.anchors.has(dest))
          this.swapPlaces(el, this.anchors.get(dest));
      };
      frame.addEventListener("pointerup", (e) => finish(e, true), options);
      for (const kind of ["pointercancel", "lostpointercapture"])
        frame.addEventListener(kind, (e) => finish(e, false), options);
      frame.addEventListener(
        "click",
        (e) => {
          if (swallow && e.detail) {
            swallow = false;
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          if (this.app.camera.pressed && e.detail && e.target.closest(".view"))
            return;
          const b = anchor(e.target);
          const edge = this.segments.find(
            (s) => s.g === e.target.closest(".paths g"),
          );
          if (!b && !edge) {
            if (
              !this.action &&
              e.target.matches(".paper,.view") &&
              !this.shell.classList.contains("ed-closed")
            )
              this.select(this.source);
            return;
          }
          e.preventDefault();
          e.stopPropagation();
          const el = this.anchors.get(b) || edge?.el;
          if (!el) return;
          const { kind, source } = this.action || {};
          if (kind) {
            if (el === source) return this.endAction();
            if (
              kind === "origin" &&
              ["atlas-place", "atlas-capital"].includes(tag(el))
            )
              return this.connect(el, source);
            if (tag(el) !== "atlas-place")
              return this.message("Choose a destination landmark.");
            if (kind === "move") return this.swapPlaces(source, el);
            if (kind === "connect") return this.connect(source, el);
            return;
          }
          this.select(el, !!edge?.place);
        },
        options,
      );
      frame.addEventListener(
        "keydown",
        (e) => {
          if (e.target.matches(".title") && ["Enter", " "].includes(e.key)) {
            e.preventDefault();
            this.select(this.source);
          }
        },
        options,
      );
      frame.addEventListener(
        "dblclick",
        (e) => {
          const field = e.target.closest(
            ".ribbon span,.title h1 span,.title p,.place-name,.place-heading",
          );
          if (!field || this.action) return;
          const el = this.anchors.get(anchor(field));
          if (!el) return;
          const key = field.matches(".place-name")
            ? "name"
            : field.matches(".title p")
              ? "subtitle"
              : field.closest(".ribbon:not(.label-ribbon)")
                ? "label"
                : "heading";
          this.inline(el, key, field);
        },
        options,
      );
    }
    /** @returns {void} */
    dismissInline() {
      this.inlineNode?.remove();
      this.inlineNode = null;
    }
    /**
     * @param {HTMLElement} el
     * @param {string} key
     * @param {HTMLElement} field
     * @returns {void}
     */
    inline(el, key, field) {
      this.dismissInline();
      this.select(el);
      const input = (this.inlineNode = box("input", "ed-inline"));
      input.setAttribute("aria-label", "Edit " + key + " on canvas");
      const r = field.getBoundingClientRect(),
        f = this.app.frame.getBoundingClientRect();
      const w = Math.min(f.width - 30, Math.max(200, r.width + 64));
      input.style.cssText =
        "width:" +
        w +
        "px;left:" +
        geometry.clamp(
          r.left - f.left + (r.width - w) / 2,
          12,
          f.width - w - 12,
        ) +
        "px;top:" +
        geometry.clamp(r.top - f.top + (r.height - 44) / 2, 8, f.height - 52) +
        "px";
      input.value = value(el, key);
      const original = input.value;
      /** @returns {void} */
      const type = () => {
        this.attr(el, key, input.value, input, "text");
        const mirrored = this.inspector.querySelector(
          '[data-edit="' + key + '"]',
        );
        if (mirrored) mirrored.value = input.value;
      };
      input.addEventListener("input", type);
      input.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.isComposing) return;
        if (e.key === "Escape") {
          input.value = original;
          type();
        }
        if (e.key === "Enter" || e.key === "Escape") {
          e.preventDefault();
          input.blur();
        }
      });
      input.addEventListener("blur", () => this.dismissInline(), {
        once: true,
      });
      this.app.frame.append(input);
      input.select();
    }

    /** @param {string} kind @param {HTMLElement} source @returns {void} */
    begin(kind, source) {
      this.endAction();
      this.action = { kind, source };
      const text = {
        move: this.place(source)?.branch
          ? "Choose a spacing, move to an empty slot or swap with another place."
          : "Choose an empty slot to move, or another place to swap.",
        connect:
          "Choose the destination for the road from " + label(source) + ".",
        origin: "Choose where the road to " + label(source) + " begins.",
      }[kind];
      this.prompt.replaceChildren(
        box("span", "", text),
        button("Cancel", () => this.endAction(), "close"),
      );
      this.prompt.hidden = false;
      this.app.frame.classList.add("ed-aim");
      this.branchSlots();
    }
    /** @returns {void} */
    endAction() {
      const restore = this.action && this.editing && this.app.plan;
      this.action = null;
      if (this.app.camera?.moveBounds) {
        this.app.camera.moveBounds = null;
        this.app.camera.apply();
      }
      if (this.prompt) this.prompt.hidden = true;
      this.app.frame?.classList.remove("ed-aim");
      if (restore) this.branchSlots();
    }
    /** @param {HTMLElement} start @param {HTMLElement} end @returns {void} */
    connect(start, end) {
      this.endAction();
      if (start === end) return;
      this.transact(
        () => {
          const branch = value(end, "branch");
          const a = this.place(start),
            b = this.place(end);
          if (branch && a && !a.main && b.origin !== a) {
            const free = this.freeSides(a);
            if (!free.length)
              throw Error(
                "All four sides are connected. Choose another starting place.",
              );
            const near = geometry.sideBetween(a, b);
            set(
              end,
              "branch",
              free.includes(branch)
                ? branch
                : free.includes(near)
                  ? near
                  : free[0],
            );
          }
          set(end, "from", freshID(this.source, start));
          return end;
        },
        { focus: true, segment: true },
      );
    }
    /** @returns {void} */
    pin() {
      // Resolve only when changing topology. Emptying a road must not
      // silently send its neighbors into a different quarter.
      if (this.app.model.winding) return;
      for (const r of this.app.plan.routes) {
        set(r.el, "region", r.region);
        for (const p of r.places) set(p.el, "position", positions[p.seat]);
      }
    }
    /** @param {HTMLElement} a @param {HTMLElement} b @returns {void} */
    swapPlaces(a, b) {
      this.endAction();
      if (!b || a === b) return;
      this.transact(
        () => {
          this.pin();
          swap(a, b);
          fixRoad(a.parentElement);
          fixRoad(b.parentElement);
          return a;
        },
        { focus: true },
      );
    }
    /** @param {AtlasSlot} location @returns {void} */
    slotClick(location) {
      if (location.spacing)
        return this.changeSpacing(location.el, location.spacing);
      if (this.action?.kind === "move")
        return this.insert(location, this.action.source);
      if (this.action)
        return this.message("Choose an existing landmark to connect.");
      const destination = location.road
        ? label(location.road)
        : quarters[location.region] || "a new road";
      const context = location.branch
        ? sideLabels[location.branch] +
          (["up", "down"].includes(location.branch) ? " " : " of ") +
          label(location.anchor)
        : "On " + destination;
      this.choose(
        "Add a landmark",
        context,
        (entry) => this.insert(location, null, entry),
        "",
        true,
      );
    }
    /** @param {AtlasChoice} entry @returns {HTMLElement} */
    buildPlace(entry) {
      const el = this.source.ownerDocument.createElement("atlas-place");
      if (entry === ribbonEntry) {
        set(el, "kind", "ribbon");
        set(el, "heading", "New ribbon");
        return el;
      }
      set(el, "src", "art/" + entry.id + ".webp");
      set(el, "heading", entry.name);
      return el;
    }
    /**
     * @param {AtlasSlot} location
     * @param {HTMLElement|null} [moving]
     * @param {AtlasChoice} [entry]
     * @returns {void}
     */
    insert(location, moving, entry) {
      this.endAction();
      if (moving && (location.before === moving || location.anchor === moving))
        return;
      const old = moving?.parentElement;
      if (
        moving &&
        old === location.road &&
        location.extend &&
        places(old).length === 1
      )
        return this.message(
          "This road needs its first place. Add a second place to extend it.",
        );
      this.transact(
        () => {
          this.pin();
          let road = location.road;
          if (!road) {
            road = this.source.ownerDocument.createElement("atlas-road");
            set(road, "region", location.region);
            set(road, "label", "Road " + (roads(this.source).length + 1));
            this.source.append(road);
          }
          const el = moving || this.buildPlace(entry);
          const slot = location.branch
            ? { ...location, from: freshID(this.source, location.anchor) }
            : location;
          giveSlot(el, slot);
          road.insertBefore(el, location.before || null);
          if (old) fixRoad(old);
          fixRoad(road);
          return el;
        },
        { focus: true },
      );
      if (entry === ribbonEntry)
        this.inspector.querySelector("[data-edit=heading]")?.select();
    }
    /** @param {HTMLElement} el @returns {void} */
    removePlace(el) {
      if (all(this.source, "atlas-place").length <= 1)
        return this.message(
          "Keep one place besides the capital. You can change its artwork or move it.",
        );
      this.endAction();
      const road = el.parentElement;
      this.transact(
        () => {
          this.pin();
          removeLinks(this.source, [el]);
          el.remove();
          fixRoad(road);
          return road.parentElement ? road : this.source;
        },
        { focus: true },
      );
      if (!el.parentElement)
        this.message(
          (value(el, "kind") === "ribbon" ? "Ribbon" : "Place") +
            " removed. Use Undo to bring it back.",
        );
    }
    /** @param {HTMLElement} el @returns {void} */
    removeRoad(el) {
      if (
        !confirm(
          "Remove " +
            label(el) +
            " and its " +
            places(el).length +
            " places? You can undo.",
        )
      )
        return;
      this.transact(
        () => {
          this.pin();
          removeLinks(this.source, places(el));
          el.remove();
          return this.source;
        },
        { focus: true },
      );
    }
    /** @param {HTMLElement} el @param {string} region @returns {void} */
    changeRegion(el, region) {
      this.transact(
        () => {
          this.pin();
          const other = roads(this.source).find(
            (r) => value(r, "region") === region,
          );
          if (other && other !== el) {
            set(other, "region", value(el, "region"));
            fixRoad(other);
          }
          set(el, "region", region);
          fixRoad(el);
        },
        { focus: true, reset: true },
      );
    }
    /** @param {boolean} route @returns {void} */
    changeLayout(route) {
      const list = roads(this.source);
      if (
        !route &&
        list.length > 4 &&
        !confirm(
          "The classic map has four roads. Combine these " +
            list.length +
            " chapters into four consecutive groups? All places and stories stay. Undo restores the chapters.",
        )
      ) {
        this.inspect(true);
        return;
      }
      this.transact(
        () => {
          set(this.source, "layout", route ? "route" : "");
          if (!route) {
            // Reconstitute quarters after route ordering or merging. Leave
            // every landmark in document order, keeping all explicit links.
            const used = new Set();
            let last, bin;
            list.forEach((road, i) => {
              const group = Math.floor((i * 4) / list.length);
              if (group === bin) {
                last.append(...places(road));
                road.remove();
              } else {
                last = road;
                bin = group;
                const q = value(road, "region");
                const r =
                  Object.hasOwn(quarters, q) && !used.has(q)
                    ? q
                    : Object.keys(quarters).find((k) => !used.has(k));
                used.add(r);
                set(road, "region", r);
              }
            });
            for (const r of roads(this.source)) {
              const taken = new Set();
              fixRoad(r);
              for (const el of places(r)) {
                const seat = value(el, "position");
                if (taken.has(seat)) set(el, "position", "");
                taken.add(seat);
              }
            }
          }
          return this.source;
        },
        { focus: true, reset: true },
      );
    }
    /** @returns {void} */
    newMap() {
      this.choose(
        "Choose your first stop",
        "Start a new map with the Forum at its center.",
        (entry) => {
          if (
            (this.stored || this.dirty) &&
            !confirm(
              "Start a new map in this tab? You can undo or download the current draft first.",
            )
          )
            return;
          const map = template(
            '<roman-atlas heading="My atlas"><atlas-capital heading="Start here" src="art/forum.webp"></atlas-capital><atlas-road label="First road" region="nw"></atlas-road></roman-atlas>',
          ).firstElementChild;
          map.querySelector("atlas-road").append(this.buildPlace(entry));
          this.replace(map, {
            ...this.page,
            title: "My atlas",
            meta: this.page.meta.filter(
              (c) => !c.includes('name="description"'),
            ),
          });
          const field = this.inspector.querySelector("[data-edit=heading]");
          field?.select();
        },
        "",
        true,
      );
    }

    // Use the same intent index as the guide. The list is paged to avoid
    // decoding 296 pictures every time an author changes a query.
    /**
     * @param {string} title
     * @param {string} context
     * @param {(entry:AtlasChoice)=>void} onChoose
     * @param {string} [family]
     * @param {boolean} [allowRibbon]
     * @returns {void}
     */
    choose(title, context, onChoose, family = "", allowRibbon = false) {
      const dialog = (this.picker = box("dialog", "ed-picker"));
      dialog.setAttribute("aria-label", title);
      const top = box("header");
      const h = box("div");
      h.append(box("h2", "", title), hint(context));
      top.append(
        group(
          h,
          mini("Close picker", () => dialog.close(), "close"),
        ),
      );
      const input = box("input");
      input.type = "search";
      input.placeholder = "Name or idea, such as hard work";
      input.setAttribute("aria-label", "Search landmarks");
      const filter = box("label", "ed-search");
      filter.append(glyph("search"), input);
      const groups = box("select");
      groups.setAttribute("aria-label", "Landmark category");
      groups.add(new Option("All categories", ""));
      if (allowRibbon) {
        input.placeholder = "Name, idea or ribbon label";
        groups.add(new Option(ribbonEntry.family, ribbonEntry.family));
      }
      for (const k of [...new Set(catalog.entries.map((e) => e.family))].sort())
        groups.add(new Option(k, k));
      groups.value = family;
      const count = hint("");
      count.setAttribute("role", "status");
      top.append(group(filter, groups), count);
      const results = box("div", "ed-results");
      dialog.append(top, results);
      /** @returns {void} */
      const render = () => {
        const q = input.value.trim();
        const items = (
          q ? catalog.search(q) : catalog.entries.map((entry) => ({ entry }))
        ).filter(({ entry }) => !groups.value || entry.family === groups.value);
        const showRibbon =
          allowRibbon &&
          (!groups.value || groups.value === ribbonEntry.family) &&
          ribbonMatch(q);
        const total = items.length;
        if (showRibbon) items.unshift({ entry: ribbonEntry });
        count.textContent =
          showRibbon && !total
            ? "1 map element"
            : total +
              " of " +
              catalog.entries.length +
              " landmarks" +
              (showRibbon ? " + 1 ribbon" : "");
        results.replaceChildren();
        results.scrollTop = 0;
        if (!items.length)
          results.append(
            hint("No matches. Try a shorter phrase or change the category."),
          );
        let index = 0;
        const more = button("Show more landmarks", () => add(true), "add");
        more.classList.add("ed-more");
        /** @param {boolean} focus @returns {void} */
        const add = (focus) => {
          const end = Math.min(index + 36, items.length);
          more.remove();
          for (; index < end; index++) {
            const { entry } = items[index];
            const card = button(
              entry.name,
              () => {
                dialog.close();
                onChoose(entry);
              },
              null,
              "ed-option",
            );
            if (entry === ribbonEntry) {
              const swatch = box("div", "ed-ribbon-sample");
              swatch.append(this.api.ribbonFace("Your label"));
              card.prepend(swatch);
            } else {
              const img = box("img");
              img.alt = "";
              img.loading = "lazy";
              img.src = this.api.file("art/" + entry.id + ".webp");
              card.prepend(img);
            }
            card.append(box("small", "", entry.idea));
            card.title = entry.purpose;
            results.append(card);
            if (focus) {
              card.focus();
              focus = false;
            }
          }
          if (index < items.length) results.append(more);
        };
        add(false);
      };
      groups.addEventListener("change", render);
      input.addEventListener("input", () => {
        if (input.value && family && groups.value === family) groups.value = "";
        render();
      });
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          results.querySelector("button")?.click();
        }
      });
      dialog.addEventListener(
        "close",
        () => {
          dialog.remove();
          this.picker = null;
        },
        { once: true },
      );
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) dialog.close();
      });
      this.shell.append(dialog);
      render();
      dialog.showModal();
      input.focus();
    }

    /**
     * @param {HTMLElement} el
     * @param {string} key
     * @param {string} text
     * @param {HTMLElement|boolean} [typing]
     * @param {string|boolean} [light]
     * @returns {void}
     */
    attr(el, key, text, typing, light) {
      this.transact(
        () => {
          if (el === this.source && key === "heading") {
            // Follow the title while retaining e.g. " | The Port of Livia".
            // An independently named browser tab is intentional. Leave it alone.
            const previous = value(el, key).trim() || "My atlas";
            const title = this.page.title;
            const suffix = title.slice(previous.length);
            if (
              !title ||
              (title.toLowerCase().startsWith(previous.toLowerCase()) &&
                (!suffix || /^\s+[|·:–-]/.test(suffix)))
            )
              this.page.title = (text.trim() || "My atlas") + suffix;
          }
          set(el, key, text);
        },
        { typing, light },
      );
    }
    /**
     * @param {HTMLElement} el
     * @param {string} key
     * @param {string} name
     * @param {string} [placeholder]
     * @param {string|boolean} [light]
     * @returns {HTMLElement}
     */
    field(el, key, name, placeholder = "", light) {
      const input = box("input");
      input.type = "text";
      input.placeholder = placeholder;
      input.value = value(el, key);
      input.dataset.edit = key;
      const simple = [
        "heading",
        "subtitle",
        "name",
        "label",
        "relation",
        "keywords",
      ].includes(key);
      const image = key === "background" || key === "src";
      // Save partial paths as the author types, but don't fetch a request
      // per keystroke. Apply an image on Enter or when the field loses focus.
      input.addEventListener("input", () =>
        this.attr(
          el,
          key,
          input.value,
          input,
          simple ? "text" : image || light,
        ),
      );
      if (image) {
        input.addEventListener("keydown", (event) => {
          if (event.key === "Enter" && !event.isComposing) input.blur();
        });
        input.addEventListener("change", () => {
          if (!this.source.contains(el)) return;
          this.redraw();
          if (key === "src") {
            const img = this.inspector.querySelector(".ed-art img");
            if (img) {
              img.src = this.place(el).marker.querySelector("img").src;
              img.nextElementSibling.querySelector("strong").textContent =
                this.place(el).sequence?.stages[0].name ||
                artFor(el)?.name ||
                "Custom artwork";
            }
          }
        });
      }
      return labelField(name, input);
    }
    /**
     * @param {HTMLElement} el
     * @param {string} key
     * @param {string} name
     * @param {Record<string,string>} options
     * @returns {HTMLElement}
     */
    option(el, key, name, options) {
      return select(name, options, value(el, key), (v) =>
        this.attr(el, key, v),
      );
    }
    /** @param {boolean} [keep] @returns {void} */
    inspect(keep = false) {
      const panel = this.inspector;
      const scroll = keep ? panel.scrollTop : 0;
      const open = keep
        ? all(panel, ".ed-fold[open]").map((n) => n.firstChild.textContent)
        : [];
      const el = this.target;
      const title = this.isSegment
        ? "Road segment"
        : {
            "roman-atlas": "Map settings",
            "atlas-road": "Road",
            "atlas-capital": "Capital",
            "atlas-place":
              value(el, "kind") === "ribbon" ? "Ribbon label" : "Place",
          }[tag(el)];
      const head = box("div", "ed-head");
      if (el !== this.source)
        head.append(
          button("Map", () => this.select(this.source), "canvas", "ed-link"),
        );
      head.append(box("h2", "", title));
      if (el === this.source)
        head.append(button("New map", () => this.newMap(), "add", "ed-link"));
      else if (tag(el) === "atlas-place")
        head.append(
          button(
            this.isSegment ? "Place" : "Road",
            () => this.select(this.isSegment ? el : el.parentElement),
            null,
            "ed-link",
          ),
        );
      const body = box("div", "ed-form");
      panel.replaceChildren(head, body);
      if (this.isSegment) this.segmentFields(body, el);
      else if (el === this.source) this.atlasFields(body);
      else if (tag(el) === "atlas-road") this.roadFields(body, el);
      else this.placeFields(body, el);
      if (keep)
        for (const n of all(panel, ".ed-fold"))
          if (open.includes(n.firstChild.textContent)) n.open = true;
      panel.scrollTop = scroll;
    }
    /** @param {HTMLElement} form @returns {void} */
    atlasFields(form) {
      const el = this.source;
      const { winding } = this.app.model;
      const addRoad = button(
        "Add road",
        () => {
          const region = winding
            ? ""
            : Object.keys(quarters).find(
                (k) => !this.app.plan.routes.some((r) => r.region === k),
              );
          this.slotClick({ region });
        },
        "add",
      );
      if (!winding && roads(el).length >= 4) {
        addRoad.disabled = true;
        addRoad.title =
          "The four quarters are in use. Switch to a continuous route to add more roads.";
      }
      const layout = select(
        "Layout",
        { classic: "Four quarters", route: "Continuous route" },
        winding ? "route" : "classic",
        (v) => this.changeLayout(v === "route"),
      );
      const presentation = group(
        layout,
        this.option(el, "reader", "Reader", {
          modal: "Dialog",
          side: "Side panel",
          floating: "Floating",
        }),
      );
      presentation.classList.add("ed-layout");
      form.append(
        this.field(el, "heading", "Title", "My atlas"),
        this.field(el, "subtitle", "Subtitle", "A short introduction"),
        presentation,
      );
      if (winding) {
        const input = box("input");
        input.type = "number";
        input.min = "2";
        input.max = "64";
        input.placeholder = "Automatic";
        input.value = value(el, "columns");
        input.addEventListener("change", () => {
          if (!input.checkValidity()) {
            input.reportValidity();
            return;
          }
          this.attr(el, "columns", input.value);
        });
        form.append(labelField("Stops per row", input));
      }
      const list = box("div", "ed-outline");
      list.append(group(box("h3", "", "Roads"), addRoad));
      for (const r of this.app.plan.routes) {
        const b = button(
          r.label,
          () => {
            this.select(r.el);
            this.reveal(r.el);
          },
          null,
          "ed-route-row",
        );
        b.style.setProperty("--tone", r.color);
        b.append(
          box(
            "small",
            "",
            r.places.length + (r.places.length === 1 ? " place" : " places"),
          ),
        );
        const more = mini(
          "Add place to " + r.label,
          () => this.slotClick({ road: r.el }),
          "add",
        );
        list.append(group(b, more));
      }
      form.append(
        list,
        hint(
          "Select a place to add a branch on any open side. Use a plus sign to add a building or ribbon label.",
        ),
      );
      if (addRoad.disabled)
        form.append(
          hint(
            "All four main roads are in use. You can still add branches and ribbon labels.",
          ),
        );
      const appearance = fold(
        "Appearance",
        this.option(el, "typeface", "Typeface", {
          classic: "Roman classic",
          book: "Book",
          system: "System",
        }),
        this.field(
          el,
          "background",
          "Background image",
          "Default illustrated terrain",
        ),
        this.option(el, "show-ideas", "Landmark examples", {
          off: "Hide in stories",
          on: "Show in stories",
        }),
      );
      const environment = fold(
        "Sound and traffic",
        this.option(el, "audio", "Sound", {
          on: "On after interaction",
          off: "Off",
        }),
        this.option(el, "travelers", "Travelers", {
          low: "Occasional",
          medium: "Frequent",
          off: "Off",
        }),
        hint(
          "Zoom in to see travelers. Choose View map to listen to the soundscape.",
        ),
      );
      form.append(
        appearance,
        environment,
        fold(
          "Navigation links",
          this.field(el, "guide", "Guide file", "guide.html", true),
          this.field(el, "companion", "Related map", "collection.html", true),
          this.field(
            el,
            "companion-label",
            "Link label",
            "All landmarks",
            true,
          ),
        ),
        fold(
          "Editing tips",
          hint(
            "Double-click a title or label to type on the map. Drag the background to pan, use the wheel to zoom, and press 0 to fit.",
          ),
          hint(
            "Use Ctrl or Command with Z to undo, Shift + Z to redo and S to download. Press E to switch between editing and reading.",
          ),
          hint(
            "Drafts stay in this browser. Keep the downloaded HTML in the same folder as the atlas files.",
          ),
        ),
      );
      form.append(
        button(
          "Return to original",
          () => this.originalView(),
          null,
          "ed-link",
        ),
      );
    }
    /** @returns {void} */
    originalView() {
      if (
        this.dirty &&
        !confirm("Some changes are not saved. Leave this draft?")
      )
        return;
      this.dispose();
      this.app.editor = null;
      this.app.refresh();
    }
    /** @param {HTMLElement} el @param {string} [key] @returns {HTMLElement} */
    color(el, key = "color") {
      const field = box("fieldset", "ed-palette");
      const ribbon = value(el, "kind") === "ribbon";
      field.append(
        box(
          "legend",
          "",
          key === "flag"
            ? "Banner color"
            : ribbon
              ? "Ribbon color"
              : "Road color",
        ),
      );
      const current =
        geometry.pigment(value(el, key)) ||
        (key === "flag"
          ? geometry.pigment("red")
          : ribbon
            ? this.place(el).road.color
            : this.road(el)?.color);
      for (const [keyName, name] of Object.entries(palette)) {
        const c = geometry.pigment(keyName);
        const b = button(
          name,
          () => this.attr(el, key, keyName),
          "check",
          "ed-swatch icon-only",
        );
        b.style.backgroundColor = c;
        b.setAttribute("aria-pressed", String(c === current));
        field.append(b);
      }
      const custom = box("input");
      custom.type = "color";
      custom.value = current || "#006f68";
      custom.setAttribute("aria-label", "Custom color");
      custom.title = "Custom color. Pale inks are darkened for legibility.";
      custom.addEventListener("input", () =>
        this.attr(el, key, custom.value, custom),
      );
      custom.addEventListener("change", () => this.inspect(true));
      field.append(custom);
      return field;
    }
    /** @param {HTMLElement} el @returns {HTMLElement} */
    traffic(el) {
      const selected = words(value(el, "travelers"));
      const field = box("div", "ed-checks");
      const isRoad = tag(el) === "atlas-road";
      /** @returns {void} */
      const update = () => {
        const values = all(field, "input:checked").map((c) => c.value);
        this.attr(el, "travelers", values.join(" "));
      };
      for (const [key, name] of Object.entries(travelers)) {
        const input = box("input");
        input.type = "checkbox";
        input.value = key;
        input.checked = selected.includes(key);
        input.addEventListener("change", update);
        const l = box("label");
        l.append(input, document.createTextNode(name));
        field.append(l);
      }
      return fold(
        "Traveler types",
        hint(
          isRoad
            ? "Leave unchecked to match nearby buildings."
            : "Leave unchecked to follow the road.",
        ),
        field,
        !isRoad &&
          button(
            selected.includes("auto")
              ? "Use road defaults"
              : "Match nearby buildings",
            () =>
              this.attr(
                el,
                "travelers",
                selected.includes("auto") ? "" : "auto",
              ),
            null,
            "ed-link",
          ),
      );
    }
    /**
     * @param {HTMLElement} el
     * @param {string} key
     * @param {string} name
     * @param {string} family
     * @returns {HTMLElement}
     */
    overlay(el, key, name, family) {
      const id = value(el, key);
      const art = catalog.find(id + ".webp");
      const pick = button(
        art?.name || "Choose " + name,
        () =>
          this.choose(
            "Choose " + name,
            label(el),
            (entry) => this.attr(el, key, entry.id),
            family,
          ),
        "add",
        "ed-wide",
      );
      if (art) {
        const img = box("img");
        img.alt = "";
        img.src = this.api.file("art/" + art.id + ".webp");
        pick.firstChild.replaceWith(img);
      }
      return group(
        pick,
        art && mini("Remove " + name, () => this.attr(el, key, ""), "close"),
      );
    }
    /** @param {HTMLElement} form @param {HTMLElement} el @returns {void} */
    roadFields(form, el) {
      const road = this.road(el);
      const winding = this.app.model.winding;
      form.append(
        this.field(el, "label", "Ribbon label", "Name this road"),
        this.color(el),
      );
      if (!winding) {
        const regions = {};
        for (const [key, name] of Object.entries(quarters)) {
          const used = this.app.plan.routes.find(
            (r) => r.region === key && r !== road,
          );
          regions[key] = name + (used ? " (swap with " + used.label + ")" : "");
        }
        form.append(
          select("Quarter", regions, road.region, (v) =>
            this.changeRegion(el, v),
          ),
        );
      }
      form.append(
        group(
          this.option(el, "bend", "Curve", turns),
          this.option(el, "direction", "Travel direction", directions),
        ),
        this.overlay(el, "via", "crossing", "Crossings"),
        this.traffic(el),
      );
      const list = box("div", "ed-outline");
      list.append(
        group(
          box("h3", "", "Places"),
          button("Add place", () => this.slotClick({ road: el }), "add"),
        ),
      );
      for (const p of road.places) {
        const b = button(
          p.heading,
          () => {
            this.select(p.el);
            this.reveal(p.el);
          },
          null,
          "ed-route-row",
        );
        b.style.setProperty("--tone", road.color);
        list.append(
          group(
            b,
            mini(
              "Edit road to " + p.heading,
              () => this.select(p.el, true),
              "connect",
            ),
          ),
        );
      }
      form.append(list);
      if (!winding && road.places.some((p) => !p.branch))
        form.append(
          button(
            "Extend road " + angle(road.region),
            () => this.slotClick({ road: el, extend: angle(road.region) }),
            "add",
          ),
        );
      if (winding) form.append(this.sequenceControls(el, roads(this.source)));
      if (roads(this.source).length > 1)
        form.append(
          button(
            "Remove road",
            () => this.removeRoad(el),
            "remove",
            "ed-danger",
          ),
        );
    }
    /** @param {HTMLElement} form @param {HTMLElement} el @returns {void} */
    segmentFields(form, el) {
      const p = this.place(el),
        road = p.road;
      const prior = road.places
        .slice(0, road.places.indexOf(p))
        .filter((q) => !q.branch)
        .at(-1);
      const origin =
        p.origin?.heading ||
        (this.app.model.winding && prior ? prior.heading : road.label);
      form.append(box("h3", "", "To " + p.heading), hint("From " + origin));
      if (p.branch) form.append(this.spacingControls(p));
      form.append(
        group(
          button("Change start", () => this.begin("origin", el), "connect"),
          value(el, "from") &&
            button("Reset route", () =>
              this.transact(
                () => {
                  resetLink(el);
                  return el;
                },
                { segment: true },
              ),
            ),
        ),
        this.option(el, "bend", "Curve", { "": "Follow road", ...turns }),
        this.option(el, "direction", "Travel direction", {
          "": "Follow road",
          ...directions,
        }),
        this.overlay(el, "via", "crossing", "Crossings"),
        this.field(
          el,
          "relation",
          "Connection note",
          "What links these places?",
          true,
        ),
        this.traffic(el),
        button("Edit " + road.label, () => this.select(road.el), "canvas"),
      );
    }
    /**
     * @param {HTMLElement} el
     * @param {HTMLElement[]} list
     * @returns {HTMLElement}
     */
    sequenceControls(el, list) {
      const i = list.indexOf(el);
      /** @param {number} d @returns {void} */
      const move = (d) => {
        const other = list[i + d];
        if (!other) return;
        if (tag(el) === "atlas-place" && !this.app.model.winding)
          return this.swapPlaces(el, other);
        this.transact(
          () => {
            if (d < 0) other.before(el);
            else other.after(el);
            return el;
          },
          { focus: true },
        );
      };
      const prev = button("Earlier", () => move(-1), "up");
      const next = button("Later", () => move(1), "down");
      prev.disabled = i <= 0;
      next.disabled = i >= list.length - 1;
      return group(prev, next);
    }
    /** @param {HTMLElement} form @param {HTMLElement} el @returns {void} */
    placeFields(form, el) {
      const p = this.place(el),
        item = artFor(el);
      /** @returns {void} */
      const choose = () =>
        this.choose(
          "Change artwork",
          "Keep the story and position.",
          (entry) => {
            this.transact(() => {
              if (value(el, "name") === item?.name) set(el, "name", entry.name);
              if (value(el, "heading") === item?.name)
                set(el, "heading", entry.name);
              set(el, "src", "art/" + entry.id + ".webp");
              if (p.sequence) {
                const sequence = words(value(el, "stages"));
                sequence[0] = entry.id;
                set(el, "stages", sequence.join(" "));
              }
              return el;
            });
          },
        );
      if (p.ribbon) {
        form.append(
          this.field(el, "heading", "Ribbon label", "Name this junction"),
          this.color(el),
        );
        if (value(el, "color"))
          form.append(
            button(
              "Use road color",
              () => this.attr(el, "color", ""),
              null,
              "ed-link",
            ),
          );
      } else {
        const art = button("Change artwork", choose, null, "ed-art");
        const img = box("img");
        img.src = p.marker.querySelector("img").src;
        img.alt = "";
        art.prepend(img);
        art.lastChild.prepend(
          box(
            "strong",
            "",
            p.sequence?.stages[0].name || item?.name || "Custom artwork",
          ),
        );
        form.append(
          art,
          this.field(el, "heading", "Heading", "What happens here?"),
          this.field(el, "name", "Landmark name", "Optional caption"),
        );
      }
      if (!p.main) form.append(this.branchControls(p));
      const actions = group(
        !p.main && button("Move", () => this.begin("move", el), "move"),
        button("Connect", () => this.begin("connect", el), "connect"),
        button("Read", () => this.app.openPlace(this.place(el)), "view"),
      );
      actions.classList.add("ed-actions");
      form.append(actions);
      if (p.branch) form.append(this.spacingControls(p));
      if (!p.main)
        form.append(
          button(
            "Incoming road",
            () => this.select(el, true),
            "connect",
            "ed-link",
          ),
        );
      form.append(this.story(el));
      if (!p.main) {
        form.append(
          fold(
            "Position and order",
            this.sequenceControls(el, places(el.parentElement)),
            button(
              "Insert after this place",
              () =>
                this.slotClick({
                  road: el.parentElement,
                  before: el.nextElementSibling,
                }),
              "add",
            ),
            hint(
              p.branch
                ? "Drag to a spacing target to change the gap and keep the branch together. Drop on a place to swap."
                : "Drag to swap with another place. Use Move to choose a slot on a different road.",
            ),
          ),
        );
      }
      if (p.ribbon) {
        form.append(
          this.traffic(el),
          button(
            "Remove ribbon",
            () => this.removePlace(el),
            "remove",
            "ed-danger",
          ),
        );
        return;
      }
      form.append(
        fold(
          "Marker and banner",
          this.overlay(el, "marker", "marker", "Status markers"),
          this.field(el, "faction", "Faction", "Team or alliance"),
          this.field(el, "insignia", "Banner letters", "Up to two letters"),
          this.color(el, "flag"),
        ),
      );
      const stages = fold(
        "Building stages",
        hint(
          "The first drawing replaces the usual illustration. Readers can step through the sequence.",
        ),
      );
      const ids = words(value(el, "stages"));
      /** @returns {void} */
      const save = () => this.attr(el, "stages", ids.join(" "));
      ids.forEach((id, i) => {
        const entry = catalog.find(id + ".webp");
        const name = entry?.name || id;
        const earlier = mini(
          "Move " + name + " earlier",
          () => {
            ids.splice(i - 1, 0, ...ids.splice(i, 1));
            save();
          },
          "up",
        );
        earlier.disabled = !i;
        stages.append(
          group(
            box("span", "", name),
            earlier,
            mini(
              "Remove " + name,
              () => {
                ids.splice(i, 1);
                save();
              },
              "close",
            ),
          ),
        );
      });
      stages.append(
        button(
          "Add stage",
          () =>
            this.choose(
              "Add stage",
              label(el),
              (entry) => {
                ids.push(entry.id);
                save();
              },
              "Library stages",
            ),
          "add",
        ),
      );
      form.append(stages);
      const profiles = { "": "From artwork", none: "Silent" };
      for (const id of catalog.profiles)
        profiles[id] = id
          .replaceAll("-", " ")
          .replace(/^./, (v) => v.toUpperCase());
      const tools = fold(
        "Sound and search",
        this.option(el, "sound", "Sound profile", profiles),
        this.field(
          el,
          "keywords",
          "Extra search terms",
          "Ideas, names or actions",
          true,
        ),
        this.field(el, "src", "Image path", "art/forum.webp"),
      );
      form.append(tools);
      if (!p.main)
        form.append(
          this.traffic(el),
          button(
            "Remove place",
            () => this.removePlace(el),
            "remove",
            "ed-danger",
          ),
        );
    }

    // Story blocks keep live inline text and links. The working node lives
    // in the panel only. Copy its sanitized children, never its editor UI.
    /** @param {HTMLElement} el @returns {HTMLElement} */
    story(el) {
      const section = box("section", "ed-story");
      const menu = box("select");
      menu.setAttribute("aria-label", "Story block type");
      const types = {
        p: "Paragraph",
        h3: "Heading",
        q: "Quote",
        ul: "Bullet list",
        ol: "Numbered list",
        details: "Details",
      };
      for (const [v, t] of Object.entries(types)) menu.add(new Option(t, v));
      /** @param {AtlasMutation} fn @returns {void} */
      const changed = (fn) => this.transact(fn, { light: true });
      /** @returns {void} */
      const add = () => {
        const kind = menu.value;
        const block = el.ownerDocument.createElement(kind);
        if (kind === "details") block.innerHTML = "<summary></summary><p></p>";
        if (kind === "ul" || kind === "ol") block.innerHTML = "<li></li>";
        changed(() => {
          el.append(block);
        });
        const last = this.inspector.querySelector(
          ".ed-block:last-child [contenteditable]",
        );
        last?.focus();
        scrollToRow(last);
      };
      section.append(
        group(box("h3", "", "Story"), menu, button("Add", add, "add")),
      );
      if (!el.children.length && !el.textContent.trim()) {
        const draft = el.ownerDocument.createElement("p");
        const pad = this.editable(
          draft,
          "Paragraph",
          "Write the first paragraph…",
          () => {
            if (!draft.parentNode) el.append(draft);
          },
        );
        section.append(pad);
        return section;
      }
      const rows = Array.from(el.childNodes).filter(
        (c) => c.nodeType === 1 || (c.nodeType === 3 && c.data.trim()),
      );
      rows.forEach((block, i) => {
        const kind = tag(block);
        const row = box("div", "ed-block");
        const up = mini(
          "Move block up",
          () =>
            changed(() => {
              rows[i - 1].before(block);
            }),
          "up",
        );
        const down = mini(
          "Move block down",
          () =>
            changed(() => {
              rows[i + 1].after(block);
            }),
          "down",
        );
        up.disabled = i === 0;
        down.disabled = i === rows.length - 1;
        const name =
          types[kind] || (kind === "blockquote" ? "Quote" : kind || "Text");
        row.append(
          group(
            box("small", "", name),
            up,
            down,
            mini("Remove block", () => changed(() => block.remove()), "remove"),
          ),
        );
        if (kind === "details") {
          const summary = block.querySelector(":scope > summary");
          const title = summary || el.ownerDocument.createElement("summary");
          row.append(
            this.editable(title, "Details title", "Click to expand", () => {
              if (!title.parentNode) block.prepend(title);
            }),
          );
          const copy = el.ownerDocument.createElement("div");
          for (const n of block.childNodes)
            if (n !== summary) copy.append(n.cloneNode(true));
          row.append(
            this.editable(copy, "Details text", "Add the explanation…", () => {
              block.replaceChildren(
                title,
                ...Array.from(copy.childNodes, (c) => c.cloneNode(true)),
              );
            }),
          );
        } else if (block.nodeType === 3) {
          const temp = el.ownerDocument.createElement("p");
          temp.textContent = block.data;
          row.append(
            this.editable(
              temp,
              "Story text",
              "Type here…",
              () => (block.data = temp.textContent),
            ),
          );
        } else if (["hr", "img", "br"].includes(kind))
          row.append(hint(value(block, "alt") || kind));
        else {
          row.append(this.editable(block, name, "Write here…"));
          for (const [n, a] of all(block, "a").entries()) {
            const input = box("input");
            input.value = value(a, "href");
            input.addEventListener("change", () => {
              if (!usable(input.value)) {
                input.value = value(a, "href");
                return this.message(
                  "Use a web address or a relative link.",
                  true,
                );
              }
              changed(() => {
                const link = all(block, "a")[n];
                if (link) set(link, "href", input.value);
              });
            });
            row.append(labelField("Link to " + a.textContent.trim(), input));
          }
        }
        section.append(row);
      });
      return section;
    }
    /**
     * @param {HTMLElement} block
     * @param {string} name
     * @param {string} placeholder
     * @param {() => void} [after]
     * @returns {HTMLElement}
     */
    editable(block, name, placeholder, after = () => {}) {
      const kind = tag(block);
      const pad = box(
        ["h2", "h3", "h4", "q", "ul", "ol", "blockquote", "pre"].includes(kind)
          ? kind
          : "div",
        "ed-writing",
      );
      pad.setAttribute("contenteditable", "true");
      pad.setAttribute("role", "textbox");
      pad.setAttribute("aria-label", name);
      pad.setAttribute("aria-multiline", "true");
      pad.dataset.placeholder = placeholder;
      pad.innerHTML = block.innerHTML;
      /** @returns {void} */
      const commit = () =>
        this.transact(
          () => {
            const t = template(pad.innerHTML);
            safeStory(t);
            // Browsers use div for a new line in a generic editing host.
            // Normalize these to a valid inline break inside a paragraph.
            if (
              ![
                "div",
                "ul",
                "ol",
                "section",
                "blockquote",
                "table",
                "figure",
              ].includes(kind)
            )
              for (const line of all(t, "div,p"))
                line.replaceWith(
                  block.ownerDocument.createElement("br"),
                  ...line.childNodes,
                );
            block.replaceChildren(...t.childNodes);
            after();
          },
          { typing: pad, light: true },
        );
      pad.addEventListener("input", commit);
      pad.addEventListener("drop", (e) => e.preventDefault());
      pad.addEventListener("paste", (e) => {
        e.preventDefault();
        const text = e.clipboardData.getData("text/plain");
        // A plain-text insertion keeps local files, images, styling and
        // executable fragments out of the shadow DOM and the export.
        if (!document.execCommand?.("insertText", false, text)) {
          const selection =
            this.app.shadowRoot.getSelection?.() || window.getSelection();
          if (!selection?.rangeCount || !pad.contains(selection.anchorNode))
            return;
          const range = selection.getRangeAt(0);
          range.deleteContents();
          const node = document.createTextNode(text);
          range.insertNode(node);
          range.setStartAfter(node);
          range.collapse(true);
          commit();
        }
      });
      return pad;
    }
  }
  root.RomanAtlasEditor = Editor;
})(window);
