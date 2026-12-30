// Tab Ideen: welches neue Teil passt zu möglichst vielen vorhandenen? Dazu die Wunschliste.

import { S, hooks, wuenschen, wunschWeg } from './state.js';
import { esc, teilBild, ideeBild, schriftAuf, toast } from './ui.js';
import { ideenGesamt, ideeName, teilName } from './outfits.js';

let merk = { key: '', liste: [] };
function liste() {
  const key = S.teile.map((t) => t.id + t.farben + t.stoff + t.sitz + t.art).join() + S.settings.nie;
  if (merk.key !== key) merk = { key, liste: ideenGesamt(S.teile, S.settings.nie) };
  return merk.liste;
}
const drauf = (x) => S.wunsch.find((w) => w.hex === x.hex && w.art === x.art);
const und = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l[l.length - 1]}`);

export function render() {
  const l = liste();
  const nie = S.settings.nie;
  const wunsch = S.wunsch.length ? `<h2>Deine Wunschliste</h2><div class="wuensche">${S.wunsch.map((w) => `<div><span class="wunsch-bild">${ideeBild(w)}</span><span><b>${esc(ideeName(w))}</b><br>Sitzt ${w.sitz.toLowerCase()}</span><button type="button" class="link" data-act="wunsch-weg" data-id="${w.id}" aria-label="${esc(ideeName(w))} entfernen">Entfernen</button></div>`).join('')}</div>` : '';
  if (!l.length) return `<div class="kopf"><h1>Was dir noch fehlt</h1></div><div class="leer"><p>Sobald ein paar Oberteile und Unterteile in deinem Schrank hängen, zeigt dir die App hier Farben, die dazu passen.</p><button type="button" class="knopf" data-act="neu">Teil aufnehmen</button></div>${wunsch}`;
  const x = l[Math.min(S.ideen.f, l.length - 1)];
  return `<div class="kopf"><h1>Was dir noch fehlt</h1></div>
    <div class="ideenkopf"><div style="background:${x.hex};color:${schriftAuf(x.hex)}"><b>${esc(ideeName(x))}</b><span>Sitzt ${x.sitz.toLowerCase()}.<br>Passt zu ${x.anzahl} deiner Teile.</span></div><div>${ideeBild(x)}</div></div>
    <div class="farbwahl">${l.map((y, i) => `<button type="button" aria-pressed="${y === x}" data-act="idee-farbe" data-i="${i}" style="background:${y.hex};color:${schriftAuf(y.hex)}">${esc(y.farbname)}</button>`).join('')}</div>
    <h2>Dazu passt aus deinem Schrank</h2>
    <div class="gitter vier">${x.partner.slice(0, 8).map((p) => `<button type="button" class="teil" data-act="teil-auf" data-id="${p.teil.id}" aria-label="${esc(teilName(p.teil))}"><span class="teil-bild">${teilBild(p.teil)}<i style="background:${x.hex}"></i></span><b>${p.nr ? 'Wada ' + p.nr : 'Joker'}</b></button>`).join('')}</div>
    <button type="button" class="knopf" data-act="idee-wunsch">${drauf(x) ? 'Von der Wunschliste nehmen' : 'Auf die Wunschliste'}</button>
    ${nie.length ? `<p class="leise">${esc(und(nie))} schlägt die App nie vor. <button type="button" class="link" data-act="mehr">Ändern</button></p>` : ''}
    ${wunsch}`;
}

export const actions = {
  'idee-farbe': (el) => { S.ideen.f = Number(el.dataset.i); hooks.render(); },
  'idee-wunsch': async () => {
    const x = liste()[Math.min(S.ideen.f, liste().length - 1)], w = drauf(x);
    if (w) await wunschWeg(w.id);
    else { const { partner, anzahl, ...rest } = x; await wuenschen(rest); toast('Steht auf deiner Wunschliste.'); }
    hooks.render();
  },
  'wunsch-weg': async (el) => { await wunschWeg(el.dataset.id); hooks.render(); },
};
