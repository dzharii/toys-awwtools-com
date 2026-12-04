const INKS = 'roygbv';

function exactPeriod(line) {
  const prefix = new Uint32Array(line.length);
  for (let i = 1, matched = 0; i < line.length; i++) {
    while (matched && line[i] !== line[matched]) matched = prefix[matched - 1];
    if (line[i] === line[matched]) matched++;
    prefix[i] = matched;
  }
  return line.length - prefix[line.length - 1];
}

function makePattern(line, period) {
  const slots = Array(period).fill('');
  for (let i = 0; i < line.length; i++) {
    const ink = line[i];
    if (ink === '?') continue;
    const slot = i % period;
    if (slots[slot] && slots[slot] !== ink) return null;
    slots[slot] = ink;
  }
  return slots.map(ink => ink || 'r').join('');
}

// Autocorrelation finds distances between incompatible known colors in long rows.
// Three binary color planes suffice to distinguish all six inks.
function fft(real, imaginary, inverse = false) {
  const n = real.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n / 2;
    while (j & bit) { j ^= bit; bit /= 2; }
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
      [imaginary[i], imaginary[j]] = [imaginary[j], imaginary[i]];
    }
  }
  for (let width = 2; width <= n; width *= 2) {
    const angle = (inverse ? 2 : -2) * Math.PI / width;
    const cosine = Math.cos(angle), sine = Math.sin(angle), half = width / 2;
    for (let start = 0; start < n; start += width) {
      let x = 1, y = 0;
      for (let offset = 0; offset < half; offset++) {
        const a = start + offset, b = a + half;
        const tr = real[b] * x - imaginary[b] * y, ti = real[b] * y + imaginary[b] * x;
        real[b] = real[a] - tr; imaginary[b] = imaginary[a] - ti;
        real[a] += tr; imaginary[a] += ti;
        const next = x * cosine - y * sine;
        y = x * sine + y * cosine; x = next;
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i++) real[i] /= n;
}

function longPeriod(line, first) {
  let size = 1;
  while (size < 2 * line.length) size *= 2;
  const real = new Float64Array(size), imag = new Float64Array(size), power = new Float64Array(size);
  for (let plane = -1; plane < 3; plane++) {
    real.fill(0); imag.fill(0);
    for (let i = 0; i < line.length; i++) {
      const ink = INKS.indexOf(line[i]);
      if (ink !== -1) real[i] = plane < 0 || (ink & (1 << plane)) ? 1 : -1;
    }
    fft(real, imag);
    const weight = plane < 0 ? 3 : -1;
    for (let i = 0; i < size; i++) power[i] += weight * (real[i] ** 2 + imag[i] ** 2);
  }
  imag.fill(0);
  fft(power, imag, true);
  for (let period = first; period < line.length; period++) {
    let distance = period;
    while (distance < line.length && power[distance] < 1) distance += period;
    if (distance >= line.length) return period;
  }
  return line.length;
}

function repair(line) {
  if (!line.includes('?')) return line.slice(0, exactPeriod(line));
  const direct = line.length <= 512 ? line.length : 24;
  for (let period = 1; period <= direct; period++) {
    const pattern = makePattern(line, period);
    if (pattern !== null) return pattern;
  }
  return makePattern(line, longPeriod(line, direct + 1));
}

function solveManifest(input) {
  const rows = [], cache = new Map();
  let total = 0, physicalLine = 0;
  for (const raw of input.replace(/^\uFEFF/, '').split(/\r\n|[\r\n]/)) {
    physicalLine++;
    const source = raw.trim();
    if (!source) continue;
    const invalid = /[^roygbv?]/.exec(source);
    if (invalid) throw Error('Line ' + physicalLine + ', column ' + (raw.indexOf(source) + invalid.index + 1) + ': expected r, o, y, g, b, v or ?.');
    let pattern = cache.get(source);
    if (!pattern) { pattern = repair(source); cache.set(source, pattern); }
    total += pattern.length;
    rows.push({source, pattern, cost: pattern.length, subtotal: total, line: physicalLine});
  }
  if (!rows.length) throw Error('The file is empty. Add one barcode per line and try again.');
  return {rows, total};
}
