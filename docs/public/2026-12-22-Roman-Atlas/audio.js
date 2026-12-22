/**
 * Roman Atlas | Screen-space mixer
 *
 * The mixer never creates an instrument or fetches an asset. Supply a
 * provider factory on atlas.soundProvider before interaction to swap out
 * synthesis. One provider, context and room per map. The four slots include
 * fading voices, so rapid changes cannot build up a backlog of emitters.
 */
/** @typedef {AtlasCamera & AtlasBounds & {width:number, height:number, mobile:boolean}} AtlasViewport */
/** @typedef {AtlasPoint & {id:HTMLElement|number|string, profile:string, seed:AtlasSeed, weight?:number}} AtlasEmitter */
/** @typedef {{id:HTMLElement|number|string, profile:string, seed:AtlasSeed, gain:number, focus:boolean, pan:number, proximity:number, distance?:number}} AtlasTarget */
/** @typedef {{zoomAudioStart:number, zoomAudioFull:number, zoomTravelerStart:number, zoomTravelerFull:number, hoverMs:number}} AtlasSoundConfig */
/** @typedef {{provider:()=>AtlasProvider, notify?:()=>void, context?:typeof AudioContext, options?:Partial<AtlasSoundConfig>}} AtlasMixerOptions */
/** @typedef {{voice?:AtlasVoice, target?:AtlasTarget, env:{value:(now:number)=>number, silent:(now:number)=>boolean}, filter:BiquadFilterNode, pan:StereoPannerNode, send:GainNode}} AtlasVoiceSlot */
(function (root) {
  "use strict";
  // Zoom is a scale factor (1 = 100%). Each start/full pair defines
  // the smooth fade range. Keep travelers quiet until closer inspection.
  // hoverMs applies only to pointer intent, never keyboard focus.
  const defaults = Object.freeze({
    zoomAudioStart: 1.35,
    zoomAudioFull: 2.2,
    zoomTravelerStart: 1.65,
    zoomTravelerFull: 2.5,
    hoverMs: 180,
  });
  /**
   * @param {number} v
   * @param {number} [lo]
   * @param {number} [hi]
   * @returns {number}
   */
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  /** @param {number} t @returns {number} */
  const smooth = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
  /**
   * @param {number} s
   * @param {number} start
   * @param {number} full
   * @returns {number}
   */
  const zoom = (s, start, full) => smooth((s - start) / (full - start));
  const storageKey = "roman-atlas.muted.v1";

  // Project only candidates inside the visible rectangle. The viewport
  // center is the listener. A focused building bypasses the distance gate.
  /**
   * @param {AtlasEmitter[]} points
   * @param {AtlasViewport} view
   * @param {HTMLElement|null} [focused]
   * @param {boolean} [moving]
   * @param {AtlasSoundConfig} [options]
   * @returns {AtlasTarget[]}
   */
  function targets(points, view, focused, moving = false, options = defaults) {
    const { width, height, scale, x, y } = view;
    const z = view.mobile
      ? 0
      : moving
        ? zoom(scale, options.zoomTravelerStart, options.zoomTravelerFull)
        : zoom(scale, options.zoomAudioStart, options.zoomAudioFull);
    if (!z && (!focused || moving)) return [];
    const radius = 0.45 * Math.min(width, height);
    if (radius <= 0) return [];
    const selected = [];
    for (const p of points) {
      if (!p.profile || p.profile === "none") continue;
      const focus = !moving && focused === p.id;
      if (!z && !focus) continue;
      const sx = p.x * scale + x,
        sy = p.y * scale + y;
      const margin = focus ? (p.size || 0) * scale * 0.5 : 0;
      if (
        sx < -margin ||
        sy < -margin ||
        sx > width + margin ||
        sy > height + margin
      )
        continue;
      const dx = sx - width * 0.5,
        dy = sy - height * 0.5;
      if (!focus && (Math.abs(dx) >= radius || Math.abs(dy) >= radius))
        continue;
      const distance = Math.hypot(dx, dy);
      const proximity = 1 - smooth(distance / radius);
      const gain =
        Math.max(focus ? 0.75 : 0, z * proximity) *
        (moving ? 0.73 * (p.weight ?? 1) : 1);
      if (gain <= 0) continue;
      selected.push({
        id: p.id,
        profile: p.profile,
        seed: p.seed,
        gain,
        focus,
        distance,
        pan: clamp(dx / (width * 0.5), -0.65, 0.65),
        proximity: focus ? 1 : proximity,
      });
    }
    selected.sort(
      (a, b) => Number(b.focus) - Number(a.focus) || a.distance - b.distance,
    );
    return selected.slice(0, 2);
  }

  // Square-law interpolation preserves power when one slot fades in and
  // the other fades out. Schedule straight subsegments on the audio clock
  // so the end is exactly zero. Unlike a setValueCurveAtTime event, a ramp
  // can be interrupted at any time by another hover or a reader closing.
  /**
   * @param {number} from
   * @param {number} to
   * @param {number} t
   * @returns {number}
   */
  function blend(from, to, t) {
    if (t <= 0) return from;
    if (t >= 1) return to;
    const phase = (t * Math.PI) / 2;
    return Math.hypot(from * Math.cos(phase), to * Math.sin(phase));
  }
  class Envelope {
    /**
     * @param {AudioParam} param
     * @param {number} initial
     * @param {number} now
     * @constructor
     */
    constructor(param, initial, now) {
      this.param = param;
      this.from = this.to = initial;
      this.start = this.end = now;
      this.tau = 0;
      param.setValueAtTime(initial, now);
    }
    /** @param {number} now @returns {number} */
    value(now) {
      if (this.tau)
        return (
          this.to +
          (this.from - this.to) * Math.exp(-(now - this.start) / this.tau)
        );
      if (now >= this.end) return this.to;
      // Exactly match the linear segments on browsers without cancelAndHold.
      const v =
        clamp((now - this.start) / (this.end - this.start)) * this.steps;
      const i = Math.floor(v);
      const a = blend(this.from, this.to, i / this.steps);
      return (
        a + (v - i) * (blend(this.from, this.to, (i + 1) / this.steps) - a)
      );
    }
    /** @param {number} now @returns {void} */
    hold(now) {
      const prior = this.value(now);
      if (this.param.cancelAndHoldAtTime) this.param.cancelAndHoldAtTime(now);
      else this.param.cancelScheduledValues(now);
      // Anchor at the current value, never at a new target.
      this.param.setValueAtTime(prior, now);
      this.from = prior;
      this.start = now;
    }
    /**
     * @param {number} to
     * @param {number} now
     * @param {number} seconds
     * @returns {void}
     */
    ramp(to, now, seconds) {
      if (this.to === to && !this.tau) return;
      this.hold(now);
      this.to = to;
      this.tau = 0;
      this.end = now + seconds;
      this.steps = seconds > 1 ? 80 : 24;
      for (let i = 1; i <= this.steps; i++) {
        this.param.linearRampToValueAtTime(
          blend(this.from, to, i / this.steps),
          now + (seconds * i) / this.steps,
        );
      }
    }
    /** @param {number} to @param {number} now @returns {void} */
    glide(to, now) {
      if (this.to === to) return;
      this.hold(now);
      this.to = to;
      this.tau = 0.18;
      this.end = Infinity;
      this.param.setTargetAtTime(to, now, this.tau);
    }
    /** @param {number} now @returns {boolean} */
    silent(now) {
      return this.to === 0 && now >= this.end;
    }
  }

  // A pool of two persistent spatial strips per kind. Slot identity includes
  // the profile so a new library stage can crossfade on the very same pin.
  class Pair {
    /**
     * @param {BaseAudioContext} ctx
     * @param {AtlasProvider} provider
     * @param {AudioNode} bus
     * @param {AudioNode} [room]
     * @constructor
     */
    constructor(ctx, provider, bus, room) {
      this.ctx = ctx;
      this.provider = provider;
      this.slots = [0, 1].map(() => {
        const filter = ctx.createBiquadFilter(),
          pan = ctx.createStereoPanner();
        const gain = ctx.createGain(),
          send = ctx.createGain();
        filter.type = "lowpass";
        filter.Q.setValueAtTime(-3, ctx.currentTime);
        filter.connect(pan).connect(gain).connect(bus);
        if (room) gain.connect(send).connect(room);
        return {
          filter,
          pan,
          send,
          env: new Envelope(gain.gain, 0, ctx.currentTime),
        };
      });
    }
    /** @param {AtlasVoiceSlot} s @returns {void} */
    clear(s) {
      s.voice?.stop();
      s.voice = null;
      s.target = null;
    }
    /** @returns {void} */
    reset() {
      for (const s of this.slots) this.clear(s);
    }
    /** @param {AtlasTarget[]} list @param {number} now @returns {void} */
    update(list, now) {
      /** @param {AtlasVoiceSlot} s @param {AtlasTarget} t @returns {boolean} */
      const same = (s, t) =>
        s.target?.id === t.id && s.target.profile === t.profile;
      // Recycle only after silence. A third arrival waits for a fading slot,
      // instead of briefly allocating an extra instrument.
      for (const s of this.slots) {
        if (s.voice && s.env.silent(now)) this.clear(s);
      }
      const pending = list.filter((t) => !this.slots.some((s) => same(s, t)));
      const full = this.slots.every((s) => s.voice);
      for (const s of this.slots) {
        if (!s.voice) continue;
        if (list.some((t) => same(s, t))) continue;
        // If both old voices leave, free the quieter one first.
        const fast =
          full &&
          pending.length &&
          (this.slots.some((k) => k !== s && list.some((t) => same(k, t))) ||
            s ===
              this.slots.reduce((a, b) =>
                a.env.value(now) <= b.env.value(now) ? a : b,
              ));
        s.env.ramp(0, now, fast ? 0.22 : 0.62);
        s.voice.setIntensity(0);
      }
      for (const t of list) {
        let s = this.slots.find((k) => same(k, t));
        const fresh = !s;
        if (!s) {
          s = this.slots.find((k) => !k.voice);
          if (!s) continue;
          s.voice = this.provider.createVoice(t.profile, t.seed, this.ctx);
          s.voice.outputNode.connect(s.filter);
          s.send.gain.setValueAtTime(t.seed?.room ?? 0.04, now);
          s.voice.start();
        }
        const f = Math.min(
          this.ctx.sampleRate * 0.45,
          800 + 15200 * t.proximity,
        );
        if (fresh || Math.abs(s.target.pan - t.pan) > 0.00001)
          s.pan.pan.setTargetAtTime(t.pan, now, 0.15);
        if (fresh || t.proximity !== s.target.proximity)
          s.filter.frequency.setTargetAtTime(f, now, 0.16);
        if (fresh || !s.env.to || t.focus !== s.target.focus)
          s.env.ramp(t.gain, now, 0.62);
        else if (Math.abs(s.env.to - t.gain) > 0.00005)
          s.env.glide(t.gain, now);
        s.voice.setIntensity(t.gain);
        s.target = t;
      }
    }
  }

  class Mixer {
    /** @param {AtlasMixerOptions} [config] @constructor */
    constructor({ provider, notify = () => {}, context, options = {} } = {}) {
      this.options = { ...defaults, ...options };
      this.createProvider = provider;
      this.Context = context || root.AudioContext || root.webkitAudioContext;
      this.notify = notify;
      this.muted = false;
      this.hidden = false;
      this.reading = false;
      this.failed = !this.Context;
      this.last = [[], []];
      try {
        this.muted = root.localStorage?.getItem(storageKey) === "1";
      } catch {
        /* Storage is optional on file URLs. */
      }
    }
    /** @returns {string} */
    get status() {
      if (this.failed) return "unavailable";
      if (this.muted) return "muted";
      return this.ctx?.state === "running" ? "on" : "armed";
    }
    /** @returns {boolean} */
    get awake() {
      return (
        !this.closed &&
        this.status === "on" &&
        !this.hidden &&
        !(this.reading && this.reader.silent(this.ctx.currentTime))
      );
    }
    /** @returns {void} */
    setup() {
      const ctx = (this.ctx = new this.Context());
      this.provider = this.createProvider();
      const sum = ctx.createGain(),
        room = this.provider.createRoom?.(ctx);
      if (room) room.connect(sum);
      this.pairs = [
        new Pair(ctx, this.provider, sum, room),
        new Pair(ctx, this.provider, sum, room),
      ];
      const now = ctx.currentTime;
      /** @param {string} name @param {number} initial @returns {GainNode} */
      const gate = (name, initial) => {
        const n = ctx.createGain();
        this[name] = new Envelope(n.gain, initial, now);
        return n;
      };
      const hp = ctx.createBiquadFilter(),
        master = ctx.createGain();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(42, now);
      master.gain.setValueAtTime(0.78, now);
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-17, now);
      compressor.ratio.setValueAtTime(3.5, now);
      compressor.knee.setValueAtTime(11, now);
      compressor.attack.setValueAtTime(0.006, now);
      compressor.release.setValueAtTime(0.22, now);
      // All gates follow both the dry mix and the room. A muted window
      // cannot leak a reverb return. Reader and visibility fades compose.
      sum
        .connect(hp)
        .connect(master)
        .connect(compressor)
        .connect(gate("scene", 0))
        .connect(gate("reader", this.reading ? 0 : 1))
        .connect(gate("tab", this.hidden ? 0 : 1))
        .connect(gate("volume", this.muted ? 0 : 1))
        .connect(ctx.destination);
      /** @returns {void} */
      ctx.onstatechange = () => {
        if (!this.closed) this.notify();
      };
    }
    /** @returns {void} */
    unlock() {
      if (
        this.closed ||
        this.failed ||
        this.muted ||
        this.hidden ||
        this.status === "on"
      )
        return;
      try {
        if (!this.ctx) this.setup();
        if (this.ctx.state !== "running") {
          this.ctx.resume().then(
            () => {
              if (!this.closed) this.notify();
            },
            () => {
              if (!this.closed) this.notify();
            },
          );
        }
      } catch {
        this.failed = true;
        this.dispose();
      }
      this.notify();
    }
    /** @returns {void} */
    toggle() {
      if (this.closed || this.failed) return;
      this.muted = !this.muted;
      try {
        root.localStorage?.setItem(storageKey, this.muted ? "1" : "0");
      } catch {
        /* Private browsing. */
      }
      if (!this.muted) this.unlock();
      if (this.volume && !this.closed)
        this.volume.ramp(this.muted ? 0 : 1, this.ctx.currentTime, 0.3);
      this.cleanupAfterFade();
      this.notify();
    }
    /** @param {boolean} hidden @returns {void} */
    visibility(hidden) {
      this.hidden = hidden;
      if (this.tab && !this.closed)
        this.tab.ramp(hidden ? 0 : 1, this.ctx.currentTime, 0.3);
      this.cleanupAfterFade();
      this.notify();
    }
    // Freeze source selection while a reader moves the camera or takes
    // keyboard focus. The original scene fades for the whole five seconds.
    /** @param {boolean} open @param {AtlasTarget[]} [fallback] @returns {void} */
    read(open, fallback) {
      if (this.reading === open) return;
      this.reading = open;
      if (open && fallback && !this.last[0].length && !this.last[1].length) {
        this.last = [fallback, []];
      }
      if (this.reader && !this.closed)
        this.reader.ramp(open ? 0 : 1, this.ctx.currentTime, open ? 5 : 0.72);
      this.cleanupAfterFade();
      this.notify();
    }
    /** @returns {void} */
    cleanupAfterFade() {
      clearTimeout(this.cleanup);
      if (
        !this.ctx ||
        this.closed ||
        !(this.hidden || this.muted || this.reading)
      )
        return;
      // Timer only reclaims resources. Gain automation uses audio time,
      // including while animation frames are suspended in a background tab.
      /** @returns {void} */
      const release = () => {
        if (this.closed) return;
        const now = this.ctx.currentTime;
        if ([this.tab, this.volume, this.reader].some((e) => e.silent(now))) {
          this.pairs.forEach((pair) => pair.reset());
          this.last = [[], []];
          this.notify();
        } else if (this.ctx.state === "running")
          this.cleanup = setTimeout(release, 100);
      };
      this.cleanup = setTimeout(
        release,
        this.hidden || this.muted ? 330 : 5050,
      );
    }
    /**
     * @param {AtlasViewport} view
     * @param {AtlasEmitter[]} buildings
     * @param {HTMLElement|null} focused
     * @param {AtlasEmitter[]} travelers
     * @returns {void}
     */
    update(view, buildings, focused, travelers) {
      if (!this.awake) return;
      if (!this.reading)
        this.last = [
          targets(buildings, view, focused, false, this.options),
          targets(travelers, view, null, true, this.options),
        ];
      const now = this.ctx.currentTime;
      for (let i = 0; i < 2; i++) this.pairs[i].update(this.last[i], now);
      // Once there are no targets, gate the room as well as both pairs.
      // This guarantees exact zeros after the last fade, even in a cistern.
      const audible = this.last.some((a) => a.length);
      this.scene.ramp(audible ? 1 : 0, now, audible ? 0.11 : 0.64);
    }
    /** @returns {void} */
    dispose() {
      if (this.closed) return;
      this.closed = true;
      clearTimeout(this.cleanup);
      const ctx = this.ctx;
      if (!ctx) return;
      ctx.onstatechange = null;
      /** @returns {void} */
      const finish = () => {
        this.provider?.dispose();
        if (ctx.state !== "closed") ctx.close().catch(() => {});
      };
      if (ctx.state === "running" && this.volume) {
        this.volume.ramp(0, ctx.currentTime, 0.08);
        setTimeout(finish, 125);
      } else finish();
    }
  }
  const api = Object.freeze({
    Mixer,
    Pair,
    Envelope,
    defaults,
    targets,
    smooth,
    blend,
    zoom,
  });
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.RomanAudio = api;
})(globalThis);
