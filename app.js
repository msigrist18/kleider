// Kleider: Outfits aus dem eigenen Schrank. Alles läuft auf dem Gerät, Daten liegen in IndexedDB.

import { S, hooks, load, heute, speichereTeil } from './state.js';
import { $, esc, ICON, closeSheet, frageJa, toast, sheetOffen } from './ui.js';
import { BEISPIELE } from './bilder.js';
import * as vHeute from './heute.js';
import * as vSchrank from './schrank.js';
import * as vIdeen from './ideen.js';
import * as vTeil from './teil.js';
import * as vMehr from './mehr.js';

const view = $('#view'), tabbar = $('#tabbar');
const TABS = [['heute', 'Heute', vHeute], ['schrank', 'Schrank', vSchrank], ['ideen', 'Ideen', vIdeen]];

const istIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installiert = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

function willkommen() {
  return `<div class="start"><h1>Was ziehe ich heute an?</h1>
    <p>Nimm deine Kleider einmal auf. Danach stellt dir die App jeden Tag Outfits zusammen, mit den Farbkombinationen von Sanzo Wada.</p>
    ${istIOS && !installiert() ? '<div class="hinweis"><b>Zuerst auf den Home-Bildschirm.</b> Tippe in Safari auf «Teilen», dann auf «Zum Home-Bildschirm», und öffne die App von dort. Sonst löscht das iPhone deine Kleider nach einer Weile.</div>' : ''}
    <button type="button" class="knopf" data-act="neu">Erstes Teil aufnehmen</button>
    <button type="button" class="knopf hell" data-act="beispiele">Mit Beispielkleidern ausprobieren</button>
    <button type="button" class="link mitte" data-act="backup-laden">Backup laden</button></div>`;
}

function render() {
  if (!S.geladen) return;
  const scroll = new Map([...document.querySelectorAll('[data-scroll]')].map((e) => [e.dataset.scroll, e.scrollLeft]));
  const leer = !S.teile.length && !S.wunsch.length && !S.getragen.length;
  tabbar.hidden = !!S.neu || leer;
  document.body.classList.toggle('ohne-tabs', tabbar.hidden);
  if (S.neu) view.innerHTML = vTeil.render();
  else if (leer) view.innerHTML = willkommen();
  else {
    tabbar.innerHTML = TABS.map(([id, n]) => `<button type="button" data-act="tab" data-tab="${id}" ${S.tab === id ? 'aria-current="page"' : ''}>${ICON[id](S.tab === id)}<span>${n}</span></button>`).join('');
    view.innerHTML = (TABS.find((t) => t[0] === S.tab) || TABS[0])[2].render();
  }
  document.querySelectorAll('[data-scroll]').forEach((e) => { if (scroll.has(e.dataset.scroll)) e.scrollLeft = scroll.get(e.dataset.scroll); });
}
hooks.render = render;

const ACTIONS = {
  ...vHeute.actions, ...vSchrank.actions, ...vIdeen.actions, ...vTeil.actions, ...vMehr.actions,
  'tab': (el) => { S.tab = el.dataset.tab; render(); window.scrollTo(0, 0); },
  'sheet-close': () => vTeil.sheetZu(),
  'sheet-bg': () => vTeil.sheetZu(),
  'frage-ja': () => frageJa(),
  'beispiele': async () => { for (const [i, b] of BEISPIELE.entries()) await speichereTeil({ ...b, erstellt: new Date(1e12 - i * 1000).toISOString() }); await load(); S.heute.anlass = 'Schön'; render(); window.scrollTo(0, 0); },
};
const FORMS = { ...vMehr.forms };
const CHANGES = { ...vTeil.changes };

const sicher = (fn) => Promise.resolve().then(fn).catch((e) => { console.error(e); toast(e.name === 'QuotaExceededError' ? 'Der Speicher auf dem iPhone ist voll. Mach etwas Platz und versuch es nochmals.' : 'Das hat nicht geklappt: ' + (e.message || e)); });

let laeuft = false; // Doppeltipps beim Speichern abfangen
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (el.dataset.act === 'sheet-bg' && e.target !== el) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn || laeuft) return;
  e.preventDefault();
  laeuft = true;
  const frei = setTimeout(() => { laeuft = false; }, 2500); // «Teilen» kann auf dem iPhone hängen bleiben
  sicher(() => fn(el, e)).finally(() => { clearTimeout(frei); laeuft = false; });
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  if (FORMS[f.dataset.form]) sicher(() => FORMS[f.dataset.form](f));
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (el && CHANGES[el.dataset.change]) sicher(() => CHANGES[el.dataset.change](el));
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetOffen()) vTeil.sheetZu(); });

for (const [id, tun] of [['datei-kamera', (f) => vTeil.dateien(f)], ['datei-fotos', (f) => vTeil.dateien(f)], ['datei-selbst', (f) => vHeute.selbstFoto(f[0])], ['datei-backup', (f) => vMehr.backupDatei(f[0])]]) {
  const el = $('#' + id);
  el.addEventListener('change', () => { const f = [...el.files]; el.value = ''; if (f.length) sicher(() => tun(f)); });
}

// Neuer Tag, neue Vorschläge
let tag = heute();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || heute() === tag) return;
  tag = heute();
  Object.assign(S.heute, { i: 0, p: 0, idee: null, jacke: null });
  if (!S.neu) render();
});

function dienst() {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) return;
  const hatte = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then((r) => r.update && r.update()).catch((e) => console.warn('SW', e));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatte) toast('Neue Version ist da.', 'Neu laden', () => location.reload(), 8000); });
}

(async () => {
  try {
    await load();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    render();
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="leer"><p>Deine Kleider konnten nicht geladen werden. Schliess die App ganz und öffne sie nochmals.</p><p class="leise">${esc(e.message || e)}</p></div>`;
  }
  dienst();
})();
window.__kleider = { S, render }; // für Tests
