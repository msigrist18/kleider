# Kleider

Digitaler Kleiderschrank. Du nimmst jedes Teil einmal mit Foto auf, danach stellt die App Outfits zusammen, mit den Farbkombinationen von Sanzo Wada.

**Alle Kleider und Fotos bleiben auf dem Gerät.** Kein Server, kein Konto. GitHub Pages liefert nur den Code aus.

## Tabs

- **Heute:** «Schlag mir etwas vor» (enger, gemischt, locker und lässig, schön) oder «Ich wähle ein Teil». Tippe auf ein Kleidungsstück, dann bleibt es und der Rest wird neu kombiniert. «Idee» zeigt ein Teil, das noch fehlt. Eine passende Jacke lässt sich dazunehmen. Nach «Heute anziehen» kommt das Outfit eine Weile nicht mehr, und du kannst ein Foto von dir dazulegen.
- **Schrank:** alle Teile nach Kategorie, bearbeiten, löschen, dazu alle getragenen Outfits. Einstellungen und Backup hinter dem Regler-Knopf.
- **Ideen:** welche neuen Teile zu möglichst vielen vorhandenen passen, und die Wunschliste.

## Regeln

- **Wada:** Zwei Teile passen, wenn beide Farben nahe genug (CIEDE2000 bis 9) bei Farben derselben Wada-Kombination liegen.
- **Joker:** Weiss, Schwarz, Grau, Beige, Crème und Jeansstoff passen immer. Bei zwei Jokern zählt der Kontrast hell und dunkel.
- **Muster:** nie gestreift oder gemustert miteinander.
- **Passform:** Eng = 0, Mittel = 1, Locker = 2. Schnitt bis 0.5 ist «Enger», ab 1.5 «Locker», dazwischen «Gemischt». Jacken zählen nicht.
- **Farben, die sie nie trägt:** gelten für neue Teile, nicht für ganze Kombinationen.
- **Saison:** Sommer von April bis September, umstellbar.

## Installieren

1. Neues Repository auf GitHub, z.B. `kleider`, Sichtbarkeit Public.
2. **Alle Dateien** aus diesem Ordner hochladen (Add file, Upload files). Es gibt keine Unterordner, darum geht das auch vom iPhone.
3. Settings, Pages: Branch `main`, Ordner `/ (root)`, Save.
4. Nach ein bis zwei Minuten `https://<benutzername>.github.io/kleider/` in Safari öffnen, Teilen, Zum Home-Bildschirm. Ab dann nur noch von dort öffnen.

## Technik

Reines HTML, CSS und JavaScript (ES-Module), ohne Build-Schritt und ohne fremde Bibliotheken. Daten in IndexedDB (`kleider-db`), offline über den Service Worker, Backup mit AES-GCM 256 und PBKDF2.

**Bei jeder neuen Version:** `VERSION` in `sw.js` **und** `state.js` erhöhen, neue Dateien in `ASSETS` in `sw.js` eintragen.

```
app.js       Start, Tabs, Ereignisse
state.js     Zustand und Speichern
heute.js     Tab Heute
schrank.js   Tab Schrank, Getragen
ideen.js     Tab Ideen, Wunschliste
teil.js      Teil aufnehmen und bearbeiten
mehr.js      Einstellungen, Backup
outfits.js   Outfit-Logik (ohne DOM, testbar)
farben.js    Farben messen, benennen, Wada (ohne DOM, testbar)
wada.js      159 Farben, 348 Kombinationen
foto.js      Verkleinern, Hintergrund entfernen, Farbe lesen
bilder.js    Gezeichnete Kleider für Ideen und Beispiele
ui.js        Sheets, Knöpfe, Meldungen
db.js        IndexedDB
backup.js    Verschlüsseltes Backup
```
