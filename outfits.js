// Outfit-Logik: was passt zusammen, was schlägt die App vor. Reine Funktionen ohne DOM (in Node testbar).
//
// Ein Teil: { id, art, sitz, anlass: [], stoff, saison, farben: [hex, hex?], name? }
//   art: Oberteil | Hose | Rock | Kleid | Jacke · sitz: Eng | Mittel | Locker · anlass: Lässig, Schön
//   stoff: Einfarbig | Jeans | Gestreift | Gemustert · saison: Sommer | Winter | Immer

import { W, KOMBI, istJoker, jokerName, wadaKombi, wadaNah, farbname, istGesperrt, hexToLab, abstand, chroma } from './farben.js';

export const ARTEN = ['Oberteil', 'Hose', 'Rock', 'Kleid', 'Jacke'];
export const SITZE = ['Eng', 'Mittel', 'Locker'];
export const ANLAESSE = ['Lässig', 'Schön'];
export const STOFFE = ['Einfarbig', 'Jeans', 'Gestreift', 'Gemustert'];
export const SAISONS = ['Sommer', 'Winter', 'Immer'];
export const GEFUEHLE = ['Enger', 'Gemischt', 'Locker'];

export const istUnten = (t) => t.art === 'Hose' || t.art === 'Rock';
export const istOben = (t) => t.art === 'Oberteil';

const ENDUNG = { Oberteil: 'es', Hose: 'e', Rock: 'er', Kleid: 'es', Jacke: 'e' };
const musterwort = (art, stoff) => (stoff === 'Gestreift' || stoff === 'Gemustert' ? stoff + ENDUNG[art] + ' ' : '');

export function teilName(t) {
  if (t.name) return t.name;
  const bunt = t.farben.find((h) => !istJoker(h)) || t.farben[t.farben.length - 1];
  const f = farbname(musterig(t) ? bunt : t.farben[0]);
  if (t.stoff === 'Jeans') return `${t.art === 'Hose' ? 'Jeans' : t.art + ' aus Jeans'} in ${f === 'Jeansblau' ? 'Blau' : f}`;
  return `${musterwort(t.art, t.stoff)}${t.art} in ${f}`;
}
export const klein = (name) => name.replace(/^(Gestreift|Gemustert)/, (x) => x.toLowerCase());

export function saisonHeute(datum, wahl = 'Automatisch') {
  if (wahl === 'Sommer' || wahl === 'Winter') return wahl;
  const m = Number(datum.slice(5, 7));
  return m >= 4 && m <= 9 ? 'Sommer' : 'Winter';
}
export const passtSaison = (t, saison) => t.saison === 'Immer' || t.saison === saison;

// ---------- Farben zweier Teile ----------

const bunteFarben = (t) => (t.stoff === 'Jeans' ? [] : t.farben.filter((h) => !istJoker(h)));
export const istJokerTeil = (t) => bunteFarben(t).length === 0;
export const jokerVon = (t) => (t.stoff === 'Jeans' ? 'Jeans' : jokerName(t.farben[0]));
const musterig = (t) => t.stoff === 'Gestreift' || t.stoff === 'Gemustert';

function besteWada(teile) {
  let best = null;
  const gehe = (k, farben) => {
    if (k === teile.length) {
      const r = wadaKombi(farben);
      if (r && (!best || r.wert < best.wert)) best = { ...r, eigene: farben };
      return;
    }
    // Bei bunten Mustern zählt die bunte Farbe, sonst die Hauptfarbe
    const bunt = bunteFarben(teile[k]);
    for (const h of bunt.length ? bunt : [teile[k].farben[0]]) gehe(k + 1, [...farben, h]);
  };
  gehe(0, []);
  return best;
}

// Passt a zu b? { art: 'wada', nr, … } | { art: 'joker', name } | null
export function paar(a, b) {
  if (musterig(a) && musterig(b)) return null; // nie gestreift mit gestreift
  const w = besteWada([a, b]);
  if (w) return { art: 'wada', ...w };
  const ja = istJokerTeil(a), jb = istJokerTeil(b);
  if (!ja && !jb) return null;
  const rang = ['Weiss', 'Schwarz', 'Jeans', 'Crème', 'Beige', 'Grau'];
  const namen = [ja && jokerVon(a), jb && jokerVon(b)].filter(Boolean).sort((x, y) => rang.indexOf(x) - rang.indexOf(y));
  return { art: 'joker', name: namen[0], beide: ja && jb };
}

export const regelText = (r) => (!r ? '' : r.art === 'wada' ? `Wada ${r.nr}` : `Joker ${r.name}`);

