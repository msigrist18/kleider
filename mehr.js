// Einstellungen und Backup.

import { S, hooks, setzen, load, heute, VERSION } from './state.js';
import { esc, $, openSheet, closeSheet, knopfreihe, toast, fragen } from './ui.js';
import { NIE_AUSWAHL } from './farben.js';
import { saisonHeute } from './outfits.js';
import { backupBauen, backupLesen, backupEinspielen, abgeben } from './backup.js';
import * as db from './db.js';

let datei = null, fertig = null;

export function mehr() {
  const s = S.settings;
  openSheet('Einstellungen', `
    <h3>Farben, die du nie trägst</h3>
    <p class="leise">Die App schlägt dir keine neuen Teile in diesen Farben vor.</p>
    <div class="wahlreihe umbruch">${knopfreihe('nie', NIE_AUSWAHL, s.nie)}</div>
    <h3>Saison</h3>
    <div class="wahlreihe">${knopfreihe('saison', ['Automatisch', 'Sommer', 'Winter'], s.saison)}</div>
    ${s.saison === 'Automatisch' ? `<p class="leise">Gerade gilt ${saisonHeute(heute())}. Sommer ist von April bis September.</p>` : ''}
    <h3>Getragene Outfits kommen wieder nach</h3>
    <div class="wahlreihe">${knopfreihe('sperre', [['7', '1 Woche'], ['14', '2 Wochen'], ['21', '3 Wochen'], ['28', '4 Wochen']], String(s.sperre))}</div>
    <h3>Backup</h3>
    <p class="leise">${s.backupAm ? `Letztes Backup am ${new Date(s.backupAm).toLocaleDateString('de-CH')}.` : 'Noch kein Backup gemacht.'} Deine Kleider liegen nur auf diesem iPhone. Das Backup ist mit deinem Passwort verschlüsselt, ohne Passwort kann es niemand öffnen, auch du nicht.</p>
    <div class="zwei"><button type="button" class="knopf hell" data-act="backup-laden">Laden</button><button type="button" class="knopf" data-act="backup-machen">Backup machen</button></div>
    <h3>Alles löschen</h3>
    <button type="button" class="knopf hell" data-act="alles-weg">App leeren</button>
    <p class="leise mitte">Version ${VERSION}. Farbkombinationen von Sanzo Wada, «A Dictionary of Color Combinations».</p>`);
}

const passwortForm = (titel, text, form, knopf, zweimal) => openSheet(titel, `<p>${esc(text)}</p><form data-form="${form}">
  <label class="feld"><span>Passwort</span><input type="password" name="pw" minlength="6" required autocomplete="${zweimal ? 'new-password' : 'current-password'}"></label>
  ${zweimal ? '<label class="feld"><span>Passwort wiederholen</span><input type="password" name="pw2" minlength="6" required autocomplete="new-password"></label>' : ''}
  <p class="fehler" role="alert"></p><button type="submit" class="knopf">${knopf}</button></form>`);

export const actions = {
  'mehr': () => mehr(),
  'nie': async (el) => { const w = el.dataset.wert, n = S.settings.nie; await setzen({ nie: n.includes(w) ? n.filter((x) => x !== w) : [...n, w] }); S.ideen.f = 0; S.heute.idee = null; hooks.render(); mehr(); },
  'saison': async (el) => { await setzen({ saison: el.dataset.wert }); hooks.render(); mehr(); },
  'sperre': async (el) => { await setzen({ sperre: Number(el.dataset.wert) }); hooks.render(); mehr(); },
  'backup-machen': () => passwortForm('Backup machen', 'Wähle ein Passwort mit mindestens 6 Zeichen und schreib es dir auf.', 'backup', 'Weiter', true),
  'backup-laden': () => $('#datei-backup').click(),
  'backup-teilen': async () => {
    if (!(await abgeben(fertig, `kleider-backup-${heute()}.kleider`))) return;
    await setzen({ backupAm: new Date().toISOString() });
    fertig = null; closeSheet(); hooks.render(); toast('Backup gesichert.');
  },
  'alles-weg': () => fragen('Wirklich alles löschen?', 'Alle Kleider, Fotos und Einträge werden von diesem iPhone gelöscht. Das lässt sich nur mit einem Backup rückgängig machen.', 'Alles löschen', async () => { await db.clearAll(); S.tab = 'heute'; await load(); hooks.render(); toast('Die App ist leer.'); }),
};

export function backupDatei(f) { datei = f; passwortForm('Backup laden', S.teile.length ? 'Gib das Passwort des Backups ein. Was jetzt in der App ist, wird ersetzt.' : 'Gib das Passwort des Backups ein.', 'laden', 'Backup laden', false); }

export const forms = {
  'backup': async (form) => {
    const pw = form.elements.pw.value;
    if (pw !== form.elements.pw2.value) { $('.fehler', form).textContent = 'Die beiden Passwörter sind nicht gleich.'; return; }
    form.querySelector('button').disabled = true;
    form.querySelector('button').textContent = 'Wird verschlüsselt …';
    fertig = await backupBauen(pw);
    // Eigener Tipp nötig: das iPhone öffnet «Teilen» nur direkt nach einer Berührung
    openSheet('Backup ist bereit', `<p>Die Datei ist ${Math.max(0.1, fertig.size / 1048576).toFixed(1)} MB gross. Sichere sie in «Dateien» oder in iCloud.</p><button type="button" class="knopf" data-act="backup-teilen">Backup sichern</button>`);
  },
  'laden': async (form) => {
    const b = form.querySelector('button');
    b.disabled = true;
    try {
      await backupEinspielen(await backupLesen(datei, form.elements.pw.value));
      await load(); closeSheet(); S.tab = 'schrank'; hooks.render(); toast('Backup geladen.');
    } catch (e) { b.disabled = false; $('.fehler', form).textContent = e.message; }
  },
};
