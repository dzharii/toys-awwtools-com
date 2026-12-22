/**
 * Sparse traffic. No timer and no independent camera. The component passes
 * one clock and the visible world rectangle to update(). All motion, even
 * the stride, is measured in world pixels so zooming cannot change speed.
 */
/** @typedef {{direction:string,keys:string[]}} AtlasTrafficRule */
/** @typedef {{path:AtlasSegment, start:number, length:number, direction?:string}} AtlasLane */
/** @typedef {AtlasLane & AtlasTrafficRule & {unit:number, lanes:Map<number,AtlasLane>, next:number, sign:number, person:AtlasTrip|null}} AtlasEdge */
/** @typedef {{key:string, sign:number, size:number, unit:number, lane:AtlasLane, walked:number, phase:number, lean?:number, facing?:number}} AtlasTrip */
/** @typedef {AtlasSample & {tx:number, ty:number, facing:number, opacity:number}} AtlasPose */
/** @typedef {{steps:number, lift:number, rise:number, tilt:number, shadow:number, squash:number}} AtlasStride */
/** @typedef {AtlasPoint & {hipX:number, hipY:number, groundX:number, groundY:number, reach:number, lift:number, location:AtlasSample}} AtlasFoot */
/** @typedef {{shift:number, feet:AtlasFoot[], bearing:number}} AtlasStance */
/** @typedef {AtlasPoint & {hooves:number[][], paired?:boolean}} AtlasFigure */
/** @typedef {{path:AtlasSegment, rule:AtlasTrafficRule}} AtlasTrafficPath */
/** @typedef {{winding:boolean, density:string, unit:number, url:(key:string)=>string, seed:(id:string,key:string)=>AtlasSeed}} AtlasTrafficOptions */
(function (root) {
  "use strict";
  const geo =
    typeof module === "object" && module.exports
      ? require("./layout.js")
      : root.RomanAtlasLayout;
  const speeds = Object.freeze({
    soldier: 1,
    courier: 1.8,
    peasant: 0.7,
    worker: 0.75,
    merchant: 0.55,
    scholar: 0.8,
    magistrate: 0.8,
    runner: 1.35,
  });
  const themes = {
    "camp-military": "soldier courier",
    "bell-signal": "soldier courier",
    dispatch: "courier runner",
    stable: "courier soldier",
    "civic-debate": "magistrate scholar",
    "library-study": "scholar magistrate",
    "stone-hall": "magistrate scholar",
    classroom: "scholar runner",
    fields: "peasant merchant",
    garden: "peasant scholar",
    "water-flow": "peasant worker",
    "mint-trade": "merchant worker",
    "workshop-craft": "worker merchant",
    harbor: "merchant worker",
    market: "merchant worker",
    forge: "worker soldier",
    construction: "worker merchant",
    quarry: "worker merchant",
    caravan: "merchant peasant",
    crossing: "courier runner",
    theater: "magistrate runner",
  };
  /** @param {number} x @returns {number} */
  const clamp = (x) => Math.max(0, Math.min(1, x));
  /**
   * @param {string} custom
   * @param {string} [destination]
   * @param {string} [source]
   * @returns {string[]}
   */
  function choices(custom, destination, source) {
    const keys = (custom || "")
      .split(/\s+/)
      .filter((k) => Object.hasOwn(speeds, k));
    if (keys.length) return [...new Set(keys)];
    return (
      themes[destination] ||
      themes[source] ||
      "runner peasant worker"
    ).split(" ");
  }
  /** @param {boolean} winding @param {string} density @returns {number} */
  function cap(winding, density) {
    if (density === "off") return 0;
    return density === "medium" ? (winding ? 16 : 10) : winding ? 12 : 7;
  }
  // Stop under the edge of a place, or the nearer side of a wide ribbon.
  // Short routes retain a visible middle even with two large endpoints.
  /**
   * @param {AtlasSegment} path
   * @param {boolean} end
   * @param {number} unit
   * @returns {number}
   */
  function clearance(path, end, unit) {
    const pt = end ? path.b : path.a;
    // A drawing has a caption below it. A road that passes through the
    // caption should start after the label, leaving space for the rider's
    // head. Sample the actual bend once rather than testing DOM rectangles
    // on every frame. A ribbon is wide but shallow, with no caption.
    const half = (pt.size || 0) / 2;
    const width = pt.size ? (pt.cap || pt.size) / 2 : Math.max(85, 112 * unit);
    const height = pt.size
      ? half + (pt.captionHeight || 26 * unit)
      : Math.max(21, 24 * unit);
    for (let d = half * 0.94; d < path.length; d += 3) {
      const p = geo.atDistance(path, end ? path.length - d : d);
      const dx = Math.abs(p.x - pt.x),
        dy = p.y - pt.y;
      const underLabel =
        dy > half * 0.66 && dy < height + 25 * unit && dx < width + 6 * unit;
      if (pt.size) {
        if (!underLabel) return d;
      } else if (dx > width || dy < -height || dy > height + 19 * unit)
        return d;
    }
    return path.length;
  }
  /** Visible range on one path, measured from its authored start.
   * @param {AtlasSegment} path
   * @param {number} unit
   * @returns {AtlasLane}
   */
  function span(path, unit) {
    const start = clearance(path, false, unit),
      finish = clearance(path, true, unit);
    const factor = Math.min(1, (path.length * 0.86) / (start + finish || 1));
    return {
      path,
      start: start * factor,
      length: path.length - (start + finish) * factor,
    };
  }
  /**
   * @param {AtlasSegment} path
   * @param {AtlasTrafficRule} rule
   * @param {number} unit
   * @returns {AtlasEdge}
   */
  function road(path, rule, unit) {
    return {
      ...span(path, unit),
      direction: rule.direction,
      keys: rule.keys,
      unit,
      lanes: new Map(),
      next: 0,
      sign: rule.direction === "reverse" ? -1 : 1,
      person: null,
    };
  }
  /** @param {number} value @returns {number} */
  const smooth = (value) => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  /** @param {number} v @param {number} max @returns {number} */
  const bounded = (v, max) => Math.max(-max, Math.min(max, v));
  /** @param {AtlasLane} edge @param {number} sign @returns {number} */
  const laneOffset = (edge, sign) =>
    edge.direction === "both" ? sign * (edge.path.laneWidth ?? 3.5) : 0;

  // Keep the centerline available to the layout, but integrate each trip
  // on its own lane. The two offsets may have different usable lengths.
  /** @param {AtlasEdge} edge @param {number} sign @returns {AtlasLane} */
  function track(edge, sign) {
    if (edge.direction !== "both") return edge;
    if (!edge.lanes.has(sign)) {
      const path = geo.parallelLane(edge.path, laneOffset(edge, sign));
      edge.lanes.set(sign, span(path, edge.unit));
    }
    return edge.lanes.get(sign);
  }
  /**
   * @param {AtlasLane} lane
   * @param {number} sign
   * @param {number} walked
   * @returns {AtlasSample}
   */
  function point(lane, sign, walked) {
    return geo.atDistance(
      lane.path,
      lane.start + (sign > 0 ? walked : lane.length - walked),
    );
  }
  /**
   * @param {number} tx
   * @param {number|undefined} previous
   * @param {number} fallback
   * @returns {number}
   */
  function heading(tx, previous, fallback) {
    // Schmitt trigger: a slight wobble either side of vertical cannot flip
    // the figure. On a truly vertical first frame, use the travel sign.
    if (tx > 0.13) return 1;
    if (tx < -0.13) return -1;
    return previous || (Math.abs(tx) > 0.006 ? Math.sign(tx) : fallback);
  }
  /**
   * @param {AtlasLane} edge
   * @param {number} sign
   * @param {number} walked
   * @param {number} [previous]
   * @returns {AtlasPose}
   */
  function pose(edge, sign, walked, previous) {
    const p = point(edge, sign, walked);
    const dx = Math.cos(p.angle),
      dy = Math.sin(p.angle);
    // A caller may also inspect the two lanes at a common *centerline*
    // station. A measured lane from track() already includes its offset.
    const offset = laneOffset(edge, sign);
    const fade = Math.min(22, edge.length * 0.26);
    return {
      x: p.x - offset * dy,
      y: p.y + offset * dx,
      angle: p.angle,
      tx: dx * sign,
      ty: dy * sign,
      facing: heading(dx * sign, previous, sign),
      opacity: smooth(Math.min(walked, edge.length - walked) / (fade || 1)),
    };
  }

  // Measurements on the original right-facing 192 px paintings. Keep one
  // immutable source per traveler. A leg is [left, right, cut, jointX,
  // heelX, soleY]. The extra few pixels above each cut tuck under
  // the hem. No leg art, alternate frames or downloaded textures required.
  const figures = {
    soldier: {
      x: 98,
      y: 190,
      legs: [
        [35, 91, 166, 60, 66, 191],
        [110, 174, 165, 133, 139, 189],
      ],
    },
    peasant: {
      x: 95,
      y: 190,
      legs: [
        [22, 95, 133, 75, 52, 191],
        [96, 173, 133, 119, 135, 190],
      ],
    },
    worker: {
      x: 94,
      y: 190,
      legs: [
        [22, 94, 132, 74, 53, 191],
        [95, 172, 132, 116, 133, 190],
      ],
    },
    scholar: {
      x: 93,
      y: 190,
      legs: [
        [28, 69, 162, 54, 57, 191],
        [104, 163, 162, 118, 126, 190],
      ],
    },
    magistrate: {
      x: 92,
      y: 191,
      legs: [
        [30, 68, 175, 48, 57, 192],
        [113, 164, 175, 128, 129, 191],
      ],
    },
    runner: {
      x: 99,
      y: 191,
      legs: [
        [0, 90, 123, 68, 12, 166],
        [104, 192, 123, 132, 154, 191],
      ],
    },
    // Hoof groups act as the springs below the saddle or panniers.
    // Their third coordinate is the row just below the animal's belly.
    courier: {
      x: 96,
      y: 175,
      hooves: [
        [0, 50, 135],
        [51, 104, 136],
        [105, 157, 139],
        [158, 192, 134],
      ],
    },
    merchant: {
      x: 93,
      y: 175,
      paired: true,
      hooves: [
        [0, 46, 124],
        [47, 102, 124],
      ],
      leader: {
        x: 119,
        y: 175,
        paired: true,
        hooves: [
          [102, 158, 155],
          [159, 192, 155],
        ],
      },
    },
  };

  // One step in nominal world pixels, lift in source pixels, angles in
  // radians. A full left/right cycle takes two steps. Merchant depicts a
  // loaded mule in this set, so the pack hardly pitches as it walks.
  const gaits = {
    //            step   rise  sway   push   lean    slope  bend  strike  shadow
    soldier: [11.8, 6.8, 0.022, 0.026, 0.014, 0.15, 0.15, 2.2, 66],
    courier: [16.8, 10.2, 0.019, 0.04, 0.016, 0.23, 0.2, 3.8, 96],
    peasant: [11.5, 5.8, 0.035, 0.019, 0.024, 0.16, 0.16, 2.4, 61],
    worker: [10.7, 5.2, 0.029, 0.02, 0.032, 0.17, 0.14, 3.6, 64],
    merchant: [12.2, 2.1, 0.006, 0.008, 0.004, 0.26, 0.12, 1.2, 99],
    scholar: [11.9, 4.3, 0.019, 0.014, 0.005, 0.09, 0.11, 1.5, 58],
    magistrate: [12.4, 3.9, 0.015, 0.011, 0.0, 0.08, 0.09, 1.8, 57],
    runner: [12.6, 9.2, 0.03, 0.036, 0.055, 0.18, 0.21, 3.0, 68],
  };
  for (const [key, values] of Object.entries(gaits)) {
    const [step, rise, sway, push, lean, slope, bend, strike, shadow] = values;
    gaits[key] = Object.freeze({
      step,
      rise,
      sway,
      push,
      lean,
      slope,
      bend,
      strike,
      shadow,
    });
  }
  Object.freeze(gaits);

  // Only posture has inertia. Filtering the contact point itself would cut
  // across a corner and introduce speed-dependent drift. The product of the
  // tangent components is continuous through vertical and the atan2 seam.
  /**
   * @param {AtlasTrip} m
   * @param {AtlasPose} p
   * @param {number} dt
   * @returns {AtlasStride}
   */
  function posture(m, p, dt) {
    const g = gaits[m.key],
      unit = m.unit;
    const ahead = point(m.lane, m.sign, m.walked + 13 * unit);
    const diff = ahead.angle - p.angle;
    const turn = Math.atan2(Math.sin(diff), Math.cos(diff));
    const slope = 2 * p.tx * p.ty;
    const goal = bounded(
      g.slope * slope + bounded(turn, 0.48) * g.bend + p.facing * g.lean,
      0.29,
    );
    const follow = 1 - Math.exp(-Math.max(0, dt) / 0.135);
    m.lean = m.lean == null ? goal : m.lean + (goal - m.lean) * follow;
    m.facing = p.facing;
    const steps = m.walked / (g.step * unit) + m.phase;
    const cycle = steps * Math.PI;
    const lift = Math.abs(Math.sin(cycle));
    const strike = Math.pow(1 - lift, 3);
    const sway = g.sway * Math.sin(cycle);
    const push = -g.push * Math.sin(2 * cycle);
    // At a strike the knees take the load. At mid-step the upper body
    // rises, while the weight-bearing sole stays on the pavement.
    return {
      steps,
      lift,
      rise: g.rise * lift - g.strike * strike,
      tilt: bounded(m.lean + p.facing * (sway + push), 0.32),
      shadow: g.shadow * (1 - 0.15 * lift),
      squash: 1 - 0.014 * strike,
    };
  }

  // A profile drawing has a leading and a trailing silhouette. Transfer
  // weight as they pass instead of dragging either leg through the other.
  // Near vertical, an upright artwork cannot spread two feet across a
  // hairline road. Bring the weight over one visible support instead.
  /**
   * @param {AtlasTrip} m
   * @param {AtlasPose} p
   * @param {AtlasStride} state
   * @returns {AtlasStance}
   */
  function stance(m, p, state) {
    const { x, y, legs } = figures[m.key];
    const scale = m.size / 192;
    const slope = Math.abs(p.ty);
    const steep = smooth((slope - 0.16) / 0.5);
    const running = m.key === "runner";
    // Use the rightmost shoe on steep ground so mirroring does not
    // teleport the torso across the lane. The runner has one extended boot.
    const bearing = running || p.facing > 0 ? 1 : 0;
    const tilt = p.facing * state.tilt;
    const u = state.steps % 1;
    const half = Math.min(u, 1 - u);
    const sweep = half < 0.4 ? half : 0.45 - 5 * (0.5 - half) ** 2;
    const step = (gaits[m.key].step * m.unit) / scale;
    // Near vertical the stance translates along the lane, not sideways
    // across it. Cancel advance at impact, then roll to the next step.
    const roll = (-Math.sin(2 * Math.PI * u) * step) / (2 * Math.PI);

    const feet = legs.map(([, , cut, joint, heel, sole], index) => {
      const height = sole - cut;
      const side = index === 1 ? 1 : -1;
      const hx = joint - x,
        hy = (cut - y) * state.squash;
      const hipX = hx * Math.cos(tilt) - hy * Math.sin(tilt);
      const hipY = hx * Math.sin(tilt) + hy * Math.cos(tilt) - state.rise;
      // On a level road the planted foot moves back by exactly the
      // distance covered during stance, easing into the next swing.
      const stop = height * 0.54,
        travel = step * sweep;
      const tuck =
        travel < stop / 2
          ? travel
          : stop * (1 - 0.5 * Math.exp(1 - (2 * travel) / stop));
      const hold = index === bearing ? steep : 0;
      const reach =
        heel - x - side * (tuck * (1 - hold) + 0.38 * height * hold);
      const delta = reach * (1 - steep) + bounded(roll, height * 0.22) * steep;
      const location = point(m.lane, m.sign, m.walked + delta * scale);
      const groundX = ((location.x - p.x) * p.facing) / scale;
      const groundY = (location.y - p.y) / scale;
      const swing = Math.max(0, -side * Math.sin(u * Math.PI * 2)) ** 2;
      const load =
        index !== bearing ? 1 : running ? 0 : 1 - smooth(slope / 0.16);
      const lift =
        swing * load * Math.min(height * 0.19, gaits[m.key].rise * 1.7);
      return { hipX, hipY, reach, groundX, groundY, lift, location };
    });
    const pivot = feet[bearing];
    const shift = pivot.groundX - pivot.reach;
    for (let i = 0; i < feet.length; i++) {
      const foot = feet[i];
      const spread = i === bearing ? 0 : steep;
      foot.hipX += shift;
      foot.x = foot.groundX * (1 - spread) + (shift + foot.reach) * spread;
      foot.y = foot.groundY - foot.lift;
    }
    return { shift, feet, bearing };
  }

  // Render at source resolution into one pooled transparent surface per
  // active trip. Screen zoom remains a single transform of the atlas paper.
  // The canvas origin below is always the point returned to the audio mixer.
  const W = 288,
    H = 304,
    CX = W / 2,
    CY = 235;
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {AtlasPose} p
   * @param {AtlasStride} state
   * @returns {void}
   */
  function shade(ctx, p, state) {
    ctx.save();
    ctx.rotate(p.angle);
    ctx.scale(state.shadow, 11 - 1.8 * state.lift);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, "rgba(49,29,14,.47)");
    gradient.addColorStop(0.6, "rgba(66,41,22,.24)");
    gradient.addColorStop(1, "rgba(74,50,26,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // Animate from the actual tunic or ankle seam. All translations are
  // relative to the road contact at (0,0), in original artwork pixels.
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {HTMLImageElement} art
   * @param {AtlasTrip} m
   * @param {AtlasPose} p
   * @param {AtlasStride} state
   * @param {number[]} leg
   * @param {number} i
   * @param {AtlasFoot} foot
   * @returns {void}
   */
  function drawLeg(ctx, art, m, p, state, leg, i, foot) {
    const [left, right, cut, joint, heel, sole] = leg;
    const { hipX, hipY } = foot;
    const tilt = p.facing * state.tilt;
    const width = right - left,
      height = sole - cut;
    ctx.save();
    ctx.translate(hipX, hipY);
    if (m.key === "runner" && !i) {
      // The trailing foot on this particular illustration is already
      // airborne. Fold it toward the hip as the leading foot pushes off.
      ctx.rotate(tilt + 0.2 - state.lift * 0.46);
    } else {
      const length = (foot.y - hipY) / height;
      const offset = foot.x - hipX - (heel - joint);
      // Horizontal displacement only bends the shin. The shoe retains
      // the natural orientation of the printed illustration.
      const shoe = Math.min(16, height * 0.35);
      const shin = height - shoe;
      const shear = offset / shin;
      const top = cut + shin;
      ctx.save();
      ctx.transform(1, 0, shear, length, 0, 0);
      ctx.drawImage(
        art,
        left,
        cut - 2,
        width,
        shin + 3,
        left - joint,
        -2,
        width,
        shin + 3,
      );
      ctx.restore();
      ctx.translate(offset, shin * length);
      ctx.scale(1, length);
      ctx.drawImage(
        art,
        left,
        top,
        width,
        192 - top,
        left - joint,
        0,
        width,
        192 - top,
      );
      ctx.restore();
      return;
    }
    ctx.drawImage(
      art,
      left,
      cut - 3,
      width,
      195 - cut,
      left - joint,
      -3,
      width,
      195 - cut,
    );
    ctx.restore();
  }

  // The mule and its handler share a painting, but the two soles are
  // separated by 26 source pixels. Split along the transparent gap through
  // the reins. Each half can now pivot on its own sample of a tight bend.
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {boolean} leader
   * @returns {void}
   */
  function maskPair(ctx, leader) {
    ctx.beginPath();
    /** @param {number} x @param {number} y @param {number} h @returns {void} */
    const band = (x, y, h) =>
      ctx.rect(leader ? x : 0, y, leader ? 192 - x : x, h);
    band(119, 0, 90);
    band(112, 90, 19);
    band(102, 109, 83);
    ctx.clip();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {HTMLImageElement} art
   * @param {AtlasFigure} figure
   * @param {AtlasStride} state
   * @param {number} tilt
   * @param {boolean} [leader]
   * @returns {void}
   */
  function drawLoad(ctx, art, figure, state, tilt, leader = false) {
    const { x, y, hooves, paired } = figure;
    ctx.save();
    ctx.rotate(tilt);
    // Keep a weight-bearing hoof or sandal on the baseline. The others
    // gather as the rider or pack rises, then extend before landing.
    for (let i = 0; i < hooves.length; i++) {
      const [left, right, top] = hooves[i];
      const planted = leader ? i === 0 : i === 1;
      const beat = Math.sin(state.steps * Math.PI * 2 + i * 1.6);
      const high = planted ? 0 : state.lift * (0.58 + 0.34 * beat);
      const dx = paired
        ? planted
          ? 0
          : 5.5 * beat
        : (x - (left + right) / 2) * high * 0.33;
      const dy = high * (paired ? 4 : 13);
      const length = y - top;
      ctx.save();
      ctx.translate(left - x, -length - state.rise);
      ctx.transform(1, 0, dx / length, 1 + (state.rise - dy) / length, 0, 0);
      ctx.drawImage(
        art,
        left,
        top - 4,
        right - left,
        196 - top,
        0,
        -4,
        right - left,
        196 - top,
      );
      ctx.restore();
    }
    ctx.translate(0, -state.rise);
    ctx.scale(1, state.squash);
    ctx.translate(-x, -y);
    if (paired) maskPair(ctx, leader);
    drawBody(ctx, art, hooves);
    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {HTMLImageElement} art
   * @param {number[][]} limbs
   * @returns {void}
   */
  function drawBody(ctx, art, limbs) {
    ctx.beginPath();
    ctx.rect(0, 0, 192, 192);
    for (const [left, right, top] of limbs)
      ctx.rect(left, top, right - left, 192 - top);
    ctx.clip("evenodd");
    ctx.drawImage(art, 0, 0);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {HTMLImageElement} art
   * @param {AtlasTrip} m
   * @param {AtlasPose} p
   * @param {AtlasStride} state
   * @returns {void}
   */
  function paint(ctx, art, m, p, state) {
    const figure = figures[m.key];
    const { x, y, legs, leader } = figure;
    const tilt = p.facing * state.tilt;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(CX, CY);
    shade(ctx, p, state);
    ctx.scale(p.facing, 1);
    if (legs) {
      const ground = stance(m, p, state);
      for (let i = 0; i < legs.length; i++) {
        drawLeg(ctx, art, m, p, state, legs[i], i, ground.feet[i]);
      }
      ctx.translate(ground.shift, -state.rise);
      ctx.rotate(tilt);
      ctx.scale(1, state.squash);
      ctx.translate(-x, -y);
      drawBody(ctx, art, legs);
    } else {
      drawLoad(ctx, art, figure, state, tilt);
      if (leader) {
        const scale = m.size / 192;
        const ahead = point(m.lane, m.sign, m.walked + (leader.x - x) * scale);
        ctx.translate(
          ((ahead.x - p.x) * p.facing) / scale,
          (ahead.y - p.y) / scale,
        );
        drawLoad(ctx, art, leader, state, tilt, true);
      }
    }
    ctx.restore();
  }

  // Cull only after the head, pack or cloak has also left the screen.
  // 80 world pixels cover the largest painting at the layout's maximum unit.
  /** @param {AtlasBounds} p @param {AtlasBounds} v @returns {boolean} */
  const intersects = (p, v) =>
    p.right + 80 >= v.left &&
    p.left - 80 <= v.right &&
    p.bottom + 80 >= v.top &&
    p.top - 80 <= v.bottom;

  class Traffic {
    /**
     * @param {HTMLElement} layer
     * @param {AtlasTrafficPath[]} edges
     * @param {AtlasTrafficOptions} options
     * @constructor
     */
    constructor(layer, edges, options) {
      this.layer = layer;
      this.options = options;
      this.limit = cap(options.winding, options.density);
      this.time = 0;
      this.active = new Set();
      this.free = [];
      this.art = new Map();
      this.serial = 0;
      this.edges = edges
        .filter((e) => e.rule.direction !== "none" && e.path.length > 2)
        .map((e) => road(e.path, e.rule, options.unit));
      this.first = true;
    }
    // A node stays assigned to a single traveler for the entire trip.
    // Reuse detached surfaces. Each painting is loaded once per layout.
    /** @param {AtlasEdge} edge @param {boolean} initial @returns {void} */
    depart(edge, initial) {
      const key = edge.keys[Math.floor(Math.random() * edge.keys.length)];
      let sign = edge.sign;
      if (edge.direction === "both") {
        sign = edge.last ? -edge.last : Math.random() < 0.5 ? 1 : -1;
        edge.last = sign;
      }
      const lane = track(edge, sign);
      const unit = this.options.unit;
      const size = (["merchant", "courier"].includes(key) ? 43 : 32) * unit;
      const surface = this.free.pop() || document.createElement("canvas");
      if (surface.width !== W) {
        surface.width = W;
        surface.height = H;
      }
      surface.dataset.traveler = key;
      surface.dataset.direction = sign > 0 ? "forward" : "reverse";
      surface.style.opacity = "0";
      surface.hidden = true;
      if (!this.art.has(key)) {
        const source = document.createElement("img");
        source.src = this.options.url(key);
        this.art.set(key, source);
      }
      this.layer.append(surface);
      const id = ++this.serial;
      const traveler = {
        key,
        sign,
        size,
        unit,
        lane,
        surface,
        id,
        speed: 21 * speeds[key],
        art: this.art.get(key),
        ctx: surface.getContext?.("2d"),
        phase: 2 * Math.random(),
        seed: this.options.seed("trip-" + id + "-" + key, key),
        walked: initial ? (0.22 + Math.random() * 0.55) * lane.length : 0,
      };
      edge.person = traveler;
      this.active.add(edge);
    }
    /** @param {AtlasEdge} edge @returns {void} */
    retire(edge) {
      const surface = edge.person.surface;
      surface.remove();
      this.free.push(surface);
      edge.person = null;
      this.active.delete(edge);
      edge.next =
        this.time +
        (this.options.density === "medium"
          ? 3 + Math.random() * 5
          : 4 + Math.random() * 8);
    }
    /** @returns {void} */
    clear() {
      for (const edge of this.active) this.retire(edge);
      this.first = true;
      this.visible = null;
    }
    /**
     * @param {number} dt
     * @param {AtlasViewport} view
     * @returns {AtlasEmitter[]}
     */
    update(dt, view) {
      this.time += dt;
      // The camera supplies a stable object until pan, zoom or resize.
      if (view !== this.visible) {
        this.visible = view;
        this.near = this.edges.filter((e) => intersects(e.path, view));
        for (const e of this.active)
          if (!intersects(e.path, view)) this.retire(e);
      }
      if (this.first) {
        // Spread departures instead of starting every road at the same time.
        const start = Math.min(
          this.limit,
          Math.max(1, Math.ceil(this.near.length * 0.23)),
        );
        this.near.forEach((e) => {
          e.next = this.time + Math.random() * 8;
        });
        const pool = this.near.slice();
        while (pool.length && this.active.size < start) {
          this.depart(
            pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
            true,
          );
        }
        this.first = false;
      }
      if (this.active.size < this.limit && this.time >= (this.next || 0)) {
        const pool = this.near.filter((e) => !e.person && e.next <= this.time);
        if (pool.length)
          this.depart(pool[Math.floor(Math.random() * pool.length)], false);
        this.next =
          this.time +
          (this.options.density === "medium" ? 0.4 : 0.8) +
          Math.random() * 0.65;
      }
      const moving = [];
      const zoom = clamp((view.scale - 1.05) / 0.36);
      for (const e of this.active) {
        const m = e.person;
        // A cold WebP decode must not reveal the pooled canvas's last user
        // halfway through the fade, or consume the first few steps unseen.
        if (!m.art.complete) continue;
        if (!m.art.naturalWidth || !m.ctx) {
          this.retire(e);
          continue;
        }
        if (m.born == null) m.born = this.time;
        m.walked += dt * m.speed;
        if (m.walked >= m.lane.length) {
          this.retire(e);
          continue;
        }
        const p = pose(m.lane, m.sign, m.walked, m.facing);
        const surface = m.surface,
          pad = m.size * 1.15;
        if (
          p.x < view.left - pad ||
          p.x > view.right + pad ||
          p.y < view.top - pad ||
          p.y > view.bottom + pad
        ) {
          if (!surface.hidden) surface.hidden = true;
          m.lean = null;
          continue;
        }
        const state = posture(m, p, dt);
        paint(m.ctx, m.art, m, p, state);
        const opacity = p.opacity * zoom * smooth((this.time - m.born) / 0.35);
        const scale = m.size / 192;
        if (surface.hidden) surface.hidden = false;
        surface.style.transform =
          "translate3d(" +
          (p.x - CX * scale) +
          "px," +
          (p.y - CY * scale) +
          "px,0) scale(" +
          scale +
          ")";
        surface.style.opacity = String(opacity);
        if (opacity > 0.001)
          moving.push({
            x: p.x,
            y: p.y,
            weight: opacity,
            id: "trip:" + m.id,
            profile: m.key,
            seed: m.seed,
          });
      }
      return moving;
    }
  }
  const api = Object.freeze({
    speeds,
    choices,
    cap,
    road,
    pose,
    track,
    heading,
    gaits,
    posture,
    stance,
    paint,
    Traffic,
  });
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.RomanTravelers = api;
})(globalThis);
