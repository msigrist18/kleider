// Backup: alles in einer Datei, verschlüsselt mit deinem Passwort.
// AES-GCM 256, Schlüssel aus dem Passwort mit PBKDF2 (SHA-256, 310'000 Runden).
// Aufbau: Kopfzeile (JSON) + Zeilenumbruch + verschlüsselte Daten. Bilder liegen als Bytes drin, nicht als Text.

import * as db from './db.js';

const ITER = 310000;
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const u8 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function schluesselAus(passwort, salz, iter) {
  const basis = await crypto.subtle.importKey('raw', enc.encode(passwort), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salz, iterations: iter, hash: 'SHA-256' }, basis, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function backupBauen(passwort) {
  const daten = {};
  for (const s of db.STORES) if (s !== 'bilder') daten[s] = await db.getAll(s);
  const bilder = await db.getAll('bilder');
  const bytes = await Promise.all(bilder.map(async (b) => new Uint8Array(await b.blob.arrayBuffer())));
  daten.bilder = bilder.map((b, i) => ({ id: b.id, frei: b.frei, typ: b.blob.type, laenge: bytes[i].length }));
  const kopf = enc.encode(JSON.stringify(daten));
  const klar = new Uint8Array(4 + kopf.length + bytes.reduce((n, b) => n + b.length, 0));
  new DataView(klar.buffer).setUint32(0, kopf.length);
  klar.set(kopf, 4);
  let p = 4 + kopf.length;
  for (const b of bytes) { klar.set(b, p); p += b.length; }
  const salz = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const geheim = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await schluesselAus(passwort, salz, ITER), klar);
  const zeile = JSON.stringify({ app: 'kleider', v: 1, iter: ITER, salz: b64(salz), iv: b64(iv) }) + '\n';
  return new Blob([zeile, geheim], { type: 'application/octet-stream' });
}

export async function backupLesen(datei, passwort) {
  const alles = new Uint8Array(await datei.arrayBuffer());
  const ende = alles.subarray(0, 1000).indexOf(10);
  let kopf = null;
  try { kopf = JSON.parse(dec.decode(alles.subarray(0, ende))); } catch (e) { /* unten */ }
  if (!kopf || kopf.app !== 'kleider') throw new Error('Das ist keine Backup-Datei dieser App.');
  let klar;
  try {
    klar = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(kopf.iv) }, await schluesselAus(passwort, u8(kopf.salz), kopf.iter), alles.subarray(ende + 1)));
  } catch (e) { throw new Error('Falsches Passwort oder beschädigte Datei.'); }
  const n = new DataView(klar.buffer).getUint32(0);
  const daten = JSON.parse(dec.decode(klar.subarray(4, 4 + n)));
  let p = 4 + n;
  daten.bilder = daten.bilder.map((b) => { const blob = new Blob([klar.slice(p, p + b.laenge)], { type: b.typ }); p += b.laenge; return { id: b.id, frei: b.frei, blob }; });
  return daten;
}

export async function backupEinspielen(daten) {
  await db.batch(db.STORES.flatMap((s) => [{ store: s, type: 'clear' }, ...(daten[s] || []).map((value) => ({ store: s, type: 'put', value }))]));
}

// Auf dem iPhone über «Teilen» (Dateien, iCloud), sonst als Download
export async function abgeben(blob, name) {
  const datei = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [datei] }) && /iPhone|iPad|Android/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [datei] }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}
