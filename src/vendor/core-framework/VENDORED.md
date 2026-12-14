# Vendored: CoreFramework (Engine-Teile)

| | |
|---|---|
| Quelle | https://github.com/corebunch/core-framework |
| Lizenz | MIT, © 2026 David Babinec (Original-Lizenztext: `./LICENSE`) |
| Commit | `b61291b3a1ce9a88825cc66e13f9f8c749c99a7a` (3. Nov. 2026) |
| Übernommen am | 04.12.2026 |
| Paket im Upstream | `packages/core/src` |

Übernommen wurde nur die UI-freie Generierungslogik, nicht der Editor (React Spectrum, Mantine, CodeMirror, Jotai) und nicht der Google-Fonts-Importer.
Alle Dateien laufen ohne Node- und DOM-APIs im Cloudflare Worker und im Admin-Browser.

## Dateien

| Datei hier | Upstream-Quelle | Änderungen (`[EmDash-Anpassung]`) |
|---|---|---|
| `utils.ts` | `utils/index.ts` (`round`, `pxToRem`, `getVariableName`, `convertToDesiredUnit`, `convertToKebabCase`, `convertToDesiredColorFormat`) | Nur reine Helfer kopiert. Das Original liest `window`/`process.env` beim Import und nutzt `ulid`; beides entfernt. |
| `fluidScale.ts` | `modules/typography/functions/getTypeScale.ts`, `getFluidTypeVariables.ts` (L252-269), `modules/spacing/functions/getTypeScale.ts`, `getCssForSingleTypeScale.ts` | Typo und Spacing zusammengeführt (Code war identisch). Rückgabe `{name, value}` statt CssObject mit ulid. Optionaler Schalter `fixSmallSteps` aktiviert den upstream auskommentierten min/max-Tausch (Standard aus = byte-identisch). Der Bug mit dem undefinierten globalen `name` (L282) entfällt, weil der `includeVariants`-Zweig nicht übernommen wurde. |
| `shadesTints.ts` | `modules/colorSystem/functions/generateShadesTints.ts`, `generateColorSystemVariables.ts` (`getTransparentVariable`) | `chroma.valid()` durch `colord().isValid()` ersetzt. Mantine-Typ entfernt. UI-Merge-Logik (`generateWithCheck`) nicht übernommen. |
| `presetSchema.ts` | `schema/preset.schema.ts`, Modul-Schemas (Color, Typography, Spacing, Fonts), `data/defaults.ts`, `constants/version.ts` | Auf den Bedarf für `.core`-Import/-Export gekürzt. `styleSheetData`, `COMPONENTS`, `STYLESHEETS` und `groups` sind nur als `unknown` angenommen und werden als „nicht abbildbar“ gemeldet. Der Import der 1.446-zeiligen CSS-Referenztabelle (Media-Enum) entfällt. |
| `utilityClasses.ts` | `generateColorSystemObjects.ts` (L164-187), `getFluidTypeVariables.ts` (L112-152), `getFluidSpacingVariables.ts` (L10-50), Klassen-Defaults aus `data/defaults.ts` | Gibt CSS-Text statt CssObjects zurück. Klassennamen sind identisch zum CF-Export. |

## Bewusste Unterschiede zum CF-Verhalten

- **Root-Font-Size 16 statt 10.** CF setzt standardmäßig `root_font_size: 10` und `html{font-size:62.5%}`. Das würde die Vorlage zerstören. Variablennamen und px-Werte bleiben identisch, nur die rem-Zahl ist anders (CF `1.6rem` = hier `1rem`).
- **Dunkelmodus.** CF überschreibt die Variablen in `:root.cf-theme-dark`. Hier wird jede Variable als `light-dark(hell, dunkel)` ausgegeben, passend zum Theme-Switcher der Vorlage (`:root.light`/`:root.dark`, `color-scheme`).
- **Eigene Erweiterungen außerhalb von `vendor/`** (nicht Teil von CF): On-Color, Hover, Kontrastprüfung, Abstands-Paare (`--space-s-m`), Mapping auf die Vorlagen-Tokens.

## Upstream-Update nachziehen

1. Im Upstream-Repo `git diff b61291b..HEAD -- <Quelldateien aus der Tabelle>` ansehen.
2. Relevante Änderungen in die Dateien hier übernehmen und dabei die `[EmDash-Anpassung]`-Stellen erhalten.
3. Commit-Hash und Datum oben aktualisieren.
4. `npm test` im Paket ausführen. Die Golden-Master-Tests in `engine/__tests__/coreframework.test.ts` müssen weiter grün sein.
