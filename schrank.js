// Tab Schrank: alle Teile nach Kategorie, und was sie getragen hat.

import { S, hooks, teilVon, loescheTeile, loescheGetragen, heute } from './state.js';
import { esc, teilBild, knopfreihe, ICON, datumText, fragen, toast } from './ui.js';
import { teilName } from './outfits.js';
import { bearbeiten } from './teil.js';

const FILTER = [['Alle', null], ['Oberteile', 'Oberteil'], ['Hosen', 'Hose'], ['Röcke', 'Rock'], ['Kleider', 'Kleid'], ['Jacken', 'Jacke']];

export function render() {
  const s = S.schrank;
  const kopf = `<div class="kopf"><h1>Dein Schrank</h1><button type="button" class="knopf klein" data-act="neu">Teil aufnehmen</button></div>
    <div class="kopf-r"><div class="schalter">${knopfreihe('schrank-ansicht', ['Teile', 'Getragen'], s.ansicht, '')}</div><button type="button" class="rund" data-act="mehr" aria-label="Einstellungen und Backup">${ICON.mehr()}</button></div>`;
  if (s.ansicht === 'Getragen') {
    if (!S.getragen.length) return `${kopf}<div class="leer"><p>Hier sammelt sich, was du angezogen hast. Tippe auf «Heute anziehen», wenn dir ein Outfit gefällt.</p></div>`;
    return `${kopf}<div class="tagebuch">${S.getragen.map((g) => {
      const foto = S.bilder.get('g-' + g.id), t = g.teile.map(teilVon).filter(Boolean);
      return `<article><div class="tb-bilder">${foto ? `<img class="selbst" src="${foto.url}" alt="Du am ${esc(datumText(g.datum))}">` : ''}${t.map((x) => `<div>${teilBild(x)}</div>`).join('') || '<p class="leise">Diese Teile sind nicht mehr im Schrank.</p>'}</div>
        <div class="tb-fuss"><b>${g.datum === heute() ? 'Heute' : esc(datumText(g.datum))}</b><span>${esc(g.regel || '')}</span><button type="button" class="link" data-act="getragen-weg" data-id="${g.id}">Entfernen</button></div></article>`;
    }).join('')}</div>`;
  }
  const art = (FILTER.find((f) => f[0] === s.filter) || FILTER[0])[1];
  const liste = S.teile.filter((t) => !art || t.art === art);
  const beispiele = S.teile.filter((t) => t.beispiel).length;
  const backupFaellig = S.teile.length - beispiele >= 8 && (!S.settings.backupAm || (Date.now() - Date.parse(S.settings.backupAm)) / 864e5 > 30);
  return `${kopf}
    ${beispiele ? `<div class="hinweis">Das sind ${beispiele} Beispielkleider zum Ausprobieren. <button type="button" class="link" data-act="beispiele-weg">Beispiele entfernen</button></div>` : ''}
    ${backupFaellig ? '<div class="hinweis">Zeit für ein Backup, damit deine Arbeit nicht verloren geht. <button type="button" class="link" data-act="mehr">Backup machen</button></div>' : ''}
    <div class="drei">${FILTER.map(([n, a]) => `<button type="button" class="pille" aria-pressed="${s.filter === n}" data-act="schrank-filter" data-wert="${n}">${n} ${S.teile.filter((t) => !a || t.art === a).length}</button>`).join('')}</div>
    ${liste.length ? `<div class="gitter">${liste.map((t) => `<button type="button" class="teil" data-act="teil-auf" data-id="${t.id}"><span class="teil-bild">${teilBild(t)}</span><b>${esc(teilName(t))}</b><span>${t.sitz}</span></button>`).join('')}</div>`
      : `<div class="leer"><p>${S.teile.length ? 'In dieser Kategorie hängt noch nichts.' : 'Dein Schrank ist noch leer. Fang mit deinen Lieblingsteilen an, ab etwa 20 wird es richtig gut.'}</p></div>`}`;
}

export const actions = {
  'schrank-ansicht': (el) => { S.schrank.ansicht = el.dataset.wert; hooks.render(); },
  'schrank-filter': (el) => { S.schrank.filter = el.dataset.wert; hooks.render(); },
  'teil-auf': (el) => bearbeiten(el.dataset.id),
  'getragen-weg': (el) => fragen('Eintrag entfernen?', 'Das Outfit und das Foto dazu werden gelöscht. Deine Kleider bleiben im Schrank.', 'Entfernen', async () => { await loescheGetragen(el.dataset.id); hooks.render(); }),
  'beispiele-weg': () => fragen('Beispielkleider entfernen?', 'Deine eigenen Teile bleiben im Schrank.', 'Entfernen', async () => {
    const ids = S.teile.filter((t) => t.beispiel).map((t) => t.id);
    await loescheTeile(ids);
    for (const g of S.getragen.filter((x) => x.teile.every((id) => id.startsWith('beispiel-')))) await loescheGetragen(g.id);
    hooks.render(); toast('Beispiele entfernt. Jetzt kommt dein Schrank.');
  }),
};
