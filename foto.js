// Fotos: verkleinern, Hintergrund entfernen, Farbe lesen. Alles passiert auf dem Gerät.

import { rgbToLab, rgbToHex } from './farben.js';

const MAX_BILD = 900;  // Fotos mit Hintergrund und Fotos von ihr
const MAX_FREI = 640;  // freigestellte Teile (PNG)
const MASKE = 340;     // Auflösung, in der das Teil gesucht wird

async function lade(datei) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(datei, { imageOrientation: 'from-image' }); } catch (e) { /* unten weiter */ }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(datei);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Dieses Bild lässt sich nicht öffnen. Nimm ein anderes Foto.')); };
    img.src = url;
  });
}

function leinwand(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export async function oeffne(datei) {
  const img = await lade(datei);
  const s = Math.min(1, MAX_BILD / Math.max(img.width, img.height));
  const c = leinwand(Math.max(1, Math.round(img.width * s)), Math.max(1, Math.round(img.height * s)));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  if (img.close) img.close();
  return ctx.getImageData(0, 0, c.width, c.height);
}

// ---------- Rechnen mit Pixeln ----------

function verkleinere(bild, max) {
  const s = Math.min(1, max / Math.max(bild.width, bild.height));
  const w = Math.max(1, Math.round(bild.width * s)), h = Math.max(1, Math.round(bild.height * s));
  const lab = new Float32Array(w * h * 3), alpha = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y / s), y1 = Math.max(y0 + 1, Math.min(bild.height, Math.floor((y + 1) / s)));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x / s), x1 = Math.max(x0 + 1, Math.min(bild.width, Math.floor((x + 1) / s)));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
        const i = (yy * bild.width + xx) * 4;
        r += bild.data[i]; g += bild.data[i + 1]; b += bild.data[i + 2]; a += bild.data[i + 3]; n++;
      }
      const k = y * w + x;
      lab.set(rgbToLab(r / n, g / n, b / n), k * 3);
      alpha[k] = a / n;
    }
  }
  return { w, h, lab, alpha };
}

// Gruppiert Farben (k-means). Helligkeit zählt weniger, damit Schatten nicht stören.
function gruppen(lab, idx, k, wl) {
  if (!idx.length) return [];
  const mitten = [idx[0]].map((i) => [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]]);
  const d2 = (i, m) => (wl * (lab[i * 3] - m[0])) ** 2 + (lab[i * 3 + 1] - m[1]) ** 2 + (lab[i * 3 + 2] - m[2]) ** 2;
  while (mitten.length < k) {
    let weit = idx[0], bd = -1;
    for (const i of idx) { const d = Math.min(...mitten.map((m) => d2(i, m))); if (d > bd) { bd = d; weit = i; } }
    if (bd < 9) break;
    mitten.push([lab[weit * 3], lab[weit * 3 + 1], lab[weit * 3 + 2]]);
  }
  let zahl = [];
  const zu = new Uint8Array(idx.length);
  for (let runde = 0; runde < 10; runde++) {
    const s = mitten.map(() => [0, 0, 0, 0]);
    idx.forEach((i, n) => {
      let b = 0, bd = Infinity;
      mitten.forEach((m, j) => { const d = d2(i, m); if (d < bd) { bd = d; b = j; } });
      zu[n] = b; s[b][0] += lab[i * 3]; s[b][1] += lab[i * 3 + 1]; s[b][2] += lab[i * 3 + 2]; s[b][3]++;
    });
    s.forEach((x, j) => { if (x[3]) mitten[j] = [x[0] / x[3], x[1] / x[3], x[2] / x[3]]; });
    zahl = s.map((x) => x[3]);
  }
  return mitten.map((m, j) => ({ lab: m, n: zahl[j], anteil: zahl[j] / idx.length, j })).filter((g) => g.n).map((g) => ({ ...g, zu })).sort((a, b) => b.n - a.n);
}

