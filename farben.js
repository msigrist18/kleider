// Farben rechnen und benennen. Reine Funktionen ohne DOM (in Node testbar).

import { WADA } from './wada.js';

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
  const h = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return ('#' + h(r) + h(g) + h(b)).toUpperCase();
}

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

export function rgbToLab(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = f((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047);
  const y = f(0.2126729 * R + 0.7151522 * G + 0.072175 * B);
  const z = f((0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export const hexToLab = (hex) => rgbToLab(...hexToRgb(hex));
export const chroma = (lab) => Math.hypot(lab[1], lab[2]);
export const ton = (lab) => (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360;

// Farbabstand CIEDE2000: 0 = gleich, ab etwa 10 deutlich verschieden
export function abstand(p, q) {
  const rad = Math.PI / 180;
  const [L1, a1, b1] = p, [L2, a2, b2] = q;
  const Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const A1 = a1 * (1 + G), A2 = a2 * (1 + G);
  const C1 = Math.hypot(A1, b1), C2 = Math.hypot(A2, b2);
  const h = (a, b) => (a === 0 && b === 0 ? 0 : (Math.atan2(b, a) / rad + 360) % 360);
  const h1 = h(A1, b1), h2 = h(A2, b2);
  let dh = h2 - h1;
  if (C1 * C2 === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh / 2 * rad);
  const Lm = (L1 + L2) / 2, CM = (C1 + C2) / 2;
  let hm = h1 + h2;
  if (C1 * C2 !== 0) hm = Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : (h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2);
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const SL = 1 + 0.015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2);
  const SC = 1 + 0.045 * CM, SH = 1 + 0.015 * CM * T;
  const RT = -2 * Math.sqrt(CM ** 7 / (CM ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
}

// Farbnamen, wie man sie im Alltag sagt
export const PALETTE = [
  ['Weiss', '#F7F7F5'], ['Crème', '#F2E8CB'], ['Beige', '#D8C7A6'], ['Hellgrau', '#C3C6C8'], ['Grau', '#8B8F93'], ['Dunkelgrau', '#4A4D51'], ['Schwarz', '#17181A'],
  ['Hellblau', '#A9C3DE'], ['Jeansblau', '#5A7CA3'], ['Blau', '#2F66A8'], ['Dunkelblau', '#1B2F4B'],
  ['Türkis', '#4FB8B5'], ['Petrol', '#0E7C86'], ['Mint', '#B5DECC'], ['Salbei', '#9CAF94'], ['Hellgrün', '#A6C66B'], ['Khaki', '#B4B488'], ['Grün', '#3E8048'], ['Dunkelgrün', '#1C4A3B'], ['Oliv', '#656B38'],
  ['Gelb', '#F6D743'], ['Senf', '#C99A2E'], ['Orange', '#EE7F2D'], ['Apricot', '#F4BC8E'], ['Karamell', '#D0A070'], ['Cognac', '#B0692F'], ['Braun', '#73472B'], ['Dunkelbraun', '#453023'],
  ['Hellorange', '#F4A65A'], ['Lachs', '#F2898E'], ['Rosa', '#F3C1CB'], ['Altrosa', '#C98F93'], ['Koralle', '#E8766A'], ['Rot', '#C4262E'], ['Rostrot', '#9C4530'], ['Weinrot', '#6E1F2F'], ['Pink', '#D9437F'],
  ['Flieder', '#B79CCB'], ['Violett', '#6A4C93'], ['Aubergine', '#4A2443'],
].map(([name, hex]) => ({ name, hex, lab: hexToLab(hex) }));

const cacheName = new Map();
export function farbname(hex) {
  if (!cacheName.has(hex)) {
    const lab = hexToLab(hex);
    cacheName.set(hex, PALETTE.map((p) => [abstand(lab, p.lab), p.name]).sort((a, b) => a[0] - b[0])[0][1]);
  }
  return cacheName.get(hex);
}

// Joker passen immer: Weiss, Schwarz, Grau, Beige, Crème (Jeansstoff kommt in outfits.js dazu)
export function istJoker(hex) {
  const lab = hexToLab(hex), C = chroma(lab), h = ton(lab);
  if (C < 7) return true;
  if (lab[0] < 13 && C < 10) return true;
  return lab[0] >= 60 && C < 30 && h >= 62 && h <= 101;
}

export function jokerName(hex) {
  const n = farbname(hex);
  return /grau/i.test(n) ? 'Grau' : ['Weiss', 'Crème', 'Beige', 'Schwarz'].includes(n) ? n : hexToLab(hex)[0] > 60 ? 'Beige' : 'Schwarz';
}

// Farben, die sie nie tragen will: gilt nur für Vorschläge neuer Teile
const BEREICH = {
  Gelb: (L, C, h) => (h >= 66 && h <= 114 && C > 38 && L > 70) || (h >= 82 && h <= 114 && C > 28 && L > 88),
  Knallrot: (L, C, h) => (h >= 8 && h <= 48 && C > 56 && L > 36 && L < 64) || (h >= 5 && h <= 34 && C > 42 && L > 37 && L < 50),
  Orange: (L, C, h) => h > 42 && h < 72 && C > 50 && L > 52,
};
const GRUPPE = { Gelb: ['Gelb'], Knallrot: ['Rot'], Senf: ['Senf'], Weinrot: ['Weinrot'], Pink: ['Pink'], Rosa: ['Rosa', 'Altrosa'], Koralle: ['Koralle'], Violett: ['Violett', 'Flieder', 'Aubergine'], Hellgrün: ['Hellgrün'], Türkis: ['Türkis'] };
export const NIE_AUSWAHL = ['Gelb', 'Knallrot', 'Orange', 'Koralle', 'Pink', 'Rosa', 'Weinrot', 'Violett', 'Senf', 'Hellgrün', 'Türkis'];

export function istGesperrt(hex, nie = []) {
  const lab = hexToLab(hex), C = chroma(lab), h = ton(lab), n = farbname(hex);
  return nie.some((x) => (BEREICH[x] && BEREICH[x](lab[0], C, h)) || (GRUPPE[x] || []).includes(n));
}

// ---------- Wada ----------

export const W = WADA.map(([name, hex, nr]) => ({ name, hex, nr, lab: hexToLab(hex) }));
export const KOMBI = new Map();
W.forEach((w, i) => w.nr.forEach((n) => { if (!KOMBI.has(n)) KOMBI.set(n, []); KOMBI.get(n).push(i); }));

export const NAH = 9; // so weit darf eine echte Farbe von der Wada-Farbe entfernt sein
const cacheNah = new Map();
export function wadaNah(hex) {
  if (!cacheNah.has(hex)) {
    const lab = hexToLab(hex);
    cacheNah.set(hex, W.map((w, i) => ({ i, d: abstand(lab, w.lab) })).filter((x) => x.d <= NAH).sort((a, b) => a.d - b.d).slice(0, 5));
  }
  return cacheNah.get(hex);
}

// Kleinste Wada-Kombination, in der alle Farben vorkommen (jede als eigene Farbe)
export function wadaKombi(hexe) {
  const nah = hexe.map(wadaNah);
  if (nah.some((n) => !n.length)) return null;
  let best = null;
  const gehe = (k, gewaehlt, nummern, d) => {
    if (best && d >= best.wert) return;
    if (k === nah.length) {
      const nr = nummern.slice().sort((a, b) => KOMBI.get(a).length - KOMBI.get(b).length || a - b)[0];
      const farben = KOMBI.get(nr).map((i) => W[i].hex);
      const wert = d + 1.5 * (farben.length - hexe.length); // vollständige Kombinationen bevorzugen
      if (!best || wert < best.wert) best = { nr, d, wert, farben };
      return;
    }
    for (const x of nah[k]) {
      if (gewaehlt.includes(x.i)) continue;
      const rest = nummern ? nummern.filter((n) => W[x.i].nr.includes(n)) : W[x.i].nr;
      if (rest.length) gehe(k + 1, [...gewaehlt, x.i], rest, d + x.d);
    }
  };
  gehe(0, [], null, 0);
  return best;
}

// Licht verfälscht Fotos: Weiss im Schatten wirkt hellblau, bei Lampenlicht gelblich.
// Darum schlägt die App nach dem Foto mehrere mögliche Farben vor.
export function vermutungen(hex) {
  const lab = hexToLab(hex), C = chroma(lab), h = ton(lab);
  const nah = PALETTE.map((p) => [abstand(lab, p.lab), p]).sort((a, b) => a[0] - b[0]);
  const namen = [nah[0][1].name];
  const dazu = (...x) => x.forEach((n) => { if (!namen.includes(n)) namen.push(n); });
  if (lab[0] > 52 && C < 32 && h > 200 && h < 320) dazu('Weiss', 'Hellgrau');
  else if (lab[0] > 60 && C < 30 && h > 40 && h < 110) dazu('Weiss', 'Crème', 'Beige');
  else if (lab[0] > 58 && C < 9) dazu('Weiss', 'Hellgrau');
  if (lab[0] < 32 && C < 28) dazu('Schwarz', 'Dunkelblau');
  dazu(...nah.slice(1, 5).map((x) => x[1].name));
  return namen.slice(0, 4).map((n) => PALETTE.find((p) => p.name === n));
}
