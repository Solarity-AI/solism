// Colour measurements for the design gates: WCAG-independent perceptual checks on rendered pages.
import { inflateSync } from 'node:zlib';

const linear = Float64Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

/** Parses a computed CSS colour (`rgb()`, `rgba()` or `#rrggbb`) into [r, g, b, alpha]. */
export function parseColour(value) {
  const text = String(value).trim();
  if (text.startsWith('#')) return [0, 2, 4].map(i => parseInt(text.slice(1 + i, 3 + i), 16)).concat(1);
  const parts = text.match(/[\d.]+/g)?.map(Number) ?? [];
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
}

function lab([r, g, b]) {
  const [lr, lg, lb] = [linear[Math.round(r)], linear[Math.round(g)], linear[Math.round(b)]];
  const x = (0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb) / 0.95047;
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.072175 * lb;
  const z = (0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb) / 1.08883;
  const f = t => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** CIEDE2000 distance between 2 sRGB colours: about 2 is just noticeable, 20 or more is a clearly different colour. */
export function distance(first, second) {
  const [L1, a1, b1] = lab(first), [L2, a2, b2] = lab(second), rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2, C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const angle = (b, a) => { const h = Math.atan2(b, a) / rad; return h < 0 ? h + 360 : h; };
  const h1 = C1p ? angle(b1, a1p) : 0, h2 = C2p ? angle(b2, a2p) : 0;
  const dL = L2 - L1, dC = C2p - C1p;
  let dh = 0;
  if (C1p * C2p) { dh = h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(dh * rad / 2);
  const Lm = (L1 + L2) / 2, Cpm = (C1p + C2p) / 2;
  let hm = h1 + h2;
  if (C1p * C2p) hm = Math.abs(h1 - h2) <= 180 ? hm / 2 : (hm + (hm < 360 ? 360 : -360)) / 2;
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const Rc = 2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7));
  const Sl = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), Sc = 1 + 0.045 * Cpm, Sh = 1 + 0.015 * Cpm * T;
  const Rt = -Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad) * Rc;
  return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh));
}

function oklch([r, g, b]) {
  const [lr, lg, lb] = [linear[Math.round(r)], linear[Math.round(g)], linear[Math.round(b)]];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  let hue = Math.atan2(B, A) * 180 / Math.PI;
  if (hue < 0) hue += 360;
  return [L, Math.hypot(A, B), hue];
}

function rgbToHsv(r, g, b) {
  const rf = r / 255, gf = g / 255, bf = b / 255;
  const max = Math.max(rf, gf, bf), min = Math.min(rf, gf, bf), d = max - min;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    if (max === rf) h = 60 * (((gf - bf) / d) % 6);
    else if (max === gf) h = 60 * ((bf - rf) / d + 2);
    else h = 60 * ((rf - gf) / d + 4);
    if (h < 0) h += 360;
  }
  return [h, s, max];
}

function decodePng(png) {
  let offset = 8, width = 0, height = 0, type = 0;
  const chunks = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset), name = png.toString('latin1', offset + 4, offset + 8);
    const data = png.subarray(offset + 8, offset + 8 + length);
    if (name === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); type = data[9]; }
    else if (name === 'IDAT') chunks.push(data);
    offset += 12 + length;
  }
  const bpp = type === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(chunks)), stride = width * bpp, pixels = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], source = y * (stride + 1) + 1, target = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? pixels[target + x - bpp] : 0, b = y ? pixels[target + x - stride] : 0, c = y && x >= bpp ? pixels[target + x - stride - bpp] : 0;
      let value = raw[source + x];
      if (filter === 1) value += a;
      else if (filter === 2) value += b;
      else if (filter === 3) value += (a + b) >> 1;
      else if (filter === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      pixels[target + x] = value & 255;
    }
  }
  return { width, height, bpp, pixels };
}

/** Names the banned family a colour belongs to (red, brown, olive, pink, magenta), or null when the palette allows it. */
export function bannedFamily(colour) {
  const [L, C, hue] = oklch(colour);
  if (C < 0.035) return null;
  if (hue >= 300 || hue < 20) return 'pink, magenta or red';
  if (hue < 75) return 'red, orange or brown';
  if (hue < 105 && L < 0.6) return 'brown or olive';
  return null;
}

/** Share of a PNG screenshot's pixels (0–100) that are near-white (OKLCH lightness over 0.92) or in a banned family. */
export function screenshotShares(png) {
  const { width, height, bpp, pixels } = decodePng(png);
  let white = 0, banned = 0;
  const total = width * height;
  for (let i = 0; i < total; i++) {
    const [L, C, hue] = oklch([pixels[i * bpp], pixels[i * bpp + 1], pixels[i * bpp + 2]]);
    if (L > 0.92) white++;
    if (C > 0.06 && (hue >= 300 || hue < 75 || (hue < 105 && L < 0.6))) banned++;
  }
  return { nearWhite: 100 * white / total, banned: 100 * banned / total };
}

/** Saturated pixel share (HSV S > 0.45 and V > 0.45) and 12 hue bins of 30 degrees (bin 0 = 345-15 deg). */
export function saturatedShare(png) {
  const { width, height, bpp, pixels } = decodePng(png);
  let saturated = 0;
  const counts = new Uint32Array(12);
  const total = width * height;
  for (let i = 0; i < total; i++) {
    const [h, s, v] = rgbToHsv(pixels[i * bpp], pixels[i * bpp + 1], pixels[i * bpp + 2]);
    if (s > 0.45 && v > 0.45) {
      saturated++;
      counts[Math.floor(((h + 15) % 360) / 30)]++;
    }
  }
  return {
    share: 100 * saturated / total,
    bins: Array.from(counts, count => 100 * count / total),
  };
}