// Sucht das Kleidungsstück auf einem ruhigen Untergrund. staerke 1 (vorsichtig) bis 5 (kräftig).
export function freistellen(bild, staerke = 3) {
  const k = verkleinere(bild, MASKE);
  const { w, h, lab, alpha } = k;
  const N = w * h;
  let maske = new Uint8Array(N);

  let durchsichtig = 0;
  for (let i = 0; i < N; i++) if (alpha[i] < 128) durchsichtig++;
  if (durchsichtig > N * 0.04) { // schon freigestellt (zum Beispiel vom iPhone)
    for (let i = 0; i < N; i++) maske[i] = alpha[i] >= 128 ? 1 : 0;
    return { ok: true, fertig: true, maske, w, h };
  }

  const rand = [];
  const b = Math.max(2, Math.round(Math.min(w, h) * 0.025));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < b || y < b || x >= w - b || y >= h - b) rand.push(y * w + x);
  const hint = gruppen(lab, rand, 4, 0.6).filter((g) => g.anteil > 0.06);
  // Wie bunt ist der Rand? Ein ruhiger Untergrund hat fast nur eine Farbe.
  const mitte = [0, 1, 2].map((c) => hint.reduce((n, g) => n + g.lab[c] * g.n, 0) / Math.max(1, hint.reduce((n, g) => n + g.n, 0)));
  const unruhe = rand.reduce((n, i) => n + Math.hypot(0.6 * (lab[i * 3] - mitte[0]), lab[i * 3 + 1] - mitte[1], lab[i * 3 + 2] - mitte[2]), 0) / rand.length;
  const tol = [0, 7, 10, 13.5, 18, 24][staerke];
  const dist = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let m = Infinity;
    for (const g of hint) m = Math.min(m, Math.hypot(0.6 * (lab[i * 3] - g.lab[0]), lab[i * 3 + 1] - g.lab[1], lab[i * 3 + 2] - g.lab[2]));
    dist[i] = m;
  }
  const kante = (i, j) => Math.hypot(lab[i * 3] - lab[j * 3], lab[i * 3 + 1] - lab[j * 3 + 1], lab[i * 3 + 2] - lab[j * 3 + 2]);
  const weg = new Uint8Array(N);
  const stapel = [];
  for (const i of rand) if (dist[i] < tol * 1.3 && !weg[i]) { weg[i] = 1; stapel.push(i); }
  while (stapel.length) {
    const i = stapel.pop(), x = i % w, y = (i / w) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
      if (j < 0 || weg[j]) continue;
      const d = dist[j];
      if (d < tol || (d < tol * 1.8 && kante(i, j) < 2.6)) { weg[j] = 1; stapel.push(j); }
    }
  }
  for (let i = 0; i < N; i++) maske[i] = weg[i] ? 0 : 1;

  // feine Reste weg (öffnen), dann nur die grossen Flächen behalten
  const schritt = (m, voll) => {
    const o = new Uint8Array(N);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && m[yy * w + xx]) n++;
      }
      o[i] = voll ? (n >= 8 ? 1 : 0) : (n >= 1 ? 1 : 0);
    }
    return o;
  };
  maske = schritt(schritt(maske, true), false);
  maske = schritt(maske, true); // Saum des Untergrunds wegnehmen
  const teil = new Int32Array(N).fill(-1), gross = [];
  for (let s = 0; s < N; s++) {
    if (!maske[s] || teil[s] >= 0) continue;
    const nr = gross.length; let n = 0;
    const st = [s]; teil[s] = nr;
    while (st.length) {
      const i = st.pop(), x = i % w; n++;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && maske[j] && teil[j] < 0) { teil[j] = nr; st.push(j); }
    }
    gross.push(n);
  }
  const max = Math.max(0, ...gross);
  let flaeche = 0, amRand = 0;
  for (let i = 0; i < N; i++) { maske[i] = maske[i] && gross[teil[i]] >= max * 0.12 ? 1 : 0; flaeche += maske[i]; }
  for (const i of rand) amRand += maske[i];
  const anteil = flaeche / N;
  const ok = anteil > 0.06 && anteil < 0.86 && amRand / rand.length < 0.22 && unruhe < 13;
  return { ok, fertig: false, maske, w, h, anteil, unruhe, amRand: amRand / rand.length };
}

