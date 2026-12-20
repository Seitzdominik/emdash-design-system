# Changelog

## Unveröffentlicht

- Neuer Wert `--surface-padding` in `tokens.css` für den Innenabstand von Text-Cards und Panels (Shop, Kurse): 24 px (`--spacing-6`), unter 640 px 20 px (`--spacing-5`). Folgt der Einstellung „Abstände auf die Vorlage anwenden“, weil er auf `--spacing-6`/`--spacing-5` verweist. `--card-padding` (6 px) bleibt der Rand zwischen Card und Bild. Websites übernehmen den Wert in ihre `src/styles/tokens.css`.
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