// ---------- Passform und Bewertung ----------

const stufe = { Eng: 0, Mittel: 1, Locker: 2 };
export function gefuehlVon(teile) {
  const zaehlt = teile.filter((t) => t.art !== 'Jacke');
  const s = zaehlt.reduce((n, t) => n + stufe[t.sitz], 0) / zaehlt.length;
  return s <= 0.5 ? 'Enger' : s >= 1.5 ? 'Locker' : 'Gemischt';
}

function zufall(text) { // gleichbleibend pro Tag und Outfit, 0 bis 1
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function tageZwischen(a, b) {
  return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
}

function punkte(o, u, r) {
  let p;
  if (r.art === 'wada') p = 98 - 1.6 * r.d;
  else {
    const dl = Math.abs(hexToLab(o.farben[0])[0] - hexToLab(u.farben[0])[0]);
    p = 50 + Math.min(18, dl * 0.35) + (r.beide ? 0 : 10); // Kontrast hell/dunkel, und etwas Farbe
    if (o.stoff === 'Jeans' && u.stoff === 'Jeans') p -= 25;
    if (dl < 8) p -= 8;
  }
  if (musterig(o) !== musterig(u)) p += 4;
  if (Math.abs(stufe[o.sitz] - stufe[u.sitz]) === 2) p += 5; // eng gleicht weit aus
  return p;
}

export const schluessel = (ids) => [...ids].sort().join('+');

// Passende Jacke zu einem Outfit. komplett = alle drei Farben in einer Wada-Kombination.
export function jackenZu(teile, jacken) {
  const out = [];
  for (const j of jacken) {
    const regeln = teile.map((t) => paar(j, t));
    if (regeln.some((r) => !r)) continue;
    if (!j.anlass.some((a) => teile.every((t) => t.anlass.includes(a)))) continue;
    const drei = teile.length === 2 ? besteWada([j, ...teile]) : regeln[0].art === 'wada' ? regeln[0] : null;
    out.push({ jacke: j, komplett: !!drei, nr: drei ? drei.nr : null, p: drei ? 40 - drei.d : regeln.filter((r) => r.art === 'wada').length * 10 });
  }
  return out.sort((a, b) => b.p - a.p || (a.jacke.id < b.jacke.id ? -1 : 1));
}

// Alle Vorschläge für heute, die besten zuerst
export function vorschlaege(teile, { gefuehl = null, anlass = null, datum, saison, getragen = [], sperre = 14 }) {
  const da = teile.filter((t) => passtSaison(t, saison) && (!anlass || t.anlass.includes(anlass)));
  const gesperrt = new Set(), zuletzt = new Map();
  for (const g of getragen) {
    const n = tageZwischen(g.datum, datum);
    if (n <= 0) continue;
    const kern = g.kern || g.teile;
    if (n < sperre) gesperrt.add(schluessel(kern));
    for (const id of kern) if (!zuletzt.has(id) || zuletzt.get(id) > n) zuletzt.set(id, n);
  }
  const muede = (t) => { // eben getragene Teile etwas nach hinten
    const n = zuletzt.get(t.id);
    if (n === undefined || n > 6) return 0;
    return (n <= 2 ? 22 : 9) * (t.stoff === 'Jeans' ? 0.4 : 1);
  };
  const liste = [];
  const dazu = (ids, eintrag, p) => {
    const k = schluessel(ids);
    if (gesperrt.has(k)) return;
    liste.push({ ...eintrag, kern: ids, p: p + zufall(datum + k) * 16 });
  };
  const oben = da.filter(istOben), unten = da.filter(istUnten);
  for (const o of oben) {
    for (const u of unten) {
      if (gefuehl && gefuehlVon([o, u]) !== gefuehl) continue;
      const r = paar(o, u);
      if (r) dazu([o.id, u.id], { oben: o, unten: u, kleid: null, regel: r }, punkte(o, u, r) - muede(o) - muede(u));
    }
  }
  for (const k of da.filter((t) => t.art === 'Kleid')) {
    if (gefuehl && gefuehlVon([k]) !== gefuehl) continue;
    dazu([k.id], { oben: null, unten: null, kleid: k, regel: null }, 72 - muede(k));
  }
  // Abwechslung: nicht dreimal hintereinander dasselbe Oberteil oder dieselbe Hose
  liste.sort((a, b) => b.p - a.p);
  const out = [], benutzt = new Map();
  while (liste.length) {
    let bi = 0, bp = -Infinity;
    for (let i = 0; i < liste.length; i++) {
      const p = liste[i].p - liste[i].kern.reduce((n, id) => n + (benutzt.get(id) || 0), 0);
      if (p > bp) { bp = p; bi = i; }
    }
    const x = liste.splice(bi, 1)[0];
    out.push(x);
    for (const [id, v] of benutzt) benutzt.set(id, v * 0.6);
    for (const id of x.kern) benutzt.set(id, (benutzt.get(id) || 0) + 24);
  }
  return out;
}

// Sie wählt ein Teil: was passt dazu?
export function partnerZu(teil, teile, saison) {
  const andere = teile.filter((t) => t.id !== teil.id && passtSaison(t, saison)
    && (teil.art === 'Kleid' ? t.art === 'Jacke' : istOben(teil) ? istUnten(t) : istOben(t))
    && t.anlass.some((a) => teil.anlass.includes(a)));
  return andere.map((t) => {
    const r = paar(teil, t);
    if (!r) return null;
    const [o, u] = istOben(t) ? [t, teil] : [teil, t];
    return { teil: t, regel: r, p: punkte(o, u, r) };
  }).filter(Boolean).sort((a, b) => b.p - a.p || (a.teil.id < b.teil.id ? -1 : 1));
}

// Warum gibt es keinen Vorschlag? Liefert einen konkreten Hinweis.
export function warumLeer(teile, { gefuehl, anlass, saison }) {
  const o = teile.filter(istOben), u = teile.filter(istUnten), k = teile.filter((t) => t.art === 'Kleid');
  if (!k.length && (!o.length || !u.length)) return !o.length && !u.length ? 'Nimm zuerst ein paar Oberteile und Hosen oder Röcke auf.' : !o.length ? 'Es fehlt noch ein Oberteil im Schrank.' : 'Es fehlt noch eine Hose oder ein Rock im Schrank.';
  const da = teile.filter((t) => passtSaison(t, saison));
  if (!da.some((t) => t.anlass.includes(anlass))) return `Im Schrank ist noch nichts, das du als «${anlass}» für den ${saison} markiert hast.`;
  return `Für «${gefuehl}» und «${anlass}» gibt es gerade nichts Neues. Probier ein anderes Gefühl.`;
}

// ---------- Ideen: Teile, die noch fehlen ----------

const gegenSitz = { Eng: 'Locker', Mittel: 'Mittel', Locker: 'Eng' };
const klar = (i) => { const C = chroma(W[i].lab); return C >= 9 && !istJoker(W[i].hex); };

function hatSchon(teile, art, hex) {
  const lab = hexToLab(hex);
  return teile.some((t) => (art === 'Unterteil' ? istUnten(t) : t.art === art) && t.stoff !== 'Jeans' && t.farben.some((h) => abstand(hexToLab(h), lab) < 11));
}

// Wada-Farben, die zu einem Teil passen: [{ i, nr, d }]
function wadaPartner(teil) {
  const out = new Map();
  const bunt = bunteFarben(teil);
  for (const h of bunt.length ? bunt : [teil.farben[0]]) {
    for (const n of wadaNah(h)) {
      for (const nr of W[n.i].nr) {
        const k = KOMBI.get(nr);
        for (const j of k) {
          if (j === n.i) continue;
          const d = n.d + 1.5 * (k.length - 2);
          if (!out.has(j) || out.get(j).d > d) out.set(j, { i: j, nr, d });
        }
      }
    }
  }
  return out;
}

// Bis zu drei Ideen zu einem gewählten Teil
export function ideenZu(teil, teile, nie = []) {
  const zielArt = teil.art === 'Kleid' ? 'Jacke' : istOben(teil) ? 'Unterteil' : 'Oberteil';
  const gleiche = teile.filter((t) => t.id !== teil.id && (zielArt === 'Unterteil' ? istOben(t) : zielArt === 'Oberteil' ? istUnten(t) : t.art === 'Kleid'));
  const mit = new Map(gleiche.map((t) => [t.id, wadaPartner(t)]));
  const nutzen = (i) => [...mit.values()].filter((m) => m.has(i)).length;
  let kand = [...wadaPartner(teil).values()].map((x) => ({ ...x, n: nutzen(x.i) }));
  const taugt = (x) => klar(x.i) && !istGesperrt(W[x.i].hex, nie) && !hatSchon(teile, zielArt, W[x.i].hex);
  kand = kand.filter(taugt);
  if (kand.length < 3 && istJokerTeil(teil)) { // Joker passen zu allem: Farben nehmen, die auch sonst nützen
    const da = new Set(kand.map((x) => x.i));
    W.forEach((w, i) => { const x = { i, nr: null, d: 9, n: nutzen(i) }; if (!da.has(i) && x.n && taugt(x)) kand.push(x); });
  }
  kand.sort((a, b) => (b.n * 2.2 - b.d) - (a.n * 2.2 - a.d) || a.i - b.i);
  const out = [];
  for (const x of kand) {
    const hex = W[x.i].hex, name = farbname(hex);
    if (out.some((o) => o.farbname === name || abstand(hexToLab(o.hex), hexToLab(hex)) < 14)) continue;
    const gestreift = zielArt === 'Oberteil' && !musterig(teil) && out.length % 2 === 0;
    const art = zielArt === 'Unterteil' ? (out.length % 2 ? 'Hose' : 'Rock') : zielArt;
    out.push({ art, hex, farbname: name, sitz: zielArt === 'Jacke' ? 'Mittel' : gegenSitz[teil.sitz], stoff: gestreift ? 'Gestreift' : 'Einfarbig', nr: x.nr, joker: x.nr ? null : jokerVon(teil) });
    if (out.length === 3) break;
  }
  return out;
}

export const ideeName = (x) => `${musterwort(x.art, x.stoff)}${x.art} in ${x.farbname}`;

export function ideeGrund(teil, x) {
  if (x.art === 'Jacke') return 'als drittes Teil dazu';
  const ziel = { Oberteil: 'zum', Rock: 'zum', Hose: 'zur', Kleid: 'zum' }[teil.art];
  const wie = { Eng: 'eng', Mittel: 'mittel', Locker: 'locker' };
  const adj = { Eng: 'engen', Mittel: '', Locker: 'weiten' }[teil.sitz];
  return `${wie[x.sitz]} ${ziel} ${adj ? adj + ' ' : ''}${teil.art}`;
}

// Tab Ideen: welche neuen Teile passen zu möglichst vielen vorhandenen?
export function ideenGesamt(teile, nie = [], anzahl = 4) {
  const partner = new Map(teile.map((t) => [t.id, wadaPartner(t)]));
  const gruppen = [['Oberteil', teile.filter((t) => istUnten(t) || t.art === 'Jacke')], ['Unterteil', teile.filter((t) => istOben(t) || t.art === 'Jacke')]];
  const kand = [];
  W.forEach((w, i) => {
    if (!klar(i) || istGesperrt(w.hex, nie)) return;
    for (const [art, liste] of gruppen) {
      if (!liste.length || hatSchon(teile, art, w.hex)) continue;
      const wada = liste.filter((t) => partner.get(t.id).has(i)).map((t) => ({ teil: t, nr: partner.get(t.id).get(i).nr, d: partner.get(t.id).get(i).d }));
      if (!wada.length) continue;
      const bunt = wada.filter((x) => !istJokerTeil(x.teil)).length;
      const joker = liste.filter((t) => istJokerTeil(t) && !partner.get(t.id).has(i)).map((t) => ({ teil: t, nr: null }));
      kand.push({ i, zielArt: art, wada: wada.sort((a, b) => a.d - b.d), joker, p: bunt * 3 + wada.length * 2 + joker.length * 0.4 + chroma(w.lab) / 60 });
    }
  });
  kand.sort((a, b) => b.p - a.p || a.i - b.i);
  const hosen = teile.filter((t) => t.art === 'Hose').length, roecke = teile.filter((t) => t.art === 'Rock').length;
  const out = [];
  for (const k of kand) {
    const hex = W[k.i].hex, name = farbname(hex);
    if (out.some((o) => o.farbname === name || abstand(hexToLab(o.hex), hexToLab(hex)) < 16)) continue;
    if (out.filter((o) => (o.art === 'Oberteil') === (k.zielArt === 'Oberteil')).length >= Math.ceil(anzahl / 2)) continue; // Oberteile und Unterteile mischen
    const alle = [...k.wada, ...k.joker];
    const s = alle.filter((x) => x.teil.art !== 'Jacke').reduce((n, x) => n + stufe[x.teil.sitz] - 1, 0);
    const art = k.zielArt === 'Unterteil' ? (roecke <= hosen ? 'Rock' : 'Hose') : 'Oberteil';
    out.push({ art, hex, farbname: name, sitz: s > 0 ? 'Eng' : s < 0 ? 'Locker' : 'Mittel', stoff: 'Einfarbig', anzahl: alle.length, partner: alle });
    if (out.length === anzahl) break;
  }
  return out;
}
