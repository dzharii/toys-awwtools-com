/**
 * Roman Atlas | Procedural instruments
 *
 * SoundProvider contract (one provider per atlas)
 *   createVoice(profileKey, seedParams, context) returns a mono outputNode,
 *   start(), setIntensity(0..1) and stop(). dispose() frees shared resources.
 * The mixer calls setIntensity on its own animation clock. Event timing is
 * ALWAYS in audio seconds. A browser may delay a frame, but never moves an
 * impulse already submitted to the audio thread. No timers per voice.
 *
 * A provider may optionally supply createRoom(ctx) for a shared stereo return.
 * All sounds, including the impulse response, are made here from numbers.
 * No asset request is made for any bundled map or profile.
 */
/** @typedef {{outputNode:AudioNode, start:()=>void, stop:()=>void, setIntensity:(amount:number)=>void}} AtlasVoice */
/** @typedef {{createVoice:(profile:string,seed:AtlasSeed,ctx:BaseAudioContext)=>AtlasVoice, createRoom?:(ctx:BaseAudioContext)=>AudioNode, dispose:()=>void}} AtlasProvider */
(function (root) {
  "use strict";

  const PI = Math.PI;
  /** @param {number} seed @returns {()=>number} */
  function random(seed) {
    let x = seed >>> 0 || 1;
    return () => {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return (x >>> 0) / 4294967296;
    };
  }
  // Three noise colors share one pass. Pink uses a bank of leaky integrators
  // with logarithmically spaced poles. A longer memory gives brown its slope.
  // Overlap the last 80 ms with the lead-in so loops have no edge transient.
  /** @param {BaseAudioContext} ctx @returns {Record<string,AudioBuffer>} */
  function noiseBank(ctx) {
    const n = Math.round(ctx.sampleRate * 3.7),
      overlap = Math.ceil(ctx.sampleRate * 0.08);
    const buffers = {},
      channels = [];
    for (const key of ["white", "pink", "brown"]) {
      const buf = (buffers[key] = ctx.createBuffer(1, n, ctx.sampleRate));
      channels.push(buf.getChannelData(0));
    }
    const rng = random(0x524f4d41),
      poles = [0.997, 0.98, 0.9, 0.6, 0.1],
      state = new Float64Array(poles.length);
    let brown = 0;
    for (let i = 0; i < n + overlap; i++) {
      const w = rng() * 2 - 1;
      let pink = 0;
      for (let j = 0; j < poles.length; j++) {
        const p = poles[j];
        state[j] = p * state[j] + Math.sqrt(1 - p * p) * w;
        pink += state[j];
      }
      brown = 0.997 * brown + 0.077 * w;
      const k = i % n,
        phase = (k / overlap) * PI * 0.5;
      const a = i >= n ? Math.cos(phase) : i < overlap ? Math.sin(phase) : 1;
      channels[0][k] += a * w * 0.74;
      channels[1][k] += a * pink * 0.23;
      channels[2][k] += a * brown * 0.72;
    }
    return buffers;
  }
  // Stereo early reflections model the side walls. Each channel has a
  // different set of reflections and a different diffuse, darkening tail.
  /** @param {BaseAudioContext} ctx @returns {ConvolverNode} */
  function room(ctx) {
    const rate = ctx.sampleRate;
    const ir = ctx.createBuffer(2, Math.ceil(1.72 * rate), rate);
    for (let ch = 0; ch < 2; ch++) {
      const rng = random(101 + ch * 193),
        data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = Math.ceil(rate * 0.026); i < data.length; i++) {
        const t = i / rate;
        lp += (0.58 / (1 + t * 3)) * (rng() * 2 - 1 - lp);
        data[i] = lp * Math.exp(-4.5 * t) * 0.047 * Math.sqrt(48000 / rate);
      }
      [0.017, 0.033, 0.058, 0.084, 0.117].forEach((s, i) => {
        data[Math.round(rate * (s + ch * 0.0025 * (i % 2 ? 1 : -1)))] +=
          ((i % 2 ? -1 : 1) * 0.48) / (1 + i * 0.55);
      });
    }
    const convolver = ctx.createConvolver();
    convolver.normalize = false;
    convolver.buffer = ir;
    return convolver;
  }

  // Each recipe specifies a colored bed, spectral center, level and average
  // time between gestures. A secondary air band breathes independently.
  // Footfall periods are tied to the same reference stride as the sprites.
  const recipes = Object.freeze({
    "library-study": ["pink", 460, 0.105, 2.1],
    "civic-debate": ["pink", 285, 0.21, 0.51],
    "mint-trade": ["pink", 590, 0.115, 1.18],
    harbor: ["pink", 410, 0.28, 2.4],
    forge: ["brown", 170, 0.36, 1.44],
    "workshop-craft": ["pink", 740, 0.125, 1.1],
    "bell-signal": ["pink", 390, 0.16, 5.6],
    "water-flow": ["pink", 1100, 0.34, 0.37],
    "camp-military": ["brown", 225, 0.23, 1.34],
    fields: ["pink", 1200, 0.135, 2.1],
    "stone-hall": ["brown", 180, 0.21, 3.4],
    garden: ["pink", 1680, 0.12, 1.65],
    cistern: ["pink", 540, 0.18, 1.05],
    hearth: ["brown", 165, 0.34, 0.25],
    market: ["pink", 390, 0.225, 0.66],
    theater: ["pink", 490, 0.13, 1.3],
    classroom: ["pink", 520, 0.12, 1.55],
    caravan: ["brown", 225, 0.235, 1.14],
    stable: ["brown", 290, 0.245, 0.92],
    dispatch: ["pink", 530, 0.15, 1.12],
    quarry: ["brown", 165, 0.27, 1.41],
    construction: ["pink", 390, 0.2, 0.99],
    wind: ["brown", 260, 0.34, 3.5],
    street: ["pink", 450, 0.155, 1.2],
    crossing: ["pink", 750, 0.225, 1.02],
    soldier: ["pink", 525, 0.061, 0.57],
    courier: ["brown", 190, 0.14, 0.81],
    peasant: ["pink", 1150, 0.055, 0.82],
    worker: ["brown", 225, 0.066, 0.76],
    merchant: ["brown", 125, 0.42, 1.1],
    scholar: ["pink", 990, 0.046, 0.71],
    magistrate: ["pink", 450, 0.065, 0.71],
    runner: ["pink", 880, 0.096, 0.42],
  });
  const footsteps = new Set([
    "soldier",
    "courier",
    "peasant",
    "worker",
    "merchant",
    "scholar",
    "magistrate",
    "runner",
  ]);

  /**
   * @param {string} key
   * @param {AtlasSeed} seed
   * @param {BaseAudioContext} ctx
   * @param {Record<string,AudioBuffer>} buffers
   * @param {(voice: AtlasVoice) => void} onStop
   * @returns {AtlasVoice}
   */
  function instrument(key, seed, ctx, buffers, onStop) {
    const [color, hz, level, period] = recipes[key] || recipes.street;
    const rng = random(seed.seed),
      pitch = seed.pitch || 1,
      brightness = seed.brightness || 1;
    const density = seed.density || 1,
      decay = seed.decay || 0.6;
    /** @param {number} x @param {number} y @returns {number} */
    const between = (x, y) => x + (y - x) * rng();
    const outputNode = ctx.createGain();
    const active = new Set();
    let started = false,
      closed = false,
      next = 0,
      number = 0,
      intensity = 0;
    // Only the currently sounding sources are retained. Envelopes reach
    // zero before scheduled note-off, even on short high-frequency taps.
    /**
     * @param {AudioScheduledSourceNode} source
     * @param {number} time
     * @param {number} [end]
     * @param {number} [offset]
     * @returns {void}
     */
    function play(source, time, end, offset) {
      active.add(source);
      /** @returns {void} */
      source.onended = () => {
        active.delete(source);
        source.disconnect();
      };
      if (offset == null) source.start(time);
      else source.start(time, offset);
      if (end) source.stop(end);
    }
    /**
     * @param {BiquadFilterType} type
     * @param {number} f
     * @param {number} q
     * @returns {BiquadFilterNode}
     */
    function filter(type, f, q) {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.setValueAtTime(
        Math.min(ctx.sampleRate * 0.44, f * brightness),
        ctx.currentTime,
      );
      b.Q.setValueAtTime(q, ctx.currentTime);
      return b;
    }
    /**
     * @param {string} name
     * @param {BiquadFilterType} type
     * @param {number} freq
     * @param {number} amp
     * @param {number} rate
     * @param {number} [q]
     * @returns {void}
     */
    function bed(name, type, freq, amp, rate, q) {
      const s = ctx.createBufferSource(),
        b = filter(type, freq, q),
        out = ctx.createGain();
      const lfo = ctx.createOscillator(),
        sweep = ctx.createGain();
      const now = ctx.currentTime;
      s.buffer = buffers[name];
      s.loop = true;
      s.playbackRate.setValueAtTime(pitch * between(0.96, 1.04), now);
      lfo.frequency.setValueAtTime(rate, now);
      sweep.gain.setValueAtTime(freq * 0.29, now);
      lfo.connect(sweep).connect(b.frequency);
      out.gain.setValueAtTime(amp, now);
      s.connect(b).connect(out).connect(outputNode);
      play(lfo, now);
      play(s, now, 0, between(0, 3.4));
    }
    /**
     * @param {number} time
     * @param {number} duration
     * @param {number} amp
     * @param {number} attack
     * @returns {GainNode}
     */
    function envelope(time, duration, amp, attack) {
      const env = ctx.createGain(),
        param = env.gain;
      param.setValueAtTime(0, time);
      param.linearRampToValueAtTime(
        amp,
        time + Math.min(duration * 0.36, attack),
      );
      param.exponentialRampToValueAtTime(0.00001, time + duration * 0.96);
      param.linearRampToValueAtTime(0, time + duration);
      env.connect(outputNode);
      return env;
    }
    /**
     * @param {number} t
     * @param {number} f
     * @param {number} d
     * @param {number} a
     * @param {number} [q]
     * @param {string} [name]
     * @param {number} [attack]
     * @returns {void}
     */
    function brush(t, f, d, a, q = 0.87, name = "white", attack = 0.016) {
      const s = ctx.createBufferSource(),
        band = filter("bandpass", f * pitch, q);
      s.buffer = buffers[name];
      s.loop = true;
      s.connect(band).connect(envelope(t, d, a, attack));
      play(s, t, t + d + 0.004, between(0, 3.2));
    }
    /**
     * @param {number} t
     * @param {number} f
     * @param {number} d
     * @param {number} a
     * @param {number} [glide]
     * @param {number} [attack]
     * @returns {void}
     */
    function partial(t, f, d, a, glide = 1, attack = 0.002) {
      if (f * pitch > ctx.sampleRate * 0.42) return;
      const s = ctx.createOscillator();
      s.frequency.setValueAtTime(f * pitch, t);
      if (glide !== 1)
        s.frequency.exponentialRampToValueAtTime(
          f * pitch * glide,
          t + d * 0.67,
        );
      s.connect(envelope(t, d, a, attack));
      play(s, t, t + d + 0.005);
    }
    // A struck object is a short excitation and a collection of modes.
    // Non-integral ratios avoid the electronic pitch of a harmonic chord.
    /**
     * @param {number} t
     * @param {number} base
     * @param {number} d
     * @param {number} amp
     * @param {number[]} [ratios]
     * @returns {void}
     */
    function ring(t, base, d, amp, ratios = [1, 1.51, 2.37, 3.93, 5.08]) {
      brush(t, base * 2.3, 0.059, amp * 0.51);
      ratios.forEach((r, i) =>
        partial(
          t,
          base * r,
          (d * (1 + decay * 0.23)) / (1 + i * 0.27),
          amp / (1 + i * 0.86),
          1,
          0.002 + i * 0.00035,
        ),
      );
    }
    /**
     * @param {number} t
     * @param {number} [base]
     * @param {number} [amp]
     * @returns {void}
     */
    function tap(t, base = 420, amp = 0.09) {
      brush(t, 1200, 0.086, amp * 1.8);
      ring(t, base, 0.16, amp, [1, 2.78, 4.19]);
    }
    /** @param {number} t @param {number} [amp] @returns {void} */
    function rustle(t, amp = 0.21) {
      for (let i = 0; i < 4; i++)
        brush(
          t + i * 0.064,
          between(1650, 4400),
          between(0.12, 0.35),
          amp * between(0.36, 0.95),
          1.4,
          "white",
          0.034,
        );
    }
    /** @param {number} t @param {number} [amp] @returns {void} */
    function murmur(t, amp = 1) {
      // Shared excitation rate, changing formants. No speech samples.
      const f = between(230, 410);
      for (let i = 0; i < 3; i++) {
        const at = t + i * 0.146;
        brush(at, f * between(0.85, 1.19), 0.39, 0.35 * amp, 2.9, "pink", 0.09);
        brush(at, 2.9 * f, 0.31, 0.095 * amp, 3.3, "pink", 0.07);
      }
    }
    /** @param {number} t @param {number} [amp] @returns {void} */
    function hoof(t, amp = 0.1) {
      const frequency = between(183, 281);
      ring(t, frequency, 0.125, amp, [1, 1.81, 3.6]);
      brush(t + 0.013, 1130, 0.096, amp * 1.85);
    }
    /** @param {number} t @param {number} [amp] @returns {void} */
    function step(t, amp = 0.17) {
      brush(t, between(157, 260), 0.22, amp * 1.65, 1, "brown", 0.009);
      brush(t + 0.039, between(630, 1240), 0.148, amp, 1.2, "pink", 0.009);
      brush(t + 0.088, 2700, 0.135, amp * 0.5);
    }
    /** @param {number} t @param {number} f @param {number} a @returns {void} */
    function chirp(t, f, a) {
      partial(t, f, 0.225, a, 1.55, 0.04);
      partial(t + 0.125, f * 1.38, 0.28, a * 0.64, 0.77, 0.041);
    }
    /** @param {number} t @returns {void} */
    function event(t) {
      const varied = between(0.86, 1.08),
        n = number++;
      switch (key) {
        case "mint-trade":
          ring(t, 1680 * varied, 0.39, 0.078, [1, 1.76, 2.31, 3.22]);
          ring(t + between(0.072, 0.158), 2100 * varied, 0.245, 0.049);
          break;
        case "bell-signal":
          ring(
            t,
            373,
            3.7,
            0.125,
            [0.5, 1, 1.196, 1.49, 2.03, 2.56, 3.05, 4.11],
          );
          break;
        case "forge":
          ring(t, 526 * varied, 1.06, 0.131);
          brush(t + 0.16, 485, 0.91, 0.32, 0.7, "pink", 0.19);
          break;
        case "workshop-craft":
          tap(t, 844 * varied);
          tap(t + between(0.11, 0.21), 1160 * varied, 0.068);
          if (n % 2) brush(t + 0.24, 2240, 0.31, 0.16);
          break;
        case "library-study":
          rustle(t, 0.15);
          for (let i = 0; i < 4; i++)
            brush(t + 0.32 + 0.078 * i, between(2800, 3800), 0.11, 0.074, 2.4);
          break;
        case "harbor":
          brush(t, 840, 1.8, 0.34, 0.7, "pink", 0.33);
          if (n % 3 === 0) chirp(t + 0.32, 705, 0.057);
          else partial(t + 0.29, 267, 0.74, 0.035, 1.14, 0.18);
          break;
        case "water-flow":
          partial(t, between(320, 980), 0.102, 0.027, 1.85);
          brush(t, 2210, 0.33, 0.105);
          break;
        case "cistern":
          partial(t, 556 * varied, 0.44, 0.062, 1.69);
          partial(t + 0.083, 865, 0.32, 0.038, 1.31);
          break;
        case "camp-military":
          step(t);
          step(t + 0.41);
          ring(t + 0.061, 1370 * varied, 0.26, 0.042);
          break;
        case "civic-debate":
          murmur(t);
          if (n % 7 === 5) tap(t, 280, 0.066);
          break;
        case "fields":
          rustle(t, 0.13);
          if (n % 3 === 0) chirp(t + 0.32, 2000, 0.032);
          break;
        case "garden":
          chirp(t, between(1300, 2350), 0.042);
          chirp(t + 0.32, 1590, 0.022);
          break;
        case "stone-hall":
          step(t, 0.14);
          step(t + 0.65, 0.109);
          break;
        case "hearth":
          brush(
            t,
            between(710, 3900),
            between(0.028, 0.107),
            between(0.072, 0.29),
          );
          break;
        case "market":
          murmur(t, 0.78);
          if (n % 3 === 0) ring(t, 1465, 0.245, 0.048);
          break;
        case "theater":
          murmur(t, 0.87);
          ring(
            t + 0.12,
            [293, 330, 440, 392][n % 4],
            1.42,
            0.058,
            [1, 2.01, 2.99],
          );
          break;
        case "classroom":
          rustle(t, 0.12);
          murmur(t + 0.23, 0.65);
          break;
        case "caravan":
          hoof(t, 0.085);
          if (n % 3 === 0) ring(t + 0.24, 960, 0.61, 0.057);
          break;
        case "stable":
          hoof(t);
          hoof(t + 0.26, 0.077);
          brush(t + 0.33, 243, 0.66, 0.325, 1, "pink", 0.085);
          break;
        case "dispatch":
          tap(t, 370, 0.073);
          rustle(t + 0.12);
          break;
        case "quarry":
          ring(t, 186 * varied, 0.51, 0.118, [1, 2.73, 5.61]);
          brush(t + 0.025, 780, 0.73, 0.29);
          break;
        case "construction":
          tap(t, 276 * varied);
          tap(t + 0.21, 294, 0.08);
          break;
        case "wind":
          brush(t, 350, 2.5, 0.27, 1.7, "pink", 0.69);
          break;
        case "crossing":
          tap(t, 183, 0.063);
          step(t + 0.31);
          break;
        case "courier":
          [0, 0.137, 0.298, 0.478].forEach((delay, i) =>
            hoof(t + delay, [0.13, 0.084, 0.099, 0.071][i]),
          );
          if (n % 2 === 0) ring(t + 0.17, 1490, 0.235, 0.033);
          break;
        case "merchant":
          hoof(t, 0.099);
          hoof(t + 0.41, 0.074);
          tap(t + 0.23, 157, 0.061);
          ring(t + 0.46, 993, 0.29, 0.024);
          break;
        case "soldier":
          step(t, 0.211);
          ring(t + 0.05, 1260 * varied, 0.227, 0.034);
          break;
        case "peasant":
          step(t, 0.122);
          if (n % 2) rustle(t + 0.08, 0.085);
          break;
        case "worker":
          step(t, 0.233);
          tap(t + 0.085, 301, 0.059);
          break;
        case "scholar":
          step(t, 0.108);
          if (n % 3 === 0) rustle(t + 0.13, 0.094);
          break;
        case "magistrate":
          step(t, 0.162);
          if (n % 2 === 0) tap(t + 0.14, 691, 0.066);
          break;
        case "runner":
          step(t, 0.144);
          brush(t + 0.071, 2300, 0.284, 0.1, 1, "pink", 0.06);
          break;
        default:
          step(t, 0.141);
          if (n % 2) murmur(t + 0.14, 0.47);
      }
    }
    // Authors can render the same instruments in OfflineAudioContext by
    // calling scheduleThrough(duration) before starting the render.
    /** @param {number} until @returns {void} */
    function scheduleThrough(until) {
      if (!started || closed) return;
      const now = ctx.currentTime;
      if (next < now) next = now + 0.008;
      while (next < until) {
        event(next);
        // Jittered cadence for footsteps, bounded Poisson gaps elsewhere.
        next += footsteps.has(key)
          ? period * between(0.953, 1.052)
          : (period *
              (0.44 + Math.min(2, -Math.log(Math.max(0.0001, rng()))) * 0.66)) /
            (density * (0.8 + 0.2 * intensity));
      }
    }
    const voice = {
      outputNode,
      /** @returns {void} */
      start() {
        if (started || closed) return;
        started = true;
        const current = ctx.currentTime;
        next = current + between(0.24, 0.49);
        bed(
          color,
          "bandpass",
          hz,
          level,
          key === "merchant" ? 1.84 : between(0.075, 0.235),
          0.79,
        );
        bed(
          "pink",
          "highpass",
          Math.max(1170, hz * 1.5),
          level * 0.225,
          between(0.14, 0.33),
          0.55,
        );
        if (key === "harbor" || key === "water-flow" || key === "merchant") {
          bed(
            "brown",
            "lowpass",
            350,
            level * 0.38,
            key === "merchant" ? 3.4 : 0.142,
            0.88,
          );
        }
      },
      /** @param {number} amount @returns {void} */
      setIntensity(amount) {
        intensity = Math.max(0, Math.min(1, amount));
        scheduleThrough(ctx.currentTime + 0.14);
      },
      scheduleThrough,
      /** @returns {void} */
      stop() {
        if (closed) return;
        closed = true;
        // The slot is already silent. Release even a future-scheduled
        // source, so it cannot fire after a slot has been reassigned.
        for (const s of active) s.stop(ctx.currentTime + 0.018);
        active.clear();
        outputNode.disconnect();
        onStop(voice);
      },
    };
    return voice;
  }
  // Optional author-supplied URL override. This small adapter is outside
  // the procedural instrument bank. It is never reached by catalog sounds.
  // Use a data:audio URL for a self-contained clip on file://. HTTP maps
  // may use same-origin or CORS-enabled URLs. Cancel any late response if
  // a departing listener has already freed the slot.
  /**
   * @param {string} url
   * @param {BaseAudioContext} ctx
   * @param {(voice: AtlasVoice) => void} onStop
   * @returns {AtlasVoice}
   */
  function authorClip(url, ctx, onStop) {
    const outputNode = ctx.createGain(),
      abort = new AbortController();
    let source,
      started = false;
    const voice = {
      outputNode,
      /** @returns {void} */
      start() {
        if (started || abort.signal.aborted) return;
        started = true;
        /** @returns {Promise<void>} */
        const request = async () => {
          const response = await fetch(url, {
            signal: abort.signal,
            credentials: "omit",
          });
          if (!response.ok) throw Error("No audio response");
          const buffer = await ctx.decodeAudioData(
            await response.arrayBuffer(),
          );
          if (abort.signal.aborted) return;
          source = ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          source.connect(outputNode);
          outputNode.gain.setValueAtTime(0, ctx.currentTime);
          outputNode.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.55);
          source.start(ctx.currentTime);
        };
        request().catch(() => {
          if (!abort.signal.aborted)
            console.warn(
              "[Roman Atlas] Cannot decode the supplied sound. Try a same-origin URL or an embedded audio data URL.",
            );
        });
      },
      /** @returns {void} */
      setIntensity() {}, // Distance and pan are already handled by the strip.
      /** @returns {void} */
      stop() {
        if (abort.signal.aborted) return;
        abort.abort();
        if (source) source.stop(ctx.currentTime + 0.02);
        outputNode.disconnect();
        onStop(voice);
      },
    };
    return voice;
  }

  class SynthProvider {
    /** @constructor */
    constructor() {
      this.voices = new Set();
    }
    /** @param {BaseAudioContext} ctx @returns {ConvolverNode} */
    createRoom(ctx) {
      return room(ctx);
    }
    /**
     * @param {string} profileKey
     * @param {AtlasSeed} seedParams
     * @param {BaseAudioContext} ctx
     * @returns {AtlasVoice}
     */
    createVoice(profileKey, seedParams, ctx) {
      /** @param {AtlasVoice} v @returns {void} */
      const release = (v) => this.voices.delete(v);
      let voice;
      if (/^(https?:|file:|data:audio\/)/i.test(profileKey)) {
        voice = authorClip(profileKey, ctx, release);
      } else {
        this.buffers ||= noiseBank(ctx);
        voice = instrument(profileKey, seedParams, ctx, this.buffers, release);
      }
      this.voices.add(voice);
      return voice;
    }
    /** @returns {void} */
    dispose() {
      for (const voice of this.voices) voice.stop();
      this.buffers = null;
    }
  }
  SynthProvider.profiles = Object.freeze(Object.keys(recipes));
  if (typeof module === "object" && module.exports)
    module.exports = SynthProvider;
  else root.RomanSynthProvider = SynthProvider;
})(globalThis);
