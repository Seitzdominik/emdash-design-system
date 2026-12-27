# emdash-design-system

Design System für [EmDash](https://github.com/emdash-cms/emdash): das Aussehen der Website visuell einstellen,
ohne CSS anzufassen. Ausgabe als CSS-Variablen über den Tokens der Blog-Vorlage.

- **Farben:** Palette mit Abstufungen und Transparenzen, Rollen (Marke, Text, Hintergrund …), Kontrastprüfung,
  Farbschema hell + dunkel, nur hell oder nur dunkel
- **Schriften:** 16 kuratierte Schriften als WOFF2 von der eigenen Domain, eigene WOFF2-Uploads (R2 `MEDIA`)
- **Fließende Schriftgrößen und Abstände** (CoreFramework-Engine), Buttons, Formulare, Links, Rundungen
- **Logo-Varianten** für dunkle Hintergründe und für Druck/Rechnung (Verweise auf die Mediathek)
- **Live-Vorschau** im Admin, Import/Export als JSON und CoreFramework-`.core`
- **KI-Zugriff (MCP):** lesen, Kontrast prüfen, einen Vorschlag speichern. Übernommen wird er nur per Klick im Admin
- **Serverseitig lesbare Werte** für PDF-Rechnungen und E-Mails: `readDesignTokens()`, `getLogo()`
- Ohne gespeicherte Einstellungen sieht die Website exakt aus wie die Vorlage

Admin-Oberfläche auf Englisch, Dokumentation auf Deutsch.

## Einbau

```bash
npm install github:Seitzdominik/emdash-design-system#v0.3.0
```

```js
// astro.config.mjs
import { designSystem } from "emdash-design-system";
emdash({ plugins: [designSystem()] });
```

Base.astro, KI-Zugriff, Zugriff aus anderen Plugins und Umstieg von der Kopie unter `src/plugins/design-system`: siehe
[EINBAU.md](EINBAU.md).

## Aufbau

| Export | Inhalt |
|---|---|
| `emdash-design-system` | Descriptor `designSystem()` für `astro.config.mjs` |
| `emdash-design-system/plugin` | Plugin im Worker: Routen, Hook `page:fragments` (CSS im `<head>`) |
| `emdash-design-system/admin` | Admin-Seite (React) |
| `emdash-design-system/astro` | `<DesignSystemFonts />`, `getDesignTokens()`, `getLogo()` für Vorlagen |
| `emdash-design-system/server` | `readDesignTokens()`, `getLogo()`, `getLogos()`, `fontFaceCss()` ohne Astro |

Fähigkeit: `hooks.page-fragments:register`. Kein Schreibzugriff auf Inhalte. Alle Routen außer der
Schriftauslieferung verlangen `plugins:manage` (Administratoren). Routen, die etwas ändern, lehnen Aufrufe mit Token ab.

Gespeichert wird in `ctx.kv` (Tabelle `options`, Präfix `plugin:design-system:`): `config`, `cache:css`,
`fonts:index`, `logos`, `proposal`. Hochgeladene Schriften liegen im R2-Bucket `MEDIA` unter `design-system/fonts/`.

## Entwicklung

```bash
npm install
npm test
npm run typecheck
```

- Schriftkatalog neu erzeugen: Anleitung im Kopf von `scripts/gen-catalog.mjs`
- Fremdcode: `src/vendor/core-framework` (MIT, siehe `VENDORED.md`), `src/vendor/lz-string` (MIT, nur die
  UTF-16-Funktionen als ES-Modul)
- `src/admin/template/` enthält `tokens.css` und `prose.css` der Blog-Vorlage für die Live-Vorschau. Bei
  Änderungen an der Vorlage hier mit aktualisieren.

## Lizenz

GPL-2.0-or-later. Enthaltene Fremdteile unter MIT (Lizenztexte im jeweiligen `vendor`-Ordner).
