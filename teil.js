// Teil aufnehmen und bearbeiten: Foto, Farbe, dann antippen.

import { S, hooks, neueId, speichereTeil, loescheTeile } from './state.js';
import { esc, $, ICON, knopfreihe, openSheet, closeSheet, schriftAuf, toast, teilBild } from './ui.js';
import { ARTEN, SITZE, ANLAESSE, STOFFE, SAISONS } from './outfits.js';
import { PALETTE, farbname, vermutungen, hexToLab, chroma, ton, rgbToHex, hexToRgb, istJoker } from './farben.js';
import { oeffne, freistellen, leseFarben, farbeBei, weissAbgleich, fertigesBild, drehen } from './foto.js';

const N = () => S.neu;

export function start() {
  S.neu = { schritt: 'foto', warte: [], nr: 0, total: 0, arbeitet: false };
  hooks.render(); window.scrollTo(0, 0);
}

export async function dateien(liste) {
  const l = [...liste].filter((f) => f.type.startsWith('image/') || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
  if (!l.length) return toast('Bitte ein Foto wählen.');
  Object.assign(N(), { warte: l, nr: 0, total: l.length });
  await naechstes();
}

async function naechstes() {
  const n = N();
  const f = n.warte.shift();
  if (!f) { S.neu = null; S.tab = 'schrank'; hooks.render(); window.scrollTo(0, 0); return; }
  n.nr++; n.arbeitet = true; n.schritt = 'angaben';
  hooks.render();
  try {
    n.original = await oeffne(f);
  } catch (e) {
    toast(e.message);
    if (n.warte.length) return naechstes();
    return start();
  }
  Object.assign(n, { bild: n.original, staerke: 3, freiAn: true, hand: false, stoffHand: false, name: '', art: null, sitz: null, anlass: [...ANLAESSE], stoff: 'Einfarbig', saison: 'Immer' });
  await rechne(true);
  n.arbeitet = false;
  hooks.render(); window.scrollTo(0, 0);
}

// Freistellen, Farbe lesen, Vorschau
async function rechne(farbenNeu) {
  const n = N();
  n.maske = freistellen(n.bild, n.staerke);
  n.frei = n.freiAn && n.maske.ok ? n.maske : null;
  if (farbenNeu) {
    const f = leseFarben(n.bild, n.frei);
    n.farben = f.farben; n.gelesen = true;
    if (!n.stoffHand) n.stoff = f.gestreift ? 'Gestreift' : 'Einfarbig';
    if (n.stoff === 'Einfarbig') n.farben = n.farben.slice(0, 1);
  }
  n.fertig = await fertigesBild(n.bild, n.frei);
  if (n.url) URL.revokeObjectURL(n.url);
  n.url = URL.createObjectURL(n.fertig.blob);
}

// Bläulich oder gelblich heller Ton: das kann auch Weiss in schlechtem Licht sein
function unsicher(hex) {
  const lab = hexToLab(hex), C = chroma(lab), h = ton(lab);
  return lab[0] > 52 && C < 32 && C > 5 && ((h > 200 && h < 320) || (lab[0] > 66 && h > 40 && h < 110));
}

const FRAGEN = [['art', 'Was ist es?', ARTEN], ['sitz', 'Wie sitzt es?', SITZE], ['anlass', 'Wofür? (beides geht)', ANLAESSE], ['stoff', 'Welcher Stoff?', STOFFE], ['saison', 'Wann trägst du es?', SAISONS]];
const fragenHtml = (t, act) => FRAGEN.map(([k, titel, werte]) => `<div class="frage" role="group" aria-label="${titel}"><span>${titel}</span><div class="wahlreihe">${knopfreihe(act, werte, t[k]).replaceAll('data-act=', `data-feld="${k}" data-act=`)}</div></div>`).join('');

function farbfeld(farben, gelesen, act) {
  const f = farben[0], schrift = schriftAuf(f), zwei = farben[1];
  return `<div class="farbfeld" style="background:${zwei ? `linear-gradient(${f} 0 62%, ${zwei} 62%)` : f};color:${schrift}">
    <div><b>${esc(farbname(f))}${zwei ? ` und ${esc(farbname(zwei))}` : ''}</b>${gelesen ? '<br>aus dem Foto gelesen' : ''}</div>
    <button type="button" data-act="${act}" style="color:${schriftAuf(zwei || f)};border-color:${schriftAuf(zwei || f)}">Ändern</button></div>`;
}

export function render() {
  const n = N();
  if (n.schritt === 'foto') {
    return `<div class="neu"><div class="kopf"><h1>Neues Teil</h1><button type="button" class="link" data-act="neu-ab">Abbrechen</button></div>
      <div class="tipps"><h2>So klappt das Foto</h2><ul>
        <li>Leg das Teil flach auf Boden, Tisch oder Bett.</li>
        <li>Bei Tageslicht, ohne direkte Sonne.</li>
        <li>Helles auf dunklem Untergrund, Dunkles auf hellem.</li>
        <li>Lass rundherum etwas Rand frei.</li></ul></div>
      <button type="button" class="knopf" data-act="foto-machen">Foto machen</button>
      <button type="button" class="knopf hell" data-act="foto-waehlen">Fotos aus der Mediathek wählen</button>
      <p class="leise">Du kannst mehrere Fotos auf einmal wählen, ein Foto pro Teil. Sie bleiben auf diesem iPhone.</p></div>`;
  }
  const titel = n.total > 1 ? `Teil ${n.nr} von ${n.total}` : 'Neues Teil';
  if (n.arbeitet) return `<div class="neu"><div class="kopf"><h1>${titel}</h1></div><div class="leer"><p>Foto wird gelesen …</p></div></div>`;
  const fehlt = [!n.art && 'was es ist', !n.sitz && 'wie es sitzt'].filter(Boolean);
  const frage = n.gelesen && unsicher(n.farben[0]);
  return `<div class="neu"><div class="kopf"><h1>${titel}</h1><button type="button" class="link" data-act="neu-ab">Abbrechen</button></div>
    <div class="aufnahme"><button type="button" class="vorschau" data-act="foto-anpassen" aria-label="Foto anpassen"><img class="${n.fertig.frei ? 'frei' : 'foto'}" src="${n.url}" alt="Dein Foto"><span>Anpassen</span></button>${farbfeld(n.farben, n.gelesen, 'farbe-neu')}</div>
    ${frage ? `<div class="stimmt"><span>Das Licht kann täuschen. Welche Farbe hat es wirklich?</span><div class="wahlreihe">${vermutungen(n.farben[0]).map((p) => `<button type="button" class="pille" data-act="farbe-raten" data-hex="${p.hex}"><i style="background:${p.hex}"></i>${p.name}</button>`).join('')}</div></div>` : ''}
    ${fragenHtml(n, 'neu-feld')}
    ${fehlt.length ? `<p class="leise mitte">Wähle noch, ${fehlt.join(' und ')}.</p>` : ''}
    <button type="button" class="knopf" data-act="neu-speichern" ${fehlt.length ? 'disabled' : ''}>In den Schrank hängen</button></div>`;
}

function feldSetzen(t, k, v) {
  if (k === 'anlass') {
    const neu = t.anlass.includes(v) ? t.anlass.filter((x) => x !== v) : ANLAESSE.filter((x) => t.anlass.includes(x) || x === v);
    if (neu.length) t.anlass = neu;
  } else t[k] = v;
}

// ---------- Farbe wählen ----------

let farbZiel = null; // { farben, stoff, bild?, url?, fertig(farben) }
let farbNr = 0, tippen = 'farbe';

// Schliessen: aus der Farbwahl eines bestehenden Teils zurück zum Teil
export function sheetZu() {
  if (farbZiel && farbZiel.zurueck && $('#sheet-root .palette')) return editSheet();
  closeSheet();
}

function farbSheet() {
  const z = farbZiel;
  const zwei = z.stoff === 'Gestreift' || z.stoff === 'Gemustert';
  const jetzt = z.farben[farbNr];
  openSheet('Welche Farbe hat es?', `
    ${zwei ? `<div class="schalter">${[0, 1].map((i) => `<button type="button" aria-pressed="${farbNr === i}" data-act="farb-nr" data-i="${i}"><i class="punkt" style="background:${z.farben[i] || 'transparent'}"></i>${i ? 'Zweite Farbe' : 'Erste Farbe'}</button>`).join('')}</div>` : ''}
    ${z.bild ? `<div class="tippbild"><img src="${z.url}" alt="Foto zum Antippen" data-act="tippbild"></div>
      <div class="schalter">${[['farbe', 'Farbe antippen'], ['weiss', 'Weiss antippen']].map(([k, t]) => `<button type="button" aria-pressed="${tippen === k}" data-act="tipp-art" data-wert="${k}">${t}</button>`).join('')}</div>
      <p class="leise">${tippen === 'weiss' ? 'Tippe auf etwas, das in Wirklichkeit weiss ist, zum Beispiel ein Blatt Papier. Die App korrigiert dann das Licht.' : 'Tippe auf eine Stelle ohne Schatten. Oder wähle unten.'}</p>` : ''}
    <div class="palette">${PALETTE.map((p) => `<button type="button" data-act="farbe-waehlen" data-hex="${p.hex}" aria-pressed="${!!jetzt && farbname(jetzt) === p.name}"><i style="background:${p.hex}"></i>${p.name}</button>`).join('')}</div>
    ${zwei && farbNr === 1 && z.farben[1] ? '<button type="button" class="knopf hell" data-act="farbe-zwei-weg">Keine zweite Farbe</button>' : ''}`);
}

function farbeGesetzt(hex, zu = true) {
  const z = farbZiel;
  z.farben = z.farben.slice(); z.farben[farbNr] = hex;
  z.fertig(z.farben);
  const zwei = z.stoff === 'Gestreift' || z.stoff === 'Gemustert';
  if (zu && zwei && farbNr === 0) { farbNr = 1; farbSheet(); } else if (zu) closeSheet(); else farbSheet();
}

// ---------- Bearbeiten im Schrank ----------

let edit = null;
export function bearbeiten(id) {
  const t = S.teile.find((x) => x.id === id);
  edit = structuredClone(t);
  editSheet();
}
function editSheet() {
  const t = edit;
  const mal = S.getragen.filter((g) => g.teile.includes(t.id));
  openSheet('Dein Teil', `<div class="aufnahme"><div class="vorschau">${teilBild(t)}</div>${farbfeld(t.farben, false, 'farbe-edit')}</div>
    <p class="leise">${mal.length ? `${mal.length === 1 ? 'Einmal' : mal.length + ' Mal'} getragen, zuletzt am ${mal[0].datum.split('-').reverse().map(Number).join('.')}` : 'Noch nie als Outfit gewählt.'}</p>
    ${t.art !== 'Jacke' ? '<button type="button" class="knopf hell" data-act="edit-outfit">Damit ein Outfit machen</button>' : ''}
    ${fragenHtml(t, 'edit-feld')}
    <label class="feld"><span>Eigener Name (freiwillig)</span><input type="text" id="edit-name" maxlength="40" value="${esc(t.name || '')}" placeholder="z.B. Lieblingsbluse" autocomplete="off"></label>
    <div class="zwei"><button type="button" class="knopf hell" data-act="edit-weg">Löschen</button><button type="button" class="knopf" data-act="edit-speichern">Speichern</button></div>`);
}
const nameMerken = () => { const el = $('#edit-name'); if (el) edit.name = el.value.trim(); };

function anpassenSheet() {
  const n = N();
  openSheet('Foto anpassen', `<div class="tippbild ${n.fertig.frei ? 'karo' : ''}"><img src="${n.url}" alt="Vorschau"></div>
    ${!n.maske.ok && n.freiAn ? '<p class="leise">Der Hintergrund ist zu ähnlich oder zu unruhig, darum bleibt das ganze Foto. Mit einem ruhigen Untergrund in einer anderen Farbe klappt es.</p>' : ''}
    <div class="schalter"><button type="button" aria-pressed="${n.freiAn}" data-act="frei" data-wert="1">Hintergrund weg</button><button type="button" aria-pressed="${!n.freiAn}" data-act="frei" data-wert="">Ganzes Foto</button></div>
    ${n.freiAn && !n.maske.fertig ? `<label class="feld"><span>Wie viel weg?</span><input type="range" min="1" max="5" step="1" value="${n.staerke}" data-change="staerke" aria-label="Wie viel Hintergrund entfernen"></label>` : ''}
    <div class="zwei"><button type="button" class="knopf hell" data-act="drehen">Drehen</button><button type="button" class="knopf" data-act="sheet-close">Fertig</button></div>`);
}

export const actions = {
  'neu': () => start(),
  'neu-ab': () => { const n = N(); if (n.url) URL.revokeObjectURL(n.url); S.neu = null; hooks.render(); },
  'foto-machen': () => $('#datei-kamera').click(),
  'foto-waehlen': () => $('#datei-fotos').click(),
  'neu-feld': (el) => {
    const n = N(), k = el.dataset.feld;
    feldSetzen(n, k, el.dataset.wert);
    if (k === 'stoff') { n.stoffHand = true; if (n.stoff === 'Einfarbig' || n.stoff === 'Jeans') n.farben = n.farben.slice(0, 1); else if (n.farben.length < 2) n.farben = leseFarben(n.bild, n.frei).farben.map((f, i) => (i ? f : n.farben[0])); }
    if (k === 'art' && !n.stoffHand && n.stoff === 'Einfarbig') { // blaue Hose: meistens Jeans
      const lab = hexToLab(n.farben[0]), h = ton(lab);
      if (n.art === 'Hose' && h > 225 && h < 292 && chroma(lab) > 7 && chroma(lab) < 40 && lab[0] < 72) n.stoff = 'Jeans';
    }
    hooks.render();
  },
  'farbe-raten': async (el) => {
    const n = N(), hex = el.dataset.hex, vorher = n.farben[0];
    n.farben = [hex, ...n.farben.slice(1)]; n.gelesen = false;
    if (istJoker(hex) && hexToLab(hex)[0] > 60) { // Weiss, Grau, Beige: das Foto gleich mit aufhellen
      n.bild = weissAbgleich(n.bild, hexToRgb(vorher), hexToRgb(hex));
      await rechne(false);
    }
    hooks.render();
  },
  'neu-speichern': async () => {
    const n = N();
    const teil = { id: neueId(), art: n.art, sitz: n.sitz, anlass: n.anlass, stoff: n.stoff, saison: n.saison, farben: n.farben, name: '', erstellt: new Date().toISOString() };
    await speichereTeil(teil, n.fertig);
    URL.revokeObjectURL(n.url); n.url = null;
    const mehr = n.warte.length;
    await naechstes();
    const eigene = S.teile.filter((t) => !t.beispiel).length;
    if (!mehr) toast(`Hängt im Schrank. Du hast jetzt ${eigene} ${eigene === 1 ? 'Teil' : 'Teile'}.`, 'Nächstes Teil', start, 5000);
  },
  'farbe-neu': () => {
    const n = N();
    farbNr = 0; tippen = 'farbe';
    farbZiel = { farben: n.farben, stoff: n.stoff, bild: true, get url() { return n.url; }, fertig: (f) => { n.farben = f; n.gelesen = false; hooks.render(); } };
    farbSheet();
  },
  'farbe-edit': () => {
    nameMerken();
    farbNr = 0;
    farbZiel = { farben: edit.farben, stoff: edit.stoff, bild: false, fertig: (f) => { edit.farben = f; } };
    farbSheet();
    farbZiel.zurueck = true;
  },
  'farbe-waehlen': (el) => { const vonEdit = farbZiel.zurueck; farbeGesetzt(el.dataset.hex); if (vonEdit && !$('#sheet-root .sheet')) editSheet(); },
  'farbe-zwei-weg': () => { const vonEdit = farbZiel.zurueck; farbZiel.farben = farbZiel.farben.slice(0, 1); farbZiel.fertig(farbZiel.farben); closeSheet(); if (vonEdit) editSheet(); },
  'farb-nr': (el) => { farbNr = Number(el.dataset.i); farbSheet(); },
  'tipp-art': (el) => { tippen = el.dataset.wert; farbSheet(); },
  'tippbild': async (el, e) => {
    const n = N(), r = el.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    // Koordinaten im gezeigten (zugeschnittenen) Bild
    const c = document.createElement('canvas'); c.width = el.naturalWidth; c.height = el.naturalHeight;
    const ctx = c.getContext('2d'); ctx.drawImage(el, 0, 0);
    const rgb = farbeBei(ctx.getImageData(0, 0, c.width, c.height), fx, fy);
    if (!rgb) return toast('Hier ist kein Stoff. Tippe auf das Teil.');
    if (tippen === 'weiss') {
      n.bild = weissAbgleich(n.bild, rgb);
      await rechne(true);
      farbZiel.farben = n.farben; tippen = 'farbe';
      hooks.render(); farbSheet();
      return toast('Licht korrigiert.');
    }
    farbeGesetzt(rgbToHex(rgb), false);
    toast(`${farbname(rgbToHex(rgb))} übernommen.`);
  },
  'foto-anpassen': () => { if (N()) anpassenSheet(); },
  'frei': async (el) => { const n = N(); n.freiAn = !!el.dataset.wert; await rechne(n.gelesen); hooks.render(); anpassenSheet(); },
  'drehen': async () => { const n = N(); n.bild = drehen(n.bild); await rechne(false); hooks.render(); anpassenSheet(); },
  'edit-feld': (el) => { nameMerken(); feldSetzen(edit, el.dataset.feld, el.dataset.wert); if (edit.stoff === 'Einfarbig' || edit.stoff === 'Jeans') edit.farben = edit.farben.slice(0, 1); editSheet(); },
  'edit-speichern': async () => { nameMerken(); await speichereTeil(edit); closeSheet(); hooks.render(); toast('Gespeichert.'); },
  'edit-weg': () => {
    const el = $('#sheet-root [data-act="edit-weg"]');
    if (el.dataset.sicher) return loescheTeile([edit.id]).then(() => { closeSheet(); hooks.render(); toast('Gelöscht.'); });
    el.dataset.sicher = '1'; el.textContent = 'Wirklich löschen?';
  },
  'edit-outfit': () => {
    Object.assign(S.heute, { modus: 'teil', fest: edit.id, p: 0, idee: null, jacke: null });
    S.tab = 'heute'; closeSheet(); hooks.render(); window.scrollTo(0, 0);
  },
};

export const changes = {
  'staerke': async (el) => { const n = N(); n.staerke = Number(el.value); await rechne(n.gelesen); hooks.render(); anpassenSheet(); },
};