const labZuHex = (lab) => {
  const y = (lab[0] + 16) / 116, x = lab[1] / 500 + y, z = y - lab[2] / 200;
  const g = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
  const X = g(x) * 0.95047, Y = g(y), Z = g(z) * 1.08883;
  const s = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  return rgbToHex([s(3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z), s(-0.969266 * X + 1.8760108 * Y + 0.041556 * Z), s(0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z)]);
};

// Liest Hauptfarbe, allfällige zweite Farbe und ob es gestreift aussieht
export function leseFarben(bild, frei) {
  const k = verkleinere(bild, MASKE);
  const idx = [];
  if (frei && frei.ok) {
    for (let i = 0; i < k.w * k.h; i++) if (frei.maske[i]) idx.push(i);
  } else { // ohne Freistellen zählt die Bildmitte
    for (let y = Math.round(k.h * 0.3); y < k.h * 0.7; y++) for (let x = Math.round(k.w * 0.3); x < k.w * 0.7; x++) idx.push(y * k.w + x);
  }
  if (!idx.length) return { farben: ['#8B8F93'], gestreift: false };
  // Falten: die dunkelsten und hellsten Stellen weglassen
  const L = idx.map((i) => k.lab[i * 3]).sort((a, b) => a - b);
  const lo = L[Math.floor(L.length * 0.12)], hi = L[Math.floor(L.length * 0.97)];
  const kern = idx.filter((i) => k.lab[i * 3] >= lo && k.lab[i * 3] <= hi);
  const g = gruppen(k.lab, kern, 3, 0.8);
  const median = (gr) => { // hellere Hälfte der Gruppe: näher an der echten Farbe als der Schatten
    const m = []; kern.forEach((i, n) => { if (gr.zu[n] === gr.j) m.push(i); });
    m.sort((a, b) => k.lab[b * 3] - k.lab[a * 3]);
    const t = m.slice(Math.floor(m.length * 0.1), Math.max(1, Math.floor(m.length * 0.6)));
    return [0, 1, 2].map((c) => t.reduce((s, i) => s + k.lab[i * 3 + c], 0) / t.length);
  };
  const haupt = median(g[0]);
  const zweite = g.slice(1).find((x) => x.anteil > 0.14 && Math.hypot(x.lab[0] - g[0].lab[0], x.lab[1] - g[0].lab[1], x.lab[2] - g[0].lab[2]) > 24);
  // Streifen: von oben nach unten wechselt hell und dunkel viele Male
  let gestreift = false;
  if (zweite) {
    const inMaske = new Uint8Array(k.w * k.h); idx.forEach((i) => { inMaske[i] = 1; });
    const mitte = (haupt[0] + zweite.lab[0]) / 2, spalten = [];
    for (let x = 0; x < k.w; x += 3) {
      let wechsel = 0, letzte = -1, laenge = 0;
      for (let y = 0; y < k.h; y++) {
        const i = y * k.w + x; if (!inMaske[i]) continue;
        laenge++;
        const v = k.lab[i * 3] > mitte + 3 ? 1 : k.lab[i * 3] < mitte - 3 ? 0 : letzte;
        if (letzte >= 0 && v !== letzte) wechsel++;
        letzte = v;
      }
      if (laenge > k.h * 0.2) spalten.push(wechsel);
    }
    spalten.sort((a, b) => a - b);
    gestreift = spalten.length > 5 && spalten[spalten.length >> 1] >= 8;
  }
  return { farben: [labZuHex(haupt), ...(zweite ? [labZuHex(median(zweite))] : [])], gestreift };
}

// Farbe an einer angetippten Stelle (x, y von 0 bis 1)
export function farbeBei(bild, x, y) {
  const r = Math.max(3, Math.round(Math.min(bild.width, bild.height) * 0.02));
  const cx = Math.round(x * (bild.width - 1)), cy = Math.round(y * (bild.height - 1));
  const kan = [[], [], []];
  for (let yy = Math.max(0, cy - r); yy <= Math.min(bild.height - 1, cy + r); yy++) for (let xx = Math.max(0, cx - r); xx <= Math.min(bild.width - 1, cx + r); xx++) {
    const i = (yy * bild.width + xx) * 4;
    if (bild.data[i + 3] < 128) continue;
    for (let c = 0; c < 3; c++) kan[c].push(bild.data[i + c]);
  }
  if (!kan[0].length) return null;
  return kan.map((l) => l.sort((a, b) => a - b)[l.length >> 1]);
}

