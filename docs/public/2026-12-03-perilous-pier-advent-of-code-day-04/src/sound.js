// A bidirectional 9-pin carriage. A synthesized two-pass cycle loops gaplessly.
const MOTOR_CYCLE = 1.6;
function renderMechanism(sampleRate) {
  const samples = new Float32Array(Math.round(sampleRate * MOTOR_CYCLE));
  let random = 721, lastNoise = 0, motorPhase = 0, strikePhase = 0, sinceStrike = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate, pass = t % 0.8, reverse = t >= 0.8;
    const travel = Math.min(1, pass / 0.045, Math.max(0, (0.755 - pass) / 0.055));
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const white = random / 2147483648 - 1, hiss = white - lastNoise * 0.73;
    lastNoise = white;
    const driveHz = (reverse ? 126 : 114) + 31 * travel + 4 * Math.sin(2 * Math.PI * pass * 7.5);
    motorPhase += 2 * Math.PI * driveHz / sampleRate;
    strikePhase += (reverse ? 122 : 137) * (0.85 + 0.15 * travel) / sampleRate;
    sinceStrike += 1 / sampleRate;
    if (strikePhase >= 1) { strikePhase -= 1; sinceStrike = 0; }
    const pins = Math.exp(-sinceStrike * 610) * (0.26 * hiss + 0.19 * Math.sin(sinceStrike * 2 * Math.PI * 1890) + 0.14 * Math.sin(sinceStrike * 2 * Math.PI * 2870));
    const motor = 0.12 * Math.sin(motorPhase) + 0.055 * Math.sin(3 * motorPhase) + 0.035 * Math.sin(7 * motorPhase);
    const clackTime = pass - 0.753;
    const feed = clackTime < 0 ? 0 : Math.exp(-clackTime * 82) * (0.26 * hiss + 0.3 * Math.sin(2 * Math.PI * 163 * clackTime));
    const edge = Math.min(1, t / 0.004, (MOTOR_CYCLE - t) / 0.006);
    samples[i] = edge * (travel * (pins + motor) + feed);
  }
  return samples;
}

function attachPrintDrive(context, destination, samples, startAt, offset = 0) {
  const source = context.createBufferSource(), envelope = context.createGain();
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, 0);
  source.buffer = buffer; source.loop = true;
  envelope.gain.setValueAtTime(0.001, startAt);
  envelope.gain.linearRampToValueAtTime(0.9, startAt + 2.6);
  source.connect(envelope); envelope.connect(destination);
  source.onended = () => { source.disconnect(); envelope.disconnect(); };
  source.start(startAt, offset % MOTOR_CYCLE);
  return {source, envelope};
}

class StationAudio {
  constructor() {
    this.enabled = true; this.voice = true; this.volume = 0.7;
    this.context = null; this.drive = null; this.samples = null;
  }
  async unlock() {
    if (!this.enabled) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) throw Error('Web Audio is unavailable in this browser.');
    if (!this.context) {
      this.context = new Context();
      this.master = this.context.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.context.destination);
    }
    if (this.context.state !== 'running') await this.context.resume();
  }
  setVolume(value) {
    this.volume = value;
    if (this.master) this.master.gain.setTargetAtTime(value, this.context.currentTime, 0.025);
  }
  start(offset = 0, duration = 60) {
    this.stop();
    if (!this.enabled || !this.context || this.context.state !== 'running' || duration <= 0) return;
    this.samples ||= renderMechanism(this.context.sampleRate);
    const now = this.context.currentTime;
    this.drive = attachPrintDrive(this.context, this.master, this.samples, now, offset);
    const end = now + duration;
    this.drive.envelope.gain.setTargetAtTime(0.0001, Math.max(now + 0.01, end - 0.035), 0.009);
    this.drive.source.stop(end);
  }
  stop() {
    if (!this.drive) return;
    const {source, envelope} = this.drive, now = this.context.currentTime;
    envelope.gain.cancelScheduledValues(now);
    envelope.gain.setTargetAtTime(0.0001, now, 0.012);
    try { source.stop(now + 0.055); } catch {}
    this.drive = null;
  }
  say(text, onError) {
    if (!this.voice || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    speechSynthesis.cancel();
    const words = new SpeechSynthesisUtterance(text);
    const local = speechSynthesis.getVoices().filter(v => v.localService && /^en/i.test(v.lang));
    if (local.length) words.voice = local.find(v => v.default) || local[0];
    words.lang = 'en'; words.rate = 0.98; words.volume = this.volume;
    words.onerror = event => { if (!['canceled','interrupted'].includes(event.error)) onError?.(event.error); };
    this.utterance = words;
    speechSynthesis.speak(words);
  }
}

async function checkSound() {
  const Context = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Context) throw Error('Offline audio rendering is unavailable.');
  const rate = 24000, context = new Context(1, 6 * rate, rate);
  const drive = attachPrintDrive(context, context.destination, renderMechanism(rate), 0);
  drive.source.stop(6);
  const data = (await context.startRendering()).getChannelData(0);
  let peak = 0;
  for (const x of data) {
    if (!Number.isFinite(x)) throw Error('Invalid samples in audio render.');
    peak = Math.max(peak, Math.abs(x));
  }
  function rms(start, seconds) {
    let sum = 0;
    const length = Math.floor(seconds * rate);
    for (let i = 0; i < length; i++) sum += data[Math.floor(start * rate) + i] ** 2;
    return Math.sqrt(sum / length);
  }
  const quiet = rms(0, 0.2), steady = rms(3.2, 1.0), repeated = rms(4.8, 1.0);
  if (!(quiet < steady * 0.2 && steady > 0.025 && peak < 1 && Math.abs(repeated - steady) < 0.002)) throw Error('Envelope or headroom check failed.');
  return 'Audio passed: quiet start, steady carriage, no clipping. Peak ' + (20 * Math.log10(peak)).toFixed(1) + ' dBFS.';
}
