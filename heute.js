// Tab Heute: Vorschlag nach Gefühl, oder sie wählt ein Teil.

import { S, hooks, heute, teilVon, neueId, speichereGetragen, loescheGetragen, wuenschen } from './state.js';
import { esc, teilBild, ideeBild, knopfreihe, toast, ICON, $ } from './ui.js';
import { vorschlaege, partnerZu, ideenZu, ideeName, ideeGrund, jackenZu, regelText, teilName, klein, saisonHeute, passtSaison, warumLeer, gefuehlVon, istOben, istUnten, GEFUEHLE, ANLAESSE } from './outfits.js';
import { fotoKlein } from './foto.js';

const H = () => S.heute;
const saison = () => saisonHeute(heute(), S.settings.saison);
const farbe = (t) => t.farben[t.stoff === 'Gestreift' && t.farben[1] ? 1 : 0];

export const getragenHeute = () => S.getragen.find((g) => g.datum === heute());

function jackenListe(teile) {
  return jackenZu(teile, S.teile.filter((t) => t.art === 'Jacke' && passtSaison(t, saison())));
}

// Was steht gerade auf der Bühne? Gilt für beide Ansichten.
export function aktuell() {
  const h = H();
  let x = null, liste = [], hinweis = '';
  if (h.modus === 'vorschlag') {
    const opt = { gefuehl: h.gefuehl, anlass: h.anlass, datum: heute(), saison: saison(), getragen: S.getragen, sperre: S.settings.sperre };
    liste = vorschlaege(S.teile, opt);
    if (!liste.length) {
      liste = vorschlaege(S.teile, { ...opt, gefuehl: null });
      if (liste.length) hinweis = `Für «${h.gefuehl}» gibt es gerade nichts. Dafür das hier:`;
    }
    if (liste.length) x = liste[h.i % liste.length];
  } else {
    const fest = teilVon(h.fest);
    if (!fest) return { x: null, liste, hinweis, fest: null };
    const partner = partnerZu(fest, S.teile, saison());
    const ideen = ideenZu(fest, S.teile, S.settings.nie);
    if (h.idee === null && !partner.length && ideen.length) h.idee = 0;
    if (h.idee !== null && ideen.length) {
      const idee = ideen[h.idee % ideen.length];
      x = { idee, oben: istOben(fest) ? fest : null, unten: istUnten(fest) ? fest : null, kleid: fest.art === 'Kleid' ? fest : null, kern: [fest.id], regel: idee.nr ? { art: 'wada', nr: idee.nr } : { art: 'joker', name: idee.joker } };
    } else if (fest.art === 'Kleid') {
      x = { kleid: fest, oben: null, unten: null, kern: [fest.id], regel: null };
    } else if (partner.length) {
      const p = partner[h.p % partner.length];
      x = { oben: istOben(fest) ? fest : p.teil, unten: istOben(fest) ? p.teil : fest, kleid: null, kern: istOben(fest) ? [fest.id, p.teil.id] : [p.teil.id, fest.id], regel: p.regel };
    }
    const r = zusatz(x);
    return { ...r, liste, hinweis, fest, partner, ideen };
  }
  return { ...zusatz(x), liste, hinweis };
}

function zusatz(x) {
  if (!x || x.idee) return { x, jacken: [], jacke: null };
  const jacken = jackenListe([x.oben, x.unten, x.kleid].filter(Boolean));
  const h = H();
  let j = null;
  if (h.jacke === null) j = jacken[0] && jacken[0].komplett && x.oben ? jacken[0] : null;
  else if (h.jacke !== 'keine') j = jacken.find((k) => k.jacke.id === h.jacke) || null;
  return { x, jacken, jacke: j };
}

