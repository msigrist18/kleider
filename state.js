// Zustand der App und Speichern. Bilder liegen getrennt von den Angaben zum Teil.

import * as db from './db.js';

export const VERSION = '1.0.0'; // gleich wie in sw.js

export const S = {
  geladen: false,
  tab: 'heute',
  teile: [], getragen: [], wunsch: [],
  bilder: new Map(), // id → { url, frei }
  settings: {},
  heute: { modus: 'vorschlag', gefuehl: 'Gemischt', anlass: 'Lässig', i: 0, fest: null, p: 0, idee: null, jacke: null },
  schrank: { filter: 'Alle', ansicht: 'Teile' },
  ideen: { f: 0 },
  neu: null,
};

const STANDARD = { nie: ['Gelb', 'Knallrot'], saison: 'Automatisch', sperre: 14 };
export const hooks = { render: () => {} };

export function heute() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const teilVon = (id) => S.teile.find((t) => t.id === id);

export async function load() {
  const [teile, bilder, getragen, wunsch, settings] = await Promise.all([db.getAll('teile'), db.getAll('bilder'), db.getAll('getragen'), db.getAll('wunsch'), db.loadSettings()]);
  for (const b of S.bilder.values()) URL.revokeObjectURL(b.url);
  S.bilder = new Map(bilder.map((b) => [b.id, { url: URL.createObjectURL(b.blob), frei: b.frei }]));
  S.teile = teile.sort((a, b) => (b.erstellt || '').localeCompare(a.erstellt || '') || (a.id < b.id ? -1 : 1));
  S.getragen = getragen.sort((a, b) => (a.datum < b.datum ? 1 : -1));
  S.wunsch = wunsch.sort((a, b) => (a.erstellt < b.erstellt ? 1 : -1));
  S.settings = { ...STANDARD, ...settings };
  S.geladen = true;
}

export async function setzen(patch) {
  Object.assign(S.settings, patch);
  await db.batch(Object.entries(patch).map(([key, value]) => ({ store: 'settings', type: 'put', value: { key, value } })));
}

function bildMerken(id, blob, frei) {
  if (S.bilder.has(id)) URL.revokeObjectURL(S.bilder.get(id).url);
  S.bilder.set(id, { url: URL.createObjectURL(blob), frei });
}

export async function speichereTeil(teil, bild) {
  const ops = [{ store: 'teile', type: 'put', value: teil }];
  if (bild) ops.push({ store: 'bilder', type: 'put', value: { id: teil.id, blob: bild.blob, frei: bild.frei } });
  await db.batch(ops);
  if (bild) bildMerken(teil.id, bild.blob, bild.frei);
  const i = S.teile.findIndex((t) => t.id === teil.id);
  if (i >= 0) S.teile[i] = teil; else S.teile.unshift(teil);
}

export async function loescheTeile(ids) {
  await db.batch(ids.flatMap((id) => [{ store: 'teile', type: 'del', key: id }, { store: 'bilder', type: 'del', key: id }]));
  for (const id of ids) if (S.bilder.has(id)) { URL.revokeObjectURL(S.bilder.get(id).url); S.bilder.delete(id); }
  S.teile = S.teile.filter((t) => !ids.includes(t.id));
  if (ids.includes(S.heute.fest)) S.heute.fest = null;
}

export async function speichereGetragen(eintrag, blob) {
  const ops = [{ store: 'getragen', type: 'put', value: eintrag }];
  if (blob) ops.push({ store: 'bilder', type: 'put', value: { id: 'g-' + eintrag.id, blob, frei: false } });
  await db.batch(ops);
  if (blob) bildMerken('g-' + eintrag.id, blob, false);
  S.getragen = [eintrag, ...S.getragen.filter((g) => g.id !== eintrag.id)].sort((a, b) => (a.datum < b.datum ? 1 : -1));
}

export async function loescheGetragen(id) {
  await db.batch([{ store: 'getragen', type: 'del', key: id }, { store: 'bilder', type: 'del', key: 'g-' + id }]);
  if (S.bilder.has('g-' + id)) { URL.revokeObjectURL(S.bilder.get('g-' + id).url); S.bilder.delete('g-' + id); }
  S.getragen = S.getragen.filter((g) => g.id !== id);
}

export async function wuenschen(x) {
  const w = { ...x, id: neueId(), erstellt: new Date().toISOString() };
  await db.put('wunsch', w);
  S.wunsch.unshift(w);
}
export async function wunschWeg(id) {
  await db.del('wunsch', id);
  S.wunsch = S.wunsch.filter((w) => w.id !== id);
}
