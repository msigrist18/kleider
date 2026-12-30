// Gemeinsame Bausteine: Bilder, Knöpfe, Sheets, Meldungen.

import { S } from './state.js';
import { zeichnung, formFuer } from './bilder.js';
import { hexToRgb } from './farben.js';
import { teilName } from './outfits.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const svg = (p, voll) => `<svg class="icon" viewBox="0 0 26 26" aria-hidden="true" fill="${voll ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${p}</svg>`;
export const ICON = {
  heute: (v) => svg('<path d="M9 4C10 7 16 7 17 4L24 8 21 13 18.500 12V22H7.500V12L5 13 2 8Z"/>', v),
  schrank: (v) => svg(v ? '<path d="M4 3H22V21H4ZM6 21V23.500M20 21V23.500"/><path d="M13 4V20M10.500 11V14M15.500 11V14" stroke="#fff"/>' : '<path d="M4 3H22V21H4ZM13 3V21M10.500 11V14M15.500 11V14M6 21V23.500M20 21V23.500"/>', v),
  ideen: (v) => svg('<path d="M9.500 18C9.500 15 6 14 6 9.500A7 7 0 0 1 20 9.500C20 14 16.500 15 16.500 18ZM10 21H16M11.500 24H14.500"/>', v),
  mehr: () => svg('<path d="M4 7H15M20 7H22M4 13H7M12 13H22M4 19H13M18 19H22"/><circle cx="17.500" cy="7" r="2.300"/><circle cx="9.500" cy="13" r="2.300"/><circle cx="15.500" cy="19" r="2.300"/>'),
  zu: () => svg('<path d="M6 6L20 20M20 6L6 20"/>'),
};

// Bild eines Teils: Foto, sonst Zeichnung
export function teilBild(t, klasse = '') {
  const b = S.bilder.get(t.id);
  if (b) return `<img class="tb ${b.frei ? 'frei' : 'foto'} ${klasse}" src="${b.url}" alt="${esc(teilName(t))}" draggable="false">`;
  return `<span class="tb zeichnung ${klasse}" role="img" aria-label="${esc(teilName(t))}">${zeichnung(t.form || formFuer(t), farbeZeichnung(t))}</span>`;
}
const farbeZeichnung = (t) => ((t.stoff === 'Gestreift') && t.farben[1] ? t.farben[1] : t.farben[0]);
export const ideeBild = (x) => `<span class="tb zeichnung" role="img" aria-label="${esc(x.farbname)}">${zeichnung(formFuer(x), x.hex)}</span>`;

export function schriftAuf(hex) {
  const l = hexToRgb(hex).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const Y = 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  return 1.05 / (Y + 0.05) >= (Y + 0.05) / 0.0565 ? '#FFFFFF' : '#111314';
}

export const knopfreihe = (act, werte, an, klasse = 'pille') => werte.map((w) => {
  const [wert, text] = Array.isArray(w) ? w : [w, w];
  const ist = Array.isArray(an) ? an.includes(wert) : an === wert;
  return `<button type="button" class="${klasse}" aria-pressed="${ist}" data-act="${act}" data-wert="${esc(wert)}">${esc(text)}</button>`;
}).join('');

export function kopf(titel, rechts = '') {
  return `<div class="kopf"><h1>${esc(titel)}</h1>${rechts}</div>`;
}

// ---------- Sheets ----------

let vorher = null;
export function openSheet(titel, html, klasse = '') {
  const offen = $('#sheet-root .sheet');
  if (!offen) vorher = document.activeElement;
  const y = offen ? offen.scrollTop : 0;
  $('#sheet-root').innerHTML = `<div class="sheet-bg" data-act="sheet-bg"><div class="sheet ${klasse}" role="dialog" aria-modal="true" aria-label="${esc(titel)}" tabindex="-1">
    <div class="sheet-kopf"><h2>${esc(titel)}</h2><button type="button" class="rund" data-act="sheet-close" aria-label="Schliessen">${ICON.zu()}</button></div>${html}</div></div>`;
  document.body.classList.add('sheet-offen');
  $('#toast').classList.remove('an');
  const s = $('#sheet-root .sheet');
  s.scrollTop = y;
  if (!offen) s.focus({ preventScroll: true });
}
export function closeSheet() {
  $('#sheet-root').innerHTML = '';
  document.body.classList.remove('sheet-offen');
  if (vorher && document.contains(vorher)) vorher.focus({ preventScroll: true });
  vorher = null;
}
export const sheetOffen = () => !!$('#sheet-root .sheet');

let frage = null;
export function fragen(titel, text, ja, tun) {
  frage = tun;
  openSheet(titel, `<p>${esc(text)}</p><div class="zwei"><button type="button" class="knopf hell" data-act="sheet-close">Abbrechen</button><button type="button" class="knopf" data-act="frage-ja">${esc(ja)}</button></div>`);
}
export const frageJa = async () => { const f = frage; frage = null; closeSheet(); if (f) await f(); };

let tt;
export function toast(text, knopf, tun, ms = 3200) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(text)}</span>${knopf ? `<button type="button">${esc(knopf)}</button>` : ''}`;
  if (knopf) el.querySelector('button').onclick = () => { el.classList.remove('an'); tun(); };
  el.classList.add('an');
  clearTimeout(tt);
  tt = setTimeout(() => el.classList.remove('an'), ms);
}

const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export function datumText(d) {
  const x = new Date(d + 'T12:00:00');
  return `${TAGE[x.getDay()]}, ${x.getDate()}. ${MONATE[x.getMonth()]}`;
}