function buehne({ x, jacken = [], jacke, fest = true }) {
  const stueck = (t, wo) => (!t ? '' : fest && !(x.idee)
    ? `<button type="button" class="stueck ${wo}" data-act="halten" data-id="${t.id}" aria-label="${esc(teilName(t))} behalten und anders kombinieren">${teilBild(t)}</button>`
    : `<div class="stueck ${wo}">${teilBild(t)}</div>`);
  const ideeStueck = x.idee ? `<div class="stueck idee ${x.idee.art === 'Oberteil' ? 'oben' : x.idee.art === 'Jacke' ? 'seite' : 'unten'}">${ideeBild(x.idee)}</div>` : '';
  const zeig = jacke ? jacke.jacke : jacken[0] && jacken[0].jacke;
  const tafel = [...(jacke ? [farbe(jacke.jacke)] : []), ...(x.idee && x.idee.art === 'Oberteil' ? [x.idee.hex] : []), ...[x.oben, x.kleid].filter(Boolean).map(farbe), ...(x.unten ? [farbe(x.unten)] : []), ...(x.idee && x.idee.art !== 'Oberteil' ? [x.idee.hex] : [])];
  return `<div class="buehne">
    <div class="ablage ${zeig || (x.idee && x.idee.art === 'Jacke') ? 'mit-seite' : ''}">
      ${x.kleid ? stueck(x.kleid, 'kleid') : `${stueck(x.unten, 'unten')}${stueck(x.oben, 'oben')}`}${ideeStueck}
      ${zeig ? `<button type="button" class="jacke-knopf ${jacke ? 'an' : ''}" data-act="jacke" aria-pressed="${!!jacke}" aria-label="${esc(teilName(zeig))}, ${jacke ? 'dabei' : 'dazu nehmen'}">${teilBild(zeig)}<span>${jacke ? 'Dabei' : 'Dazu?'}</span></button>` : ''}
    </div>
    <div class="tafel" aria-hidden="true">${tafel.map((f) => `<i style="background:${f}"></i>`).join('')}</div>
  </div>`;
}

function beschreibung({ x, jacke }) {
  if (x.idee) return `Fehlt dir: ${esc(ideeName(x.idee))}, ${esc(ideeGrund(teilVon(H().fest), x.idee))}`;
  const t = [x.oben, x.unten, x.kleid, jacke && jacke.jacke].filter(Boolean).map(teilName);
  return esc(t.map((n, i) => (i ? klein(n) : n)).join(', '));
}

function regel({ x, jacke }) {
  if (jacke && jacke.komplett && jacke.nr) return `Wada ${jacke.nr}`;
  return x.regel ? regelText(x.regel) : 'Fertiges Outfit';
}

function getragenAnsicht(g) {
  const t = g.teile.map(teilVon).filter(Boolean);
  const x = { oben: t.find(istOben) || null, unten: t.find(istUnten) || null, kleid: t.find((k) => k.art === 'Kleid') || null };
  const j = t.find((k) => k.art === 'Jacke');
  const foto = S.bilder.get('g-' + g.id);
  const wochen = S.settings.sperre / 7;
  return `<div class="heute">
    <div class="kopf"><h1>Das trägst du heute</h1></div>
    ${foto ? `<div class="buehne"><img class="selbst" src="${foto.url}" alt="Du im heutigen Outfit"></div>` : buehne({ x, jacken: j ? [{ jacke: j }] : [], jacke: j ? { jacke: j } : null, fest: false }).replace(/data-act="jacke"/, 'disabled')}
    <div class="zeile"><div>Gemerkt. Dieses Outfit kommt erst in ${wochen === 1 ? 'einer Woche' : wochen === 2 ? 'zwei Wochen' : wochen === 3 ? 'drei Wochen' : 'vier Wochen'} wieder.</div></div>
    <div class="zwei">
      <button type="button" class="knopf hell" data-act="doch-nicht">Etwas anderes</button>
      <button type="button" class="knopf" data-act="selbst-foto">${foto ? 'Neues Foto' : 'Foto von dir dazu'}</button>
    </div>
  </div>`;
}