// Licht korrigieren: rgb ist in Wirklichkeit weiss (oder die angegebene Zielfarbe)
export function weissAbgleich(bild, rgb, soll = null) {
  const ziel = Math.max(236, ...rgb);
  const f = rgb.map((v, c) => Math.min(3, (soll ? soll[c] : ziel) / Math.max(20, v)));
  const out = new ImageData(new Uint8ClampedArray(bild.data), bild.width, bild.height);
  for (let i = 0; i < out.data.length; i += 4) for (let c = 0; c < 3; c++) out.data[i + c] = bild.data[i + c] * f[c];
  return out;
}

const alsBlob = (c, typ, q) => new Promise((ok, nein) => c.toBlob((b) => (b ? ok(b) : nein(new Error('Das Bild konnte nicht gespeichert werden.'))), typ, q));

// Fertiges Bild zum Speichern: freigestellt als PNG, sonst als JPEG
export async function fertigesBild(bild, frei) {
  const voll = leinwand(bild.width, bild.height);
  const vctx = voll.getContext('2d');
  if (!frei || !frei.ok) {
    vctx.putImageData(bild, 0, 0);
    return { blob: await alsBlob(voll, 'image/jpeg', 0.82), frei: false, w: bild.width, h: bild.height };
  }
  // Maske weich vergrössern
  const mk = leinwand(frei.w, frei.h), mctx = mk.getContext('2d'), md = mctx.createImageData(frei.w, frei.h);
  let x0 = frei.w, y0 = frei.h, x1 = 0, y1 = 0;
  for (let y = 0; y < frei.h; y++) for (let x = 0; x < frei.w; x++) {
    const i = y * frei.w + x;
    if (frei.maske[i]) { md.data[i * 4 + 3] = 255; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  }
  mctx.putImageData(md, 0, 0);
  const gm = leinwand(bild.width, bild.height), gctx = gm.getContext('2d', { willReadFrequently: true });
  gctx.imageSmoothingQuality = 'high';
  gctx.drawImage(mk, 0, 0, bild.width, bild.height);
  const a = gctx.getImageData(0, 0, bild.width, bild.height).data;
  const neu = new ImageData(new Uint8ClampedArray(bild.data), bild.width, bild.height);
  for (let i = 3; i < neu.data.length; i += 4) neu.data[i] = Math.min(neu.data[i], Math.max(0, Math.min(255, (a[i] - 120) * 2.2 + 90)));
  vctx.putImageData(neu, 0, 0);
  const s = bild.width / frei.w, rand = 3;
  const bx = Math.max(0, Math.floor(x0 * s - rand)), by = Math.max(0, Math.floor(y0 * s - rand));
  const bw = Math.min(bild.width - bx, Math.ceil((x1 - x0 + 1) * s + 2 * rand)), bh = Math.min(bild.height - by, Math.ceil((y1 - y0 + 1) * s + 2 * rand));
  const z = Math.min(1, MAX_FREI / Math.max(bw, bh));
  const aus = leinwand(Math.max(1, Math.round(bw * z)), Math.max(1, Math.round(bh * z)));
  const actx = aus.getContext('2d');
  actx.imageSmoothingQuality = 'high';
  actx.drawImage(voll, bx, by, bw, bh, 0, 0, aus.width, aus.height);
  return { blob: await alsBlob(aus, 'image/png'), frei: true, w: aus.width, h: aus.height };
}

// Foto von ihr im Outfit: nur verkleinern
export async function fotoKlein(datei) {
  const bild = await oeffne(datei);
  const c = leinwand(bild.width, bild.height);
  c.getContext('2d').putImageData(bild, 0, 0);
  return alsBlob(c, 'image/jpeg', 0.82);
}

export function drehen(bild) { // 90 Grad nach rechts
  const { width: w, height: h } = bild;
  const out = new ImageData(h, w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, j = (x * h + (h - 1 - y)) * 4;
    out.data[j] = bild.data[i]; out.data[j + 1] = bild.data[i + 1]; out.data[j + 2] = bild.data[i + 2]; out.data[j + 3] = bild.data[i + 3];
  }
  return out;
}
