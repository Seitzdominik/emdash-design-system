# Design System in ein EmDash-Projekt einbauen

Gilt für EmDash ab 1.7 mit Astro 7 auf Cloudflare (Blog-Vorlage bzw. `emdash-starter`). Im Starter ist alles
schon eingebaut.

## 1. Paket installieren

```bash
npm install github:Seitzdominik/emdash-design-system#v0.3.0
```

`package.json` und `package-lock.json` committen, Cloudflare baut mit genau diesem Stand.

Das Paket enthält TypeScript-Quelltext ohne Build-Schritt. Vorausgesetzt werden `emdash`, `astro`, `react` und
`zod`. Die Schriftpakete (`@fontsource-variable/*`) und `colord` bringt es selbst mit.

## 2. Plugin registrieren

`astro.config.mjs`:

```js
import { designSystem } from "emdash-design-system";

emdash({
	// …
	storage: r2({ binding: "MEDIA" }), // hochgeladene Schriften landen im selben Bucket
	plugins: [/* andere Plugins */, designSystem()],
}),
```

Der R2-Bucket muss `MEDIA` heißen (`wrangler.jsonc`), sonst schlagen nur Schrift-Uploads fehl.

## 3. Base.astro

Die beiden `<Font>`-Zeilen der Vorlage ersetzen (einzige Änderung an `Base.astro`):

```astro
---
import { DesignSystemFonts } from "emdash-design-system/astro";
---
<head>
	…
	<DesignSystemFonts />
</head>
```

Sonst nichts: Das CSS kommt über den Hook `page:fragments` als `<style id="design-system">` in den `<head>`.
`tokens.css` bleibt unverändert. Ohne gespeicherte Einstellungen gibt das Plugin nichts aus.

## 4. Im Admin

*Plugins › Design System* (nur Administratoren). Speichern schreibt das CSS sofort auf die Website.
*Logos* speichert beim Auswählen: Die Bilder müssen vorher in der Mediathek liegen (SVG lädt die EmDash-Mediathek
nicht hoch, also PNG oder WebP nehmen).

## 5. KI-Zugriff (MCP)

Eine KI kann das Design lesen und einen Vorschlag speichern. Sie ändert die Website nie selbst.

| Stufe | Was | Wie |
| --- | --- | --- |
| Direkt | Farben, Schriften, Größen, Abstände, Logos lesen | `design-system__get` |
| Direkt | Kontrast prüfen, auch für einen Entwurf | `design-system__check` |
| Direkt | einen Vorschlag speichern (höchstens einer, ohne Wirkung auf die Website) | `design-system__propose` |
| Mit Klick | Vorschlag übernehmen oder verwerfen | Karte „AI suggestion“ auf der Seite *Design System* |
| Nie | Logos und Schriftdateien hochladen, ändern, löschen; Einstellungen zurücksetzen | nur von Hand im Admin |

Einrichten:

1. Im Admin unter *Plugins* (Plugin-Verwaltung) *Design System* aufklappen und **Agent access** einschalten. Ohne
   diesen Schritt sieht die KI die Werkzeuge nicht.
2. Die KI mit `https://DEINE-SEITE/_emdash/api/mcp` verbinden, mit dem Konto einer Administratorin oder eines
   Administrators. Als Recht genügt `mcp:tools:design-system`.
3. **Feste Regel: Der Zugang der KI bekommt nie `admin` und nie `settings:manage`.** Das gilt für Tokens und für
   Verbindungen mit Anmeldung.
   - Mit `admin` lassen sich auch Admin-Routen direkt aufrufen. Dieses Plugin lehnt das bei allen ändernden Routen ab,
     andere Plugins tun das vielleicht nicht.
   - Mit `settings:manage` kann die KI das Hauptlogo sofort tauschen, über das EmDash-eigene Werkzeug
     `settings_update`. Logos stehen auf „Nie“, und dieses Plugin kann den Weg nicht sperren.

Nach einem Update mit geänderten Werkzeugen ist der Zugriff aus, bis ihn jemand an derselben Stelle neu bestätigt.
Das steht dann im CHANGELOG. Einen offenen Vorschlag löscht das nicht.

## 6. Für andere Plugins und Vorlagen

Andere Plugins im selben Worker (etwa `emdash-commerce` für Rechnungen und E-Mails) lesen die Werte über
`emdash-design-system/server`. Das braucht kein Astro und funktioniert in Plugin-Routen, Hooks, Webhooks,
Cron-Jobs und bei der PDF-Erzeugung.