export function render() {
  const g = getragenHeute();
  if (g && g.teile.some(teilVon)) return getragenAnsicht(g);
  const h = H();
  const teil = h.modus === 'teil';
  const waehlbar = S.teile.filter((t) => t.art !== 'Jacke' && passtSaison(t, saison()));
  if (teil && (!teilVon(h.fest) || !waehlbar.some((t) => t.id === h.fest))) h.fest = waehlbar[0] ? waehlbar[0].id : null;
  const a = aktuell();
  const wahl = `<div class="schalter">${knopfreihe('modus', [['vorschlag', 'Schlag mir etwas vor'], ['teil', 'Ich wähle ein Teil']], h.modus, '')}</div>`;
  const oben = teil
    ? `<div class="reihe" data-scroll="fest">${waehlbar.map((t) => `<button type="button" class="mini" aria-pressed="${t.id === h.fest}" data-act="fest" data-id="${t.id}" aria-label="${esc(teilName(t))}">${teilBild(t)}</button>`).join('')}</div>`
    : `<div class="wahl"><div class="drei">${knopfreihe('gefuehl', GEFUEHLE, h.gefuehl)}</div><div class="zwei">${knopfreihe('anlass', ANLAESSE, h.anlass)}</div></div>`;
  const titel = `<div class="kopf"><h1>${teil ? 'Das will ich anziehen' : 'Wie fühlst du dich heute?'}</h1></div>`;
  if (!a.x) {
    const text = teil && a.fest ? 'Dazu passt noch nichts aus deinem Schrank. Nimm mehr Teile auf.' : warumLeer(S.teile, { gefuehl: h.gefuehl, anlass: h.anlass, saison: saison() });
    return `<div class="heute">${titel}${wahl}${oben}<div class="leer"><p>${esc(text)}</p><button type="button" class="knopf" data-act="neu">Teil aufnehmen</button></div></div>`;
  }
  const x = a.x;
  const partnerReihe = !teil || a.fest.art === 'Kleid' && !a.ideen.length ? '' : `<div class="partner">
    <div class="reihe" data-scroll="partner-${h.fest}">${(a.partner || []).filter((p) => p.teil.art !== 'Jacke').map((p, i) => `<button type="button" class="kachel" aria-pressed="${!x.idee && x.kern.includes(p.teil.id)}" data-act="partner" data-i="${i}" aria-label="${esc(teilName(p.teil))}, ${regelText(p.regel)}">${teilBild(p.teil)}<span>${p.regel.art === 'joker' ? 'Joker' : regelText(p.regel)}</span></button>`).join('')}</div>
    ${a.ideen.length ? `<button type="button" class="kachel idee-k" aria-pressed="${!!x.idee}" data-act="idee" aria-label="Idee: ein Teil, das dir fehlt">${ideeBild(a.ideen[(h.idee || 0) % a.ideen.length])}<span>Idee</span></button>` : ''}</div>`;
  const gewuenscht = x.idee && S.wunsch.some((w) => w.hex === x.idee.hex && w.art === x.idee.art);
  const links = x.idee ? (a.ideen.length > 1 ? 'Andere Idee' : 'Zurück') : !teil ? 'Anderes Outfit' : a.fest.art === 'Kleid' ? 'Idee dazu' : istOben(a.fest) ? 'Anderes Unterteil' : 'Anderes Oberteil';
  return `<div class="heute">${titel}${wahl}${oben}
    ${a.hinweis ? `<div class="hinweis">${esc(a.hinweis)}</div>` : ''}
    ${buehne(a)}
    <div class="zeile" aria-live="polite"><div>${beschreibung(a)}</div><b>${esc(regel(a))}</b></div>
    ${partnerReihe}
    <div class="zwei">
      <button type="button" class="knopf hell" data-act="weiter">${links}</button>
      ${x.idee ? `<button type="button" class="knopf" data-act="wunsch-heute" ${gewuenscht ? 'disabled' : ''}>${gewuenscht ? 'Auf der Wunschliste' : 'Auf die Wunschliste'}</button>` : '<button type="button" class="knopf" data-act="anziehen">Heute anziehen</button>'}
    </div>
  </div>`;
}

