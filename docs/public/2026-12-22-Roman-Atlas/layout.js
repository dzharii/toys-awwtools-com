/**
 * Roman Atlas • layout and authoring rules
 *
 * Pure geometry. All coordinates are CSS pixels in an unscaled world. This
 * file has no DOM dependencies. A road owns one quadrant and an ordered set
 * of places. Its ribbon is also a junction in the graph. Keeping the plan
 * separate from the camera makes zooming free of layout recalculations.
 *
 * Loaded as a classic script so the package works from file:// as well as
 * HTTP. The optional CommonJS export lets you exercise the math in Node.
 */
/** @typedef {{x:number, y:number, size?:number, cap?:number, captionHeight?:number, ribbon?:boolean, branch?:string}} AtlasPoint */
/** @typedef {{left:number, right:number, top:number, bottom:number}} AtlasBounds */
/** @typedef {{rx:number, top:number, bottom:number}} AtlasCut */
/** @typedef {{a:AtlasPoint, b:AtlasPoint, c:AtlasPoint, d:AtlasPoint, path:string}} AtlasCurve */
/** @typedef {AtlasCurve & AtlasBounds & {lengths:Float64Array, length:number, offset?:number, laneWidth?:number}} AtlasSegment */
/** @typedef {AtlasPoint & {angle:number}} AtlasSample */
/** @typedef {AtlasPoint & {scale:number}} AtlasCamera */
/** @typedef {{places:AtlasEntry[], region?:string, label?:string, color?:string, bend?:string, el?:HTMLElement}} AtlasGroup */
/** @typedef {{el?:HTMLElement, heading?:string, id?:string, seat?:number, from?:string, branch?:string, spacing?:string, extend?:string, position?:string, bend?:string}} AtlasEntry */
/** @typedef {AtlasEntry & AtlasPoint & {origin?:AtlasStop, road?:AtlasRoute, marker?:HTMLElement, main?:boolean}} AtlasStop */
/** @typedef {AtlasGroup & {hub:AtlasPoint, places:AtlasStop[]}} AtlasRoute */
/** @typedef {{center:AtlasPoint, routes:AtlasRoute[], width:number, height:number, mobile:boolean, u:number, winding?:boolean, branched?:boolean, extended?:boolean}} AtlasPlan */
/** @typedef {{groups:AtlasGroup[], issues:string[]}} AtlasArrangement */
/** @typedef {(groups:AtlasGroup[]) => AtlasPlan} AtlasAllocator */
(function (root) {
  "use strict";

  const quarters = ["nw", "ne", "sw", "se"];
  const seats = ["outer", "inner", "side"];
  // These sides describe geography. The separate "direction" attribute
  // controls travelers, including on roads with no moving traffic.
  const sides = Object.freeze(["up", "right", "down", "left"]);
  /** @param {string} side @returns {string} */
  const opposite = (side) => sides[(sides.indexOf(side) + 2) % 4];
  /** @param {AtlasPoint} a @param {AtlasPoint} b @returns {string} */
  function sideBetween(a, b) {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    return Math.abs(dx) >= Math.abs(dy)
      ? dx > 0
        ? "right"
        : "left"
      : dy > 0
        ? "down"
        : "up";
  }
  const colors = {
    jade: "#006f68",
    blue: "#244e92",
    plum: "#753c80",
    red: "#a53e28",
  };
  /**
   * @param {number} v
   * @param {number} low
   * @param {number} high
   * @returns {number}
   */
  const clamp = (v, low, high) => Math.max(low, Math.min(v, high));

  // Reserve every explicit choice before filling empty spaces. A later hint
  // can never push an earlier automatic item out of the document. A duplicate
  // hint only loses its preference, never its content.
  /**
   * @param {AtlasGroup[]|AtlasEntry[]} items
   * @param {string[]} hints
   * @param {string} attribute
   * @param {number} capacity
   * @param {string[]} issues
   * @returns {number[]}
   */
  function assign(items, hints, attribute, capacity, issues) {
    const used = new Set();
    const result = items.map((item) => {
      const hint = item[attribute];
      if (!hint || hint === "auto") return -1;
      const n = hints.indexOf(hint);
      if (n < 0 || used.has(n)) {
        issues.push(
          "Ignored " +
            attribute +
            '="' +
            hint +
            '" on ' +
            (item.label || item.heading) +
            ". This will be placed automatically.",
        );
        return -1;
      }
      used.add(n);
      return n;
    });
    let cursor = 0;
    return result.map((v) => {
      if (v >= 0) return v;
      while (used.has(cursor)) cursor++;
      if (cursor >= capacity)
        throw Error(
          "Each map has room for four roads. Add another place inside an existing road.",
        );
      used.add(cursor);
      return cursor++;
    });
  }

  // Ribbons carry light lettering, while the same pigment labels white
  // paper in the reader. Darken overly pale custom inks while preserving hue.
  // The built-in inks already meet the target on both of these surfaces.
  /** @param {string} choice @returns {string|null} */
  function pigment(choice) {
    if (Object.hasOwn(colors, choice)) return colors[choice];
    if (!/^#[0-9a-f]{6}$/i.test(choice)) return null;
    const rgb = choice
      .slice(1)
      .match(/../g)
      .map((c) => parseInt(c, 16));
    /** @param {number} value @returns {number} */
    const linear = (value) =>
      value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4;
    /** @returns {number} */
    function luminance() {
      return (
        0.2126 * linear(rgb[0]) +
        0.7152 * linear(rgb[1]) +
        0.0722 * linear(rgb[2])
      );
    }
    while (luminance() > 0.17) {
      for (let i = 0; i < 3; i++) rgb[i] = Math.floor(rgb[i] * 0.95);
    }
    return "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");
  }

  /**
   * @param {AtlasGroup[]} roads
   * @param {boolean} [winding]
   * @returns {AtlasArrangement}
   */
  function arrange(roads, winding = false) {
    const issues = [];
    // In a continuous itinerary there is no limit on the number of
    // ribbons. A ribbon uses one slot, so even short chapters cannot collide.
    if (winding) {
      const groups = roads.map((road, i) => {
        const color = pigment(road.color || Object.keys(colors)[i % 4]);
        if (!color)
          issues.push("Unknown color on " + road.label + ". Using jade.");
        return {
          ...road,
          color: color || colors.jade,
          places: road.places.map((p) => ({ ...p, extend: "" })),
        };
      });
      return { groups, issues };
    }
    const q = assign(roads, quarters, "region", 4, issues);
    const groups = roads.map((road, i) => {
      const region = quarters[q[i]];
      const choice = road.color || Object.keys(colors)[q[i]];
      const color = pigment(choice);
      if (!color) issues.push('Unknown color "' + choice + '". Using jade.');
      // Outward stops occupy their own columns. Keep them out of the
      // quadrant allocator so extending one route never moves the others.
      const anchors = road.places.filter((p) => !p.extend && !p.branch);
      const slots = assign(anchors, seats, "position", Infinity, issues);
      let next = 0;
      const direction = region.endsWith("e") ? "right" : "left";
      for (const [index, place] of road.places.entries()) {
        if (!place.extend) continue;
        if (place.extend !== direction) {
          throw Error(
            "For " +
              region +
              ', use extend="' +
              direction +
              '" on ' +
              place.heading +
              ".",
          );
        }
        if (index === 0)
          throw Error(
            "Put a regular place before extending " + road.label + ".",
          );
      }
      return {
        ...road,
        color: color || colors.jade,
        region,
        places: road.places.map((p) => ({
          ...p,
          seat: p.extend || p.branch ? null : slots[next++],
        })),
      };
    });
    return { groups, issues };
  }

  /** An alternating vertical trail keeps touch targets large on a phone.
   * On narrow screens the line follows document order. The reader keeps
   * explicit parent links available on both layouts.
   * @param {AtlasGroup[]} groups
   * @param {number} width
   * @param {boolean} [winding]
   * @returns {AtlasPlan}
   */
  function trail(groups, width, winding = false) {
    const u = clamp(width / 420, 0.82, 1.22);
    const center = {
      x: width / 2,
      y: 170 + 113 * u,
      size: 205 * u,
      cap: 0.82 * width,
    };
    let y = center.y + center.size / 2 + 116;
    const routes = groups.map((g, i) => {
      const hub = { x: width / 2, y };
      y += winding ? Math.max(133, 135 * u) : 123 * u;
      const places = g.places.map((place, j) => {
        const left = (i + j) % 2 === 0;
        const x = width * (left ? 0.276 : 0.724);
        const pos = {
          ...place,
          x,
          y,
          size: Math.min(149 * u, width * 0.385),
          cap: width * 0.432,
        };
        y += winding ? Math.max(152, 148 * u) : 124 * u;
        return pos;
      });
      y += 113;
      return { ...g, hub, places };
    });
    return { center, routes, width, height: y - 52, mobile: true, u, winding };
  }

  /**
   * Three traditional positions make an asymmetric wave in each quarter.
   * Additional places form offset pairs beyond that wave. Expand the paper
   * on the affected side instead of colliding with the central forum.
   * @param {AtlasGroup[]} groups
   * @param {number} width
   * @param {number} availableHeight
   * @returns {AtlasPlan}
   */
  function baseSpread(groups, width, availableHeight) {
    const h = Math.max(680, availableHeight);
    const u = clamp(Math.min(width / 1390, h / 870), 0.72, 1.5);
    const spacing = 242 * u;

    // Work in the original coordinate system, then offset everything by the
    // westward run. Parallel roads share the same columns on opposite rows.
    const pitch = Math.max(192, width * 0.184, 249 * u);
    /** @param {AtlasGroup} group @returns {number} */
    const gutter = (group) =>
      group.places.some((p) => p.seat === 2) ? 0.105 * width : 0;
    /** @param {string} direction @returns {number} */
    const reach = (direction) =>
      Math.max(
        0,
        ...groups.map((g) => {
          const count = g.places.filter((p) => p.extend === direction).length;
          return count ? count * pitch + gutter(g) : 0;
        }),
      );
    const west = reach("left"),
      east = reach("right");
    /** @param {string} side @returns {number} */
    function extra(side) {
      return (
        Math.max(
          0,
          ...groups
            .filter((g) => g.region[0] === side)
            .map((g) =>
              Math.ceil((g.places.filter((p) => !p.extend).length - 3) / 2),
            ),
        ) * spacing
      );
    }
    const above = extra("n");
    const height = h + above + extra("s");
    const center = {
      x: west + width / 2,
      y: above + h * 0.458,
      size: 281 * u,
      cap: width * 0.235,
    };
    const routes = groups.map((g) => {
      const north = g.region[0] === "n";
      /** @param {number} fraction @returns {number} */
      const align = (fraction) =>
        west + width * (g.region[1] === "w" ? fraction : 1 - fraction);
      // The southern ribbon and inner seat stop a little earlier, leaving
      // space for the camera bar even on a short laptop with two-line labels.
      const hub = { x: align(0.284), y: above + h * (north ? 0.422 : 0.64) };
      let extension = 0;
      const places = g.places.map((p) => {
        // An undulating series past the edge of the original quarter.
        // Advancing by a full column leaves space for two-line captions.
        if (p.extend) {
          const column = ++extension;
          const x =
            align(0.187) +
            (p.extend === "right" ? 1 : -1) * (pitch * column + gutter(g));
          const wave = column % 2 === 1 ? 0.354 : 0.189;
          return {
            ...p,
            x,
            y: above + h * (north ? wave : 1 - wave),
            size: 151 * u,
            cap: Math.min(pitch * 0.92, width * 0.174),
          };
        }
        const b = p.seat;
        const inner = b === 1 || (b > 2 && b % 2 === 0);
        const side = b === 2;
        const size = (side ? 140 : 151) * u;
        let x = align(side ? 0.096 : inner ? 0.358 : 0.187);
        let y =
          above +
          h *
            (side
              ? north
                ? 0.394
                : 0.627
              : inner
                ? north
                  ? 0.238
                  : 0.757
                : north
                  ? 0.178
                  : 0.836);
        if (b > 2) {
          const row = Math.ceil((b - 2) / 2);
          y += (north ? -1 : 1) * row * spacing;
          x = align(inner ? 0.36 : 0.146);
        }
        return { ...p, x, y, size, cap: width * (side ? 0.174 : 0.167) };
      });
      return { ...g, hub, places };
    });
    return {
      center,
      routes,
      width: west + width + east,
      height,
      u,
      mobile: false,
      extended: Boolean(west || east),
    };
  }

  /**
   * One continuous route, including its chapter ribbons. Slot i in an odd
   * row is mirrored so the road turns down at the end of every row. Both
   * rows share the same small wave at each column. This leaves room for
   * two caption lines even at a turn. No pixel buffer the size of the map
   * is ever allocated. The DOM and SVG use these logical coordinates.
   * @param {AtlasGroup[]} groups
   * @param {number} requestedColumns
   * @param {number} viewWidth
   * @param {number} viewHeight
   * @returns {AtlasPlan}
   */
  function baseRoute(groups, requestedColumns, viewWidth, viewHeight) {
    const count = groups.reduce((sum, r) => sum + 1 + r.places.length, 1);
    const automatic = Math.ceil(Math.sqrt(count * 1.8));
    const columns = Math.min(
      count,
      clamp(requestedColumns || automatic, 2, 64),
    );
    let pitch = 254,
      step = 274,
      pad = 174,
      top = 244,
      initialScale = 1;
    // Fit whole cells on the first screen. The title and camera are in
    // viewport pixels, whereas spacing is in world pixels. Convert once,
    // then let every subsequent row use the same pitch. Row turns stay
    // in place when the reader pans, zooms or opens a story.
    if (viewWidth && viewHeight) {
      const across = clamp(Math.round(viewWidth / 265), 4, 32);
      const ideal = clamp(viewWidth / (across * 270), 0.85, 1.08);
      const title = clamp(viewHeight * 0.15, 120, 196);
      const room = Math.max(200, viewHeight - title - 96);
      const rows = Math.max(1, Math.round(room / (269 * ideal)));
      initialScale = clamp(room / (264 + 248 * (rows - 1)), 0.8, ideal);
      pitch = viewWidth / (across * initialScale);
      pad = pitch / 2;
      top = title / initialScale + 105;
      step =
        rows > 1
          ? Math.max(248, (room / initialScale - 264) / (rows - 1))
          : Math.max(268, room / initialScale);
    }
    let cursor = 0;
    /** @returns {AtlasPoint} */
    function slot() {
      const i = cursor++;
      const row = Math.floor(i / columns);
      const col = row % 2 ? columns - 1 - (i % columns) : i % columns;
      return {
        x: pad + pitch * col,
        y: top + step * row + 24 * Math.sin(col * 1.9),
      };
    }
    const center = { ...slot(), size: 193, cap: 235 };
    const routes = groups.map((g) => ({
      ...g,
      hub: slot(),
      places: g.places.map((p) => ({ ...p, ...slot(), size: 161, cap: 230 })),
    }));
    return {
      center,
      routes,
      u: 1,
      mobile: false,
      extended: true,
      winding: true,
      initialScale,
      width: pad * 2 + pitch * (columns - 1),
      height: top + 285 + step * (Math.ceil(count / columns) - 1),
    };
  }

  // Allocate the old road first. A side trip never consumes a seat in a
  // quarter, a step in the legacy wave, or a turn in the continuous route.
  // Bring the branches back in document order after assigning coordinates.
  /**
   * @param {AtlasGroup[]} groups
   * @param {number} width
   * @param {number} height
   * @returns {AtlasPlan}
   */
  function spread(groups, width, height) {
    return branching(groups, (base) => baseSpread(base, width, height));
  }
  /**
   * @param {AtlasGroup[]} groups
   * @param {number} columns
   * @param {number} width
   * @param {number} height
   * @returns {AtlasPlan}
   */
  function windingRoute(groups, columns, width, height) {
    return branching(groups, (base) => baseRoute(base, columns, width, height));
  }

  // One step moves forward along a road and across to the other side of
  // its centerline. Lengthen only the forward component. A wide gap must
  // never skip a crest or change the phase of all the stops that follow.
  const spacings = Object.freeze({ normal: 1, wide: 1.5, double: 2 });
  // World pixels at unit scale. Both the bounds calculator and the editor
  // must leave room for the same drag target at the next spacing.
  const branchMetrics = Object.freeze({
    pitch: 312, // Forward distance before collision clearance.
    gap: 14, // Minimum space between caption-aware boxes.
    handleRadius: 56, // Extra space beyond the spacing target.
    run: Object.freeze([144, 108, 62]), // Preferred lateral offsets in order.
    turn: Object.freeze([144, 108, -144, -108, 62, -62]), // Allow reflected starts.
  });
  /** @param {number} unit @returns {number} */
  function branchRoom(unit) {
    return (
      (branchMetrics.pitch * (spacings.wide - spacings.normal) +
        branchMetrics.handleRadius) *
      unit
    );
  }
  /** @param {number} unit @param {string} spacing @returns {number} */
  function branchStep(unit, spacing) {
    const scale = Object.hasOwn(spacings, spacing) ? spacings[spacing] : 1;
    return branchMetrics.pitch * unit * scale;
  }

  /**
   * @param {AtlasGroup[]} groups
   * @param {AtlasAllocator} build
   * @returns {AtlasPlan}
   */
  function branching(groups, build) {
    if (!groups.some((g) => g.places.some((p) => p.branch)))
      return build(groups);
    const base = groups.map((g) => ({
      ...g,
      places: g.places.filter((p) => !p.branch),
    }));
    const plan = build(base);
    const { u, center } = plan;
    const origin = { x: center.x, y: center.y };
    const pending = [],
      placed = [center],
      byId = new Map(),
      cuts = [];
    const size = (plan.winding ? 161 : 151) * u;
    const cap = 230 * u;
    // Remember the actual phase on each arm, independent of document
    // order, nearby forks and later translations of the drawing.
    const phases = new Map();
    for (const [i, r] of plan.routes.entries()) {
      placed.push(r.hub, ...r.places);
      let n = 0,
        extension = 0;
      r.places = groups[i].places.map((p) => {
        const point = p.branch
          ? { ...p, size, cap, roadBend: r.bend }
          : r.places[n++];
        if (p.branch) pending.push(point);
        // A traditional extension already has a wave in baseSpread.
        // Continue its last rise or fall when the author switches to +.
        if (point.extend) {
          const first = r.region.startsWith("n") ? 1 : -1;
          phases.set(point, ++extension % 2 ? first : -first);
        }
        if (p.id) byId.set(p.id, point);
        return point;
      });
    }

    // Collision boxes include the caption below a building. A ribbon
    // needs room for its two tails but has no caption below the fabric.
    /** @param {AtlasPoint} p @returns {AtlasCut} */
    function box(p) {
      if (!p.size || p.ribbon)
        return {
          rx: Math.max(86, 116 * u),
          top: Math.max(22, 26 * u),
          bottom: Math.max(22, 26 * u),
        };
      const half = p.size / 2;
      return {
        rx: Math.max(p.cap / 2, half),
        top: half,
        bottom: half + Math.max(58, 65 * u),
      };
    }
    const bounds = new Map(placed.map((p) => [p, box(p)]));
    const gap = branchMetrics.gap * u;
    /**
     * @param {AtlasPoint} p
     * @param {AtlasCut} b
     * @param {AtlasPoint} q
     * @param {AtlasCut} c
     * @returns {boolean}
     */
    const overlaps = (p, b, q, c) =>
      Math.abs(p.x - q.x) < b.rx + c.rx + gap &&
      p.y + b.bottom + gap > q.y - c.top &&
      p.y - b.top - gap < q.y + c.bottom;
    /** @param {AtlasStop} p @param {AtlasPoint} a @returns {void} */
    function attach(p, a) {
      const axis = ["left", "right"].includes(p.branch) ? "x" : "y";
      const lateral = axis === "x" ? "y" : "x";
      const sign = ["left", "up"].includes(p.branch) ? -1 : 1;
      const b = box(p),
        parent = bounds.get(a);
      /** @param {AtlasCut} from @param {AtlasCut} to @returns {number} */
      const clearance = (from, to) =>
        axis === "x"
          ? from.rx + to.rx
          : sign > 0
            ? from.bottom + to.top
            : from.top + to.bottom;
      const step = Math.max(
        branchStep(u, p.spacing),
        clearance(parent, b) + gap + 4,
      );
      const incoming = a.branch || a.extend;
      // Reverse the last rise on a run. On a turn, start on the outside
      // of the elbow. New arms from a classic seat dip toward the mean.
      const along =
        incoming && (incoming === p.branch || incoming === opposite(p.branch));
      const turn = incoming && !along;
      const phase = along
        ? -phases.get(a)
        : turn
          ? ["down", "right"].includes(incoming)
            ? 1
            : -1
          : a[lateral] < center[lateral]
            ? 1
            : -1;
      p[axis] = a[axis] + step * sign;

      // In open terrain the offsets alternate by 144 units, close to the
      // classic 0.165 * 870 wave. In crowded terrain try a shallower wave
      // or its reflection. Never use zero as the "free" first candidate.
      // Widening a link reserves the space it passes through as well, so
      // a road cannot simply tunnel through the next drawing in its row.
      let best;
      // Only the first step can reflect. Let a continuing wave make
      // room instead of drifting diagonally every time it meets a fork.
      const offsets = along ? branchMetrics.run : branchMetrics.turn;
      for (const offset of offsets) {
        p[lateral] = a[lateral] + phase * offset * u;
        let first = Infinity,
          required = 0;
        const path = handles(a, p, p.bend || p.roadBend);
        for (const q of placed) {
          if (q === a) continue;
          const c = bounds.get(q),
            delta = sign * (q[axis] - a[axis]);
          if (delta <= 0 || delta > step + clearance(b, c) + gap) continue;
          if (!overlaps(p, b, q, c)) {
            if (delta >= step || !crosses(path, q, c, gap)) continue;
          }
          first = Math.min(first, delta);
          required = Math.max(
            required,
            step - delta + clearance(b, c) + gap + 2,
          );
        }
        if (!best || required < best.required)
          best = { first, required, offset };
        if (!required) break;
      }
      p[lateral] = a[lateral] + phase * best.offset * u;
      phases.set(p, phase * Math.sign(best.offset));
      if (best.required) {
        // A cut is a translation of one half-plane. Distances between
        // existing landmarks can only stay the same or increase.
        const cut = {
          axis,
          sign,
          at: a[axis] + sign * best.first * 0.5,
          shift: sign * best.required,
        };
        cuts.push(cut);
        for (const q of placed)
          if (sign * (q[axis] - cut.at) > 0) q[axis] += cut.shift;
      }
      // A capital with a very wide caption may reach past the origin.
      while (placed.some((q) => q !== a && overlaps(p, b, q, bounds.get(q))))
        p[axis] += sign * step;
      bounds.set(p, b);
      placed.push(p);
    }

    // Resolve parents before children, including forward references and
    // links to a different road. The reader already rejects graph cycles.
    const waiting = new Map(),
      ready = [];
    for (const p of pending) {
      const parent = byId.get(p.from) || center;
      if (bounds.has(parent)) ready.push([p, parent]);
      else {
        if (!waiting.has(parent)) waiting.set(parent, []);
        waiting.get(parent).push(p);
      }
    }
    for (let i = 0; i < ready.length; i++) {
      const [p, a] = ready[i];
      attach(p, a);
      for (const child of waiting.get(p) || []) ready.push([child, p]);
    }
    if (ready.length !== pending.length)
      throw Error("A branch must lead back to the capital.");

    let left = 0,
      top = 0,
      right = plan.width,
      bottom = plan.height;
    for (const p of placed) {
      const b = bounds.get(p);
      const pad = p.branch ? Math.max(60, 70 * u) : 12;
      // Leave the outer half-step clear for a draggable destination.
      // Only the leading edge needs this margin, including short ribbons.
      const room = branchRoom(u);
      /** @param {string} side @param {number} extent @returns {number} */
      const edge = (side, extent) =>
        p.branch === side ? Math.max(extent + pad, room) : extent + pad;
      left = Math.min(left, p.x - edge("left", b.rx));
      right = Math.max(right, p.x + edge("right", b.rx));
      top = Math.min(top, p.y - edge("up", b.top));
      bottom = Math.max(bottom, p.y + edge("down", b.bottom));
    }
    for (const p of placed) {
      p.x -= left;
      p.y -= top;
    }
    // The editor applies the same cuts to unoccupied classic slots.
    /** @param {AtlasPoint} point @returns {AtlasPoint} */
    const project = (point) => {
      const p = { ...point };
      for (const c of cuts)
        if (c.sign * (p[c.axis] - c.at) > 0) p[c.axis] += c.shift;
      p.x -= left;
      p.y -= top;
      return p;
    };
    return {
      ...plan,
      branched: true,
      width: right - left,
      height: bottom - top,
      project,
      startX: center.x - origin.x,
      startY: center.y - origin.y,
    };
  }

  // Test the interior of a candidate link only against nearby obstacles.
  // The Bézier hull cheaply excludes distant rows on very large maps.
  /**
   * @param {AtlasCurve} path
   * @param {AtlasPoint} q
   * @param {AtlasCut} box
   * @param {number} gap
   * @returns {boolean}
   */
  function crosses(path, q, box, gap) {
    const pts = [path.a, path.b, path.c, path.d];
    const l = q.x - box.rx - gap,
      r = q.x + box.rx + gap,
      t = q.y - box.top - gap,
      b = q.y + box.bottom + gap;
    if (
      pts.every((p) => p.x < l) ||
      pts.every((p) => p.x > r) ||
      pts.every((p) => p.y < t) ||
      pts.every((p) => p.y > b)
    )
      return false;
    for (let i = 1; i < 24; i++) {
      const p = sample(path, i / 24);
      if (p.x > l && p.x < r && p.y > t && p.y < b) return true;
    }
    return false;
  }

  // Use level tangents at the crests of a branch. The cubic then changes
  // slope in the open stretch between drawings, just like a rolling road.
  // Explicit left/right bends keep their original signed normal offset.
  /**
   * @param {AtlasPoint} a
   * @param {AtlasPoint} b
   * @param {string} [bend]
   * @returns {AtlasCurve}
   */
  function handles(a, b, bend) {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const v = Math.abs(dy) > Math.abs(dx);
    const sign = bend === "left" ? 1 : bend === "right" ? -1 : 0;
    const length = Math.max(1, Math.hypot(dx, dy));
    const wave = !!b.branch && !sign;
    const rise = wave ? 0 : 0.09,
      run = wave ? 0.52 : 0.49;
    let shift = sign * Math.min(0.26, 155 / length);
    // Two hand-linked stops can share a row or column. Blend in a gentle
    // arch as the transverse distance approaches zero. Otherwise even a
    // cubic with four collinear points would paint a ruler-straight line.
    if (!sign && (b.from || b.branch || b.extend)) {
      const flat = clamp(
        1 - Math.min(Math.abs(dx), Math.abs(dy)) / (0.18 * length),
        0,
        1,
      );
      shift = flat * flat * (3 - 2 * flat) * Math.min(0.16, 68 / length);
    }
    /** @param {AtlasPoint} p @param {number} k @returns {number[]} */
    const handle = (p, k) => [
      p.x + k * dx * (v ? rise : run) + dy * shift,
      p.y + k * dy * (v ? run : rise) - dx * shift,
    ];
    const [x1, y1] = handle(a, 1),
      [x2, y2] = handle(b, -1);
    return {
      a,
      b,
      c: { x: x1, y: y1 },
      d: { x: x2, y: y2 },
      path:
        "M" + [a.x, a.y] + " C" + [x1, y1] + " " + [x2, y2] + " " + [b.x, b.y],
    };
  }
  /**
   * @param {AtlasPoint} a
   * @param {AtlasPoint} b
   * @param {string} [bend]
   * @returns {string}
   */
  function curve(a, b, bend) {
    return handles(a, b, bend).path;
  }

  /** Evaluate the same cubic the SVG paints. Angle in radians increases
   * clockwise because the atlas uses screen coordinates.
   * @param {AtlasCurve} curve
   * @param {number} t
   * @returns {AtlasSample}
   */
  function sample({ a, b, c, d }, t) {
    t = clamp(t, 0, 1);
    const u = 1 - t,
      p = u * u * u,
      q = 3 * u * u * t,
      r = 3 * u * t * t,
      s = t * t * t;
    const dx =
      u * u * (c.x - a.x) + 2 * u * t * (d.x - c.x) + t * t * (b.x - d.x);
    const dy =
      u * u * (c.y - a.y) + 2 * u * t * (d.y - c.y) + t * t * (b.y - d.y);
    return {
      x: p * a.x + q * c.x + r * d.x + s * b.x,
      y: p * a.y + q * c.y + r * d.y + s * b.y,
      angle: Math.atan2(dy, dx),
    };
  }

  // Precompute once per layout, in world pixels. The convex hull of all
  // four controls bounds every point, including deliberately bent links.
  /**
   * @param {AtlasPoint} a
   * @param {AtlasPoint} b
   * @param {string} [bend]
   * @returns {AtlasSegment}
   */
  function segment(a, b, bend) {
    const path = handles(a, b, bend);
    const xs = [a.x, b.x, path.c.x, path.d.x],
      ys = [a.y, b.y, path.c.y, path.d.y];
    const n = clamp(Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4), 48, 512);
    const lengths = new Float64Array(n + 1);
    let prev = a;
    for (let i = 1; i <= n; i++) {
      const pt = sample(path, i / n);
      lengths[i] = lengths[i - 1] + Math.hypot(pt.x - prev.x, pt.y - prev.y);
      prev = pt;
    }
    return {
      ...path,
      lengths,
      length: lengths[n],
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
    };
  }

  // The inside lane is shorter around a corner. Its distance table must
  // measure positions on that lane, even though both lanes share one SVG.
  // Only traffic uses this helper. Build lazily on the first trip per side.
  /**
   * @param {AtlasSegment} path
   * @param {number} t
   * @param {number} [offset]
   * @returns {AtlasSample}
   */
  function lanePoint(path, t, offset) {
    const p = sample(path, t);
    if (offset) {
      p.x -= offset * Math.sin(p.angle);
      p.y += offset * Math.cos(p.angle);
    }
    return p;
  }
  /** @param {AtlasSegment} path @param {number} offset @returns {AtlasSegment} */
  function parallelLane(path, offset) {
    if (!offset) return path;
    const n = Math.max(128, 2 * (path.lengths.length - 1));
    const lengths = new Float64Array(n + 1);
    let prev = lanePoint(path, 0, offset);
    for (let i = 1; i <= n; i++) {
      const next = lanePoint(path, i / n, offset);
      lengths[i] =
        lengths[i - 1] + Math.hypot(next.x - prev.x, next.y - prev.y);
      prev = next;
    }
    const pad = Math.abs(offset);
    return {
      ...path,
      offset,
      lengths,
      length: lengths[n],
      left: path.left - pad,
      top: path.top - pad,
      right: path.right + pad,
      bottom: path.bottom + pad,
    };
  }

  /** Invert cumulative arc length by binary search, interpolate t within
   * the last interval, then evaluate the actual curve, not a polyline.
   * @param {AtlasSegment} path
   * @param {number} distance
   * @returns {AtlasSample}
   */
  function atDistance(path, distance) {
    const lut = path.lengths;
    let lo = 0,
      hi = lut.length - 1;
    distance = clamp(distance, 0, path.length);
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lut[mid] <= distance) lo = mid;
      else hi = mid;
    }
    const span = lut[hi] - lut[lo] || 1;
    const f = (distance - lut[lo]) / span;
    // A cubic's speed changes even within a lookup interval. Estimate the
    // local acceleration from its neighbors, then invert that small quadratic
    // correction. This avoids a periodic hitch on slow, high-zoom walks.
    const before = lo ? lut[lo] - lut[lo - 1] : span;
    const after = hi + 1 < lut.length ? lut[hi + 1] - lut[hi] : span;
    const k = clamp(
      (after - before) / ((lo && hi + 1 < lut.length ? 4 : 2) * span),
      -0.45,
      0.45,
    );
    const fraction =
      (2 * f) / (1 - k + Math.sqrt((1 - k) * (1 - k) + 4 * k * f));
    return lanePoint(path, (lo + fraction) / (lut.length - 1), path.offset);
  }

  /** Keep the pixel under the pointer fixed during a zoom, even after a pan.
   * @param {AtlasCamera} camera
   * @param {number} next
   * @param {number} x
   * @param {number} y
   * @returns {AtlasCamera}
   */
  function zoomAt(camera, next, x, y) {
    const k = next / camera.scale;
    return {
      scale: next,
      x: x - (x - camera.x) * k,
      y: y - (y - camera.y) * k,
    };
  }

  /**
   * A single landscape, sized from the view, follows the camera gently.
   * Position is normalized within the available pan range on each axis.
   * At either edge the texture still covers every pixel, even below Fit.
   * @param {AtlasCamera} camera
   * @param {number} fit
   * @param {number} worldWidth
   * @param {number} worldHeight
   * @param {number} viewWidth
   * @param {number} viewHeight
   * @returns {AtlasCamera}
   */
  function terrain(
    camera,
    fit,
    worldWidth,
    worldHeight,
    viewWidth,
    viewHeight,
  ) {
    const scale = clamp(1 + 0.32 * (camera.scale / fit - 1), 1, 2.5);
    /**
     * @param {number} pos
     * @param {number} world
     * @param {number} view
     * @returns {number}
     */
    const offset = (pos, world, view) => {
      const travel = world * camera.scale - view;
      const fraction = travel > 0 ? clamp(-pos / travel, 0, 1) : 0.5;
      // Fade in parallax near the first scrollable pixel to avoid a snap.
      const mix = 0.5 + (fraction - 0.5) * clamp(travel / view, 0, 1);
      return -view * (scale - 1) * mix;
    };
    return {
      scale,
      x: offset(camera.x, worldWidth, viewWidth),
      y: offset(camera.y, worldHeight, viewHeight),
    };
  }

  const engine = Object.freeze({
    sides,
    opposite,
    sideBetween,
    branchRoom,
    spacings,
    pigment,
    arrange,
    spread,
    trail,
    windingRoute,
    curve,
    segment,
    sample,
    atDistance,
    parallelLane,
    zoomAt,
    clamp,
    terrain,
  });
  if (typeof module === "object" && module.exports) module.exports = engine;
  else root.RomanAtlasLayout = engine;
})(globalThis);
