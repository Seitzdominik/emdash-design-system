# Changelog

## 0.3.0 (2026-12-27)

**Neu: KI-Zugriff (MCP).** Eine KI kann das Design lesen, den Kontrast prüfen und einen Vorschlag speichern. Die
Website ändert sich erst, wenn jemand im Admin auf „Apply“ klickt.

- Drei Werkzeuge: `design-system__get`, `design-system__check`, `design-system__propose`. Einrichtung und Rechte
  siehe EINBAU, Abschnitt „KI-Zugriff“. **Nach dem Update sind die Werkzeuge aus**, bis jemand sie im Admin in der
  Plugin-Verwaltung mit „Agent access“ einschaltet. Ändert eine spätere Version die Werkzeuge, muss der Zugriff dort neu bestätigt werden.
- Karte „AI suggestion“ oben auf der Seite *Design System*: Begründung, alle Unterschiede (bisher → neu),
  Kontrastwarnungen, Live-Vorschau, „Apply“ und „Discard“. Höchstens ein Vorschlag, ein neuer ersetzt den alten.
  Wurden die Einstellungen inzwischen geändert, sagt die Karte das und markiert betroffene Werte; übernommen wird nur,
  was in der Liste steht.
- Nicht über die KI möglich: Logos und Schriftdateien hochladen, ändern oder löschen, Einstellungen zurücksetzen,
  Farben löschen, Variablennamen und Präfix ändern.
- Alle Routen, die etwas ändern (`config/save`, `config/reset`, `logos/save`, `fonts/upload`, `fonts/delete`,
  `proposal/apply`, `proposal/discard`), lehnen Aufrufe mit Token ab (403 `ADMIN_ONLY`). Der Admin im Browser ist nicht
  betroffen. Eigene Skripte, die diese Routen mit einem Token aufrufen, gehen nicht mehr.

**Außerdem**

- Neuer Wert `--surface-padding` in `tokens.css` für den Innenabstand von Text-Cards und Panels (Shop, Kurse): 24 px (`--spacing-6`), unter 640 px 20 px (`--spacing-5`). Folgt der Einstellung „Abstände auf die Vorlage anwenden“, weil er auf `--spacing-6`/`--spacing-5` verweist. `--card-padding` (6 px) bleibt der Rand zwischen Card und Bild. Websites übernehmen den Wert in ihre `src/styles/tokens.css`.
- Schmale Fenster und Handy: Die Navigation des Design Systems steht wieder in Zeilen über dem Inhalt statt als lange
  Liste.
- GitHub-Action „Prüfung“ (Typprüfung und Tests bei jedem Push).

## 0.2.1 (2026-12-14)

- Hilfetexte im Bereich *Logos*: PNG oder WebP statt „SVG or PNG“ (die EmDash-Mediathek nimmt kein SVG an).

## 0.2.0 (2026-12-14)

Erste Fassung als eigenes Paket. Vorher als Kopie unter `src/plugins/design-system` in `emdash-starter`,
`em-dash-test` und `motz-app` (alle drei identisch). Plugin-ID `design-system` und die KV-Schlüssel
`config`, `cache:css`, `fonts:index` sind unverändert: Bestehende Seiten behalten ihre Einstellungen und
hochgeladenen Schriften.

**Neu**

- `emdash-design-system/server`: Design-Werte ohne Astro und ohne CSS-Variablen lesen, für PDF-Rechnungen,
  E-Mails, Webhooks und Cron in anderen Plugins
  - `readDesignTokens(db?, { origin? })` → Farbrollen hell/dunkel (`brand`, `brandHover`, `onBrand`, `text`,
    `textSecondary`, `muted`, `border`, `surface`, `bg`), Statusfarben, Palette, Schriften mit WOFF2-URLs,
    Basisgröße, Zeilenhöhen, Rundungen. Gleiche Werte wie auf der Website (gegen das erzeugte CSS getestet).
  - `fontFaceCss(tokens)` → `@font-face`-Regeln für das HTML einer PDF-Rechnung
  - `tokensFromConfig()` → reine Funktion ohne Datenbank (Tests, Vorschau)
- Logo-Varianten: „Logo for dark backgrounds“ und „Logo for print & invoices“ als Verweis auf Bilder der
  Mediathek (keine eigenen Uploads). Neuer Bereich *Logos* im Admin, gespeichert sofort im KV-Schlüssel `logos`.
  - `getLogo("default" | "dark" | "print", db?, { origin? })` mit Rückfall auf das Hauptlogo aus den
    EmDash-Einstellungen, `getLogos()` für alle drei auf einmal
- `emdash-design-system/astro`: `<DesignSystemFonts />` sowie `getDesignTokens()` und `getLogo()` für Vorlagen

**Geändert**

- `lz-string` (nur `compressToUTF16`/`decompressFromUTF16` für `.core`-Dateien) als ES-Modul übernommen
  (`src/vendor/lz-string`). Das CommonJS-Paket lud im Admin nicht, sobald das Plugin in `node_modules` liegt.
  Ergebnis byte-gleich, per Test gegen das Original geprüft.
- `tokens.css` und `prose.css` der Blog-Vorlage für die Live-Vorschau liegen jetzt im Paket
  (`src/admin/template/`) statt aus `src/styles/` der Website gelesen zu werden.
- Schriftpakete (`@fontsource-variable/*`) und `colord` sind Abhängigkeiten des Pakets, nicht mehr der Website.

## 0.1.0 (2026-12-04)

Erste Fassung als Projekt-Plugin im Test-Projekt: Farben, Schriften, fließende Skalen, Buttons, Links,
Rundungen, Live-Vorschau, JSON- und `.core`-Import/Export, englische Oberfläche, Farbschema-Auswahl.