const neuZeichnen = () => hooks.render();
const setze = (x) => { Object.assign(S.heute, x); neuZeichnen(); };

export const actions = {
  'modus': (el) => {
    const m = el.dataset.wert, h = H();
    if (m === h.modus) return;
    if (m === 'teil') { // das gezeigte Unterteil gleich mitnehmen
      const a = aktuell();
      const t = a.x && (a.x.unten || a.x.kleid);
      if (t) return halte(t, a.x);
    }
    setze({ modus: m, jacke: null, idee: null });
  },
  'gefuehl': (el) => setze({ gefuehl: el.dataset.wert, i: 0, jacke: null }),
  'anlass': (el) => setze({ anlass: el.dataset.wert, i: 0, jacke: null }),
  'fest': (el) => setze({ fest: el.dataset.id, p: 0, idee: null, jacke: null }),
  'partner': (el) => setze({ p: Number(el.dataset.i), idee: null, jacke: null }),
  'idee': () => setze({ idee: H().idee === null ? 0 : H().idee + 1, jacke: null }),
  'halten': (el) => halte(teilVon(el.dataset.id), aktuell().x),
  'jacke': () => {
    const { jacken, jacke } = aktuell();
    const i = jacke ? jacken.findIndex((j) => j.jacke.id === jacke.jacke.id) + 1 : 0;
    setze({ jacke: i < Math.min(3, jacken.length) ? jacken[i].jacke.id : 'keine' });
  },
  'weiter': () => {
    const h = H(), a = aktuell();
    if (a.x.idee) return a.ideen.length > 1 ? setze({ idee: h.idee + 1 }) : setze({ idee: null, p: 0 });
    if (h.modus === 'vorschlag') {
      if (a.liste.length === 1) return toast('Mehr gibt es dafür gerade nicht. Probier ein anderes Gefühl.');
      if ((h.i + 1) % a.liste.length === 0) toast(`Das waren alle ${a.liste.length} Outfits. Es geht von vorne los.`);
      return setze({ i: h.i + 1, jacke: null });
    }
    if (a.fest.art === 'Kleid' || h.p + 1 >= a.partner.length) return a.ideen.length ? setze({ idee: 0, p: 0, jacke: null }) : setze({ p: 0, jacke: null });
    setze({ p: h.p + 1, jacke: null });
  },
  'anziehen': async () => {
    const { x, jacke } = aktuell();
    const teile = [x.oben, x.unten, x.kleid].filter(Boolean);
    await speichereGetragen({ id: neueId(), datum: heute(), kern: x.kern, teile: [...x.kern, ...(jacke ? [jacke.jacke.id] : [])], gefuehl: gefuehlVon(teile), regel: x.regel ? regelText(x.regel) : '' });
    neuZeichnen();
  },
  'doch-nicht': async () => { await loescheGetragen(getragenHeute().id); setze({ i: H().i + 1, jacke: null }); },
  'selbst-foto': () => $('#datei-selbst').click(),
  'wunsch-heute': async () => {
    const { x } = aktuell();
    await wuenschen({ ...x.idee, zu: H().fest });
    neuZeichnen();
    toast('Steht auf deiner Wunschliste im Tab Ideen.');
  },
};

function halte(t, x) {
  const partner = partnerZu(t, S.teile, saison());
  const p = Math.max(0, partner.findIndex((q) => x && x.kern.includes(q.teil.id)));
  setze({ modus: 'teil', fest: t.id, p, idee: null, jacke: null });
  requestAnimationFrame(() => { const el = document.querySelector('.mini[aria-pressed="true"]'); if (el) el.scrollIntoView({ block: 'nearest', inline: 'center' }); });
}

export async function selbstFoto(datei) {
  const g = getragenHeute();
  if (!g) return;
  await speichereGetragen(g, await fotoKlein(datei));
  neuZeichnen();
}