```ts
import { fontFaceCss, getLogo, readDesignTokens } from "emdash-design-system/server";

const origin = "https://example.com"; // für absolute URLs (PDF-Renderer, E-Mail)
const t = await readDesignTokens(undefined, { origin });
const c = t.colors[t.primaryMode];     // hell, außer die Seite ist „nur dunkel“
c.brand; c.onBrand; c.text; c.muted; c.border; c.surface; c.bg;
t.fonts.heading.stack;                 // '"Manrope Variable", system-ui, …'
t.typography.baseSize.base;            // 16 (px)
t.radius.card;                         // 18 (px)

const logo = await getLogo("print", undefined, { origin }); // Druck-Logo → Hauptlogo → null
const html = `<style>${fontFaceCss(t)} body{font-family:${t.fonts.body.stack};color:${c.text}}</style>
	${logo ? `<img src="${logo.url}" alt="${logo.alt}" width="${logo.width ?? ""}">` : ""}`;
```

In Astro-Seiten dasselbe über `emdash-design-system/astro` (`getDesignTokens()`, `getLogo()`).

- **Datenbank:** ohne erstes Argument über `getDb()` aus `emdash/runtime` (mit Anfrage deren Datenbank, ohne
  Anfrage wie im Cron die konfigurierte des Workers). Alternativ ein Kysely-Objekt oder `{ db }` übergeben.
  Ein `PluginContext` eines anderen Plugins hilft nicht: `ctx.kv` sieht nur die Daten des eigenen Plugins.
- **Abfragen:** `readDesignTokens()` eine, `getLogo()`/`getLogos()` zwei (Einstellungen, Medien). Nichts wird
  geschrieben. Bei vielen Mails in einem Lauf einmal lesen und weiterreichen.
- **Fehler:** Die Funktionen werfen, wenn die Datenbank nicht antwortet. Ungültige oder fehlende Einstellungen
  ergeben die Vorlagenwerte (`saved: false`).
- **Schriften:** `"template"` wird als Inter aus dem Katalog aufgelöst (gleiche Schrift wie die Vorlage, andere
  Datei). Systemschriften haben keine Dateien. Katalogschriften sind variable WOFF2 (`format: "woff2-variations"`).
- **E-Mails:** Webfonts zeigen viele Mail-Programme nicht an, dort `stack` verwenden und Farben inline setzen.
- **Logos:** nur Bilder (`image/*`). Ist die gewählte Variante gelöscht, kommt das Hauptlogo
  (`fallback: true`). URLs zeigen auf `/_emdash/api/media/file/…`, öffentlich wie alle Medien.
- **Paket:** im anderen Plugin `emdash-design-system` als Peer-Abhängigkeit eintragen, damit es dieselbe
  Installation nutzt wie die Website.

### Rückgabe von `readDesignTokens()` (gekürzt)

```ts
interface DesignTokens {
	saved: boolean;
	colorMode: "both" | "light" | "dark";
	primaryMode: "light" | "dark";
	colors: { light: ColorRoles; dark: ColorRoles };
	status: { success?: { light; dark }; warning?; error?; info? };
	palette: { slug; label; group; light; dark }[];
	fonts: { heading: FontToken; body: FontToken };
	typography: { baseSize: { base; min; max }; headingWeight; lineHeightBody; lineHeightHeading; letterSpacingHeading };
	radius: { base; image; card; button };   // px, button 999 = Pille
	updatedAt: string | null;
}
interface ColorRoles { brand; brandHover; onBrand; text; textSecondary; muted; border; surface; bg } // Hex
interface FontToken { source; family; stack; weights; italic; files: { url; style; weight; format; unicodeRange? }[] }
```

## Umstieg von der Kopie unter `src/plugins/design-system`

Einstellungen, CSS-Cache und hochgeladene Schriften bleiben erhalten (gleiche Plugin-ID und Schlüssel).

1. Paket installieren (Schritt 1).
2. `astro.config.mjs`: `import { designSystem } from "./src/plugins/design-system/descriptor.ts"` ersetzen
   durch `import { designSystem } from "emdash-design-system"`.
3. Alle Importe von `DesignSystemFonts.astro` ersetzen durch
   `import { DesignSystemFonts } from "emdash-design-system/astro"` (Base.astro und eigene Layouts).
4. Ordner `src/plugins/design-system` löschen.
5. `package.json`: Skript `test:design-system` entfernen. `@fontsource-variable/*`, `colord` und `lz-string`
   entfernen, wenn die Website sie nicht selbst nutzt (`grep -rn "colord\|lz-string\|@fontsource" src`).
6. Verweise in `AGENTS.md` und `README.md` anpassen (Engine jetzt in `node_modules/emdash-design-system/src/engine/`).
7. `npm run build`, Seite vorher/nachher vergleichen: Das ausgegebene CSS ist identisch.
